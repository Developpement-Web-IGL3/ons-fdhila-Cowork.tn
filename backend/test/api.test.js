// Tests d'intégration de l'API : vraie application Express, vraie base SQLite (fichier temporaire).
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const test = require("node:test");
const assert = require("node:assert/strict");

// La configuration doit être posée AVANT le chargement de l'application
const dossier = fs.mkdtempSync(path.join(os.tmpdir(), "coworktn-test-"));
process.env.DB_PATH = path.join(dossier, "test.db");
process.env.JWT_SECRET = "secret-de-test";

const app = require("../src/app");
const db = require("../src/db/database");

let serveur;
let base;

const dans = (jours) => new Date(Date.now() + jours * 86400000).toLocaleDateString("en-CA");

async function appel(methode, chemin, { corps, token, headers } = {}) {
  const res = await fetch(base + chemin, {
    method: methode,
    headers: {
      ...(corps !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: corps !== undefined ? JSON.stringify(corps) : undefined,
  });
  const texte = await res.text();
  return { status: res.status, headers: res.headers, corps: texte ? JSON.parse(texte) : null };
}

async function connexion(email, motDePasse) {
  const r = await appel("POST", "/api/auth/login", { corps: { email, motDePasse } });
  assert.equal(r.status, 200, `connexion ${email}`);
  return r.corps;
}

test.before(async () => {
  await new Promise((ok) => { serveur = app.listen(0, "127.0.0.1", ok); });
  base = `http://127.0.0.1:${serveur.address().port}`;
});

test.after(async () => {
  await new Promise((ok) => serveur.close(ok));
  db.close();
  fs.rmSync(dossier, { recursive: true, force: true });
});

// ---------------------------------------------------------------- base et santé
test("santé de l'API et données initiales (50 salles)", async () => {
  const r = await appel("GET", "/api/health");
  assert.equal(r.status, 200);
  assert.deepEqual(r.corps, { status: "ok", salles: 50 });
});

test("CORS : l'origine du frontend est autorisée, y compris un autre port localhost", async () => {
  for (const origine of ["http://localhost:4200", "http://localhost:50094"]) {
    const r = await appel("GET", "/api/salles/2", { headers: { Origin: origine } });
    assert.equal(r.headers.get("access-control-allow-origin"), origine);
  }
  const autre = await appel("GET", "/api/salles/2", { headers: { Origin: "https://site-inconnu.example" } });
  assert.equal(autre.headers.get("access-control-allow-origin"), null);
});

test("Swagger : documentation générée, schéma de sécurité et endpoints protégés", async () => {
  const r = await appel("GET", "/swagger.json");
  assert.equal(r.status, 200);
  assert.ok(r.corps.paths["/api/salles"]);
  assert.ok(r.corps.paths["/api/auth/login"]);
  assert.ok(r.corps.paths["/api/auth/register"]);
  assert.ok(r.corps.components.securitySchemes.bearerAuth);
  assert.ok(r.corps.paths["/api/salles"].post.security, "POST /salles documenté comme protégé");
  assert.ok(r.corps.paths["/api/salles"].post.responses["403"]);
  const ui = await fetch(`${base}/swagger/`);
  assert.equal(ui.status, 200);
});

test("consultation publique des salles, filtres et détail", async () => {
  const toutes = await appel("GET", "/api/salles");
  assert.equal(toutes.corps.length, 50);
  assert.ok(toutes.corps.every((s) => Array.isArray(s.equipements) && typeof s.actif === "boolean" && s.image));

  const filtrees = await appel("GET", "/api/salles?type=salle-reunion&capaciteMin=10");
  assert.ok(filtrees.corps.length > 0);
  assert.ok(filtrees.corps.every((s) => s.type === "salle-reunion" && s.capacite >= 10));

  const deux = (await appel("GET", "/api/salles/2")).corps;
  assert.equal(deux.nom, "5B Coworking 2.0 — Bureau privé");
  assert.equal(deux.region, "Grand Tunis");
  assert.ok(deux.description.length > 20 && deux.adresse, "description et adresse présentes");
  assert.ok(Math.abs(deux.latitude - 36.84) < 0.1 && deux.tarifSource === "estime");
  assert.equal((await appel("GET", "/api/salles/1")).corps.tarifSource, "reel");
  assert.equal((await appel("GET", "/api/salles/999")).status, 404);
  assert.equal((await appel("GET", "/api/salles/abc")).status, 400);
});

// ---------------------------------------------------------------- connexion et inscription
test("connexion : succès, mauvais mot de passe, champs vides", async () => {
  const ok = await connexion("sarra@example.tn", "Membre123!");
  assert.equal(ok.utilisateur.role, "membre");
  assert.ok(ok.token);
  assert.equal("motDePasse" in ok.utilisateur, false, "le hash n'est jamais renvoyé");

  assert.equal((await appel("POST", "/api/auth/login", { corps: { email: "sarra@example.tn", motDePasse: "faux" } })).status, 401);
  assert.equal((await appel("POST", "/api/auth/login", { corps: { email: "inconnu@example.tn", motDePasse: "x" } })).status, 401);
  assert.equal((await appel("POST", "/api/auth/login", { corps: {} })).status, 400);
});

test("inscription : crée un compte membre connecté, refuse les doublons et les données invalides", async () => {
  const corps = { nom: "Ons Fdhila", email: "ons@example.tn", motDePasse: "MotDePasse1", telephone: "22 333 444" };
  const cree = await appel("POST", "/api/auth/register", { corps });
  assert.equal(cree.status, 201);
  assert.equal(cree.corps.utilisateur.role, "membre");
  assert.equal(cree.corps.utilisateur.abonnementId, null);
  assert.equal("motDePasse" in cree.corps.utilisateur, false);

  // le nouveau compte peut se connecter, et son jeton fonctionne
  const connecte = await connexion("ons@example.tn", "MotDePasse1");
  const me = await appel("GET", "/api/auth/me", { token: connecte.token });
  assert.equal(me.corps.nom, "Ons Fdhila");

  assert.equal((await appel("POST", "/api/auth/register", { corps })).status, 409, "email déjà utilisé");
  assert.equal((await appel("POST", "/api/auth/register", { corps: { ...corps, email: "ONS@example.tn" } })).status, 409, "insensible à la casse");
  assert.equal((await appel("POST", "/api/auth/register", { corps: { nom: "A", email: "pas-un-email", motDePasse: "court" } })).status, 400);
});

test("impossible de s'inscrire avec le rôle administrateur", async () => {
  const r = await appel("POST", "/api/auth/register", {
    corps: { nom: "Pirate", email: "pirate@example.tn", motDePasse: "MotDePasse1", role: "admin" },
  });
  assert.equal(r.status, 201);
  assert.equal(r.corps.utilisateur.role, "membre");
});

test("un mot de passe n'est jamais stocké en clair dans la base", () => {
  const lignes = db.prepare("SELECT motDePasse FROM membres").all();
  assert.ok(lignes.length >= 3);
  assert.ok(lignes.every((l) => l.motDePasse && l.motDePasse.includes(":") && !/Membre123|Admin123|MotDePasse1/.test(l.motDePasse)));
});

test("jeton absent, falsifié ou mal formé → 401", async () => {
  assert.equal((await appel("GET", "/api/reservations")).status, 401);
  assert.equal((await appel("GET", "/api/auth/me", { token: "faux.jeton.ici" })).status, 401);
  const { token } = await connexion("sarra@example.tn", "Membre123!");
  assert.equal((await appel("GET", "/api/auth/me", { token: token + "x" })).status, 401);
});

// ---------------------------------------------------------------- rôles : seul l'administrateur gère salles et formules
test("un visiteur ou un membre ne peut ni créer, ni modifier, ni supprimer une salle (401 / 403)", async () => {
  const salle = { nom: "Interdite", type: "open-space", capacite: 4, tarifHoraire: 9 };
  const { token: membre } = await connexion("sarra@example.tn", "Membre123!");

  assert.equal((await appel("POST", "/api/salles", { corps: salle })).status, 401);
  assert.equal((await appel("POST", "/api/salles", { corps: salle, token: membre })).status, 403);
  assert.equal((await appel("PUT", "/api/salles/2", { corps: { ...salle, nom: "Piratée" }, token: membre })).status, 403);
  assert.equal((await appel("DELETE", "/api/salles/2", { token: membre })).status, 403);
  assert.equal((await appel("POST", "/api/abonnements", { corps: { nom: "Gratuit", prixMensuel: 0, reductionPourcent: 100 }, token: membre })).status, 403);
  assert.equal((await appel("GET", "/api/salles/2")).corps.nom, "5B Coworking 2.0 — Bureau privé", "rien n'a changé");
});

test("l'administrateur ajoute une salle ; elle est enregistrée en base et visible de tous", async () => {
  const { token: admin } = await connexion("admin@coworktn.tn", "Admin123!");

  const cree = await appel("POST", "/api/salles", {
    token: admin,
    corps: { nom: "Salle Test Admin", type: "bureau-prive", capacite: 6, tarifHoraire: 21, equipements: ["Wi-Fi", "Imprimante"], image: "/images/salles/defaut.svg" },
  });
  assert.equal(cree.status, 201);
  assert.ok(cree.corps.id > 50);
  assert.match(cree.headers.get("location"), /\/api\/salles\/\d+/);

  // enregistrée en base de données
  const ligne = db.prepare("SELECT * FROM salles WHERE id = ?").get(cree.corps.id);
  assert.equal(ligne.nom, "Salle Test Admin");
  assert.equal(ligne.tarifHoraire, 21);
  assert.deepEqual(JSON.parse(ligne.equipements), ["Wi-Fi", "Imprimante"]);

  // visible publiquement
  const publique = await appel("GET", `/api/salles/${cree.corps.id}`);
  assert.equal(publique.corps.nom, "Salle Test Admin");
  assert.equal((await appel("GET", "/api/salles")).corps.length, 51);
});

test("l'administrateur modifie une salle (changement persistant) puis la supprime", async () => {
  const { token: admin } = await connexion("admin@coworktn.tn", "Admin123!");
  const cree = (await appel("POST", "/api/salles", { token: admin, corps: { nom: "À modifier", type: "open-space", capacite: 3, tarifHoraire: 10 } })).corps;

  const modifiee = await appel("PUT", `/api/salles/${cree.id}`, {
    token: admin,
    corps: { nom: "Modifiée", type: "salle-reunion", capacite: 9, tarifHoraire: 30, equipements: ["Projecteur"], actif: false },
  });
  assert.equal(modifiee.status, 200);
  assert.equal(db.prepare("SELECT nom, capacite, actif FROM salles WHERE id = ?").get(cree.id).nom, "Modifiée");
  assert.equal(db.prepare("SELECT actif FROM salles WHERE id = ?").get(cree.id).actif, 0);

  assert.equal((await appel("PUT", `/api/salles/${cree.id}`, { token: admin, corps: { nom: "", type: "x", capacite: 0, tarifHoraire: -1 } })).status, 400);
  assert.equal((await appel("PUT", "/api/salles/9999", { token: admin, corps: { nom: "X", type: "open-space", capacite: 1, tarifHoraire: 1 } })).status, 404);

  assert.equal((await appel("DELETE", `/api/salles/${cree.id}`, { token: admin })).status, 204);
  assert.equal((await appel("GET", `/api/salles/${cree.id}`)).status, 404);
});

test("une salle qui a des réservations ne peut pas être supprimée (409)", async () => {
  const { token: admin } = await connexion("admin@coworktn.tn", "Admin123!");
  assert.equal((await appel("DELETE", "/api/salles/1", { token: admin })).status, 409);
});

test("l'administrateur gère les formules d'abonnement (CRUD)", async () => {
  const { token: admin } = await connexion("admin@coworktn.tn", "Admin123!");
  const cree = await appel("POST", "/api/abonnements", { token: admin, corps: { nom: "Étudiant", prixMensuel: 19, heuresIncluses: 3, reductionPourcent: 5 } });
  assert.equal(cree.status, 201);
  assert.equal((await appel("POST", "/api/abonnements", { token: admin, corps: { nom: "Étudiant", prixMensuel: 1, reductionPourcent: 1 } })).status, 409);
  const maj = await appel("PUT", `/api/abonnements/${cree.corps.id}`, { token: admin, corps: { nom: "Étudiant", prixMensuel: 25, heuresIncluses: null, reductionPourcent: 8 } });
  assert.equal(maj.corps.heuresIncluses, null);
  assert.equal((await appel("DELETE", `/api/abonnements/${cree.corps.id}`, { token: admin })).status, 204);
});

// ---------------------------------------------------------------- réservations
test("réservation : prix de l'exemple du cahier des charges (43,75 TND pour un membre Pro)", async () => {
  const { token } = await connexion("sarra@example.tn", "Membre123!");
  const r = await appel("POST", "/api/reservations", { token, corps: { salleId: 1, membreId: 1, date: dans(30), heureDebut: "09:00", heureFin: "11:30" } });
  assert.equal(r.status, 201);
  assert.equal(r.corps.prixTotal, 43.75);
  assert.equal(r.corps.statut, "confirmee");
});

test("réservation : membre sans abonnement → plein tarif ; le client ne peut pas imposer le prix", async () => {
  const { token } = await connexion("ahmed@example.tn", "Membre123!");
  const r = await appel("POST", "/api/reservations", { token, corps: { salleId: 1, membreId: 2, date: dans(31), heureDebut: "09:00", heureFin: "11:30", prixTotal: 1 } });
  assert.equal(r.status, 201);
  assert.equal(r.corps.prixTotal, 62.5);
});

test("conflit de créneau → 409 ; une réservation annulée libère le créneau", async () => {
  const { token } = await connexion("sarra@example.tn", "Membre123!");
  const date = dans(32);
  const premiere = await appel("POST", "/api/reservations", { token, corps: { salleId: 4, membreId: 1, date, heureDebut: "10:00", heureFin: "12:00" } });
  assert.equal(premiere.status, 201);

  const chevauche = await appel("POST", "/api/reservations", { token, corps: { salleId: 4, membreId: 1, date, heureDebut: "11:00", heureFin: "13:00" } });
  assert.equal(chevauche.status, 409);
  assert.match(chevauche.corps.message, /indisponible/);

  const boutABout = await appel("POST", "/api/reservations", { token, corps: { salleId: 4, membreId: 1, date, heureDebut: "12:00", heureFin: "13:00" } });
  assert.equal(boutABout.status, 201, "bout à bout autorisé");

  await appel("PATCH", `/api/reservations/${premiere.corps.id}/annuler`, { token });
  const apres = await appel("POST", "/api/reservations", { token, corps: { salleId: 4, membreId: 1, date, heureDebut: "10:00", heureFin: "11:30" } });
  assert.equal(apres.status, 201, "créneau libéré après annulation");
});

test("réservation : données invalides → 400 avec le détail, salle ou membre inconnus → 404", async () => {
  const { token } = await connexion("sarra@example.tn", "Membre123!");
  const passee = await appel("POST", "/api/reservations", { token, corps: { salleId: 1, membreId: 1, date: "2020-01-01", heureDebut: "10:00", heureFin: "10:30" } });
  assert.equal(passee.status, 400);
  assert.ok(passee.corps.erreurs.length >= 2);
  assert.equal((await appel("POST", "/api/reservations", { token, corps: { salleId: 9999, membreId: 1, date: dans(40), heureDebut: "10:00", heureFin: "12:00" } })).status, 404);
});

test("un membre ne voit et ne modifie que ses propres réservations (403)", async () => {
  const { token: sarra } = await connexion("sarra@example.tn", "Membre123!");
  const { token: ahmed } = await connexion("ahmed@example.tn", "Membre123!");

  const siennes = await appel("GET", "/api/reservations", { token: sarra });
  assert.ok(siennes.corps.length > 0 && siennes.corps.every((r) => r.membreId === 1));

  assert.equal((await appel("GET", "/api/reservations?membreId=2", { token: sarra })).status, 403);

  const dAhmed = (await appel("GET", "/api/reservations", { token: ahmed })).corps[0];
  assert.equal((await appel("GET", `/api/reservations/${dAhmed.id}`, { token: sarra })).status, 403);
  assert.equal((await appel("PATCH", `/api/reservations/${dAhmed.id}/annuler`, { token: sarra })).status, 403);
  assert.equal((await appel("DELETE", `/api/reservations/${dAhmed.id}`, { token: sarra })).status, 403);
  assert.equal((await appel("POST", "/api/reservations", { token: sarra, corps: { salleId: 3, membreId: 2, date: dans(41), heureDebut: "09:00", heureFin: "11:00" } })).status, 403);
});

test("l'administrateur voit toutes les réservations", async () => {
  const { token } = await connexion("admin@coworktn.tn", "Admin123!");
  const toutes = (await appel("GET", "/api/reservations", { token })).corps;
  assert.ok(new Set(toutes.map((r) => r.membreId)).size >= 2);
});

test("modifier une réservation recalcule le prix ; une réservation annulée n'est plus modifiable", async () => {
  const { token } = await connexion("sarra@example.tn", "Membre123!");
  const date = dans(50);
  const r = (await appel("POST", "/api/reservations", { token, corps: { salleId: 1, membreId: 1, date, heureDebut: "09:00", heureFin: "11:30" } })).corps;

  const modifiee = await appel("PUT", `/api/reservations/${r.id}`, { token, corps: { salleId: 1, membreId: 1, date, heureDebut: "09:00", heureFin: "12:00" } });
  assert.equal(modifiee.status, 200);
  assert.equal(modifiee.corps.prixTotal, 52.5);   // 3 h × 25 × 0,7

  const annulee = await appel("PATCH", `/api/reservations/${r.id}/annuler`, { token });
  assert.equal(annulee.corps.statut, "annulee");
  assert.equal((await appel("PUT", `/api/reservations/${r.id}`, { token, corps: { salleId: 1, membreId: 1, date, heureDebut: "09:00", heureFin: "11:00" } })).status, 409);
});

test("changer d'abonnement modifie le tarif des prochaines réservations", async () => {
  const { token } = await connexion("ahmed@example.tn", "Membre123!");
  assert.equal((await appel("PUT", "/api/membres/2/abonnement", { token, corps: { abonnementId: 3 } })).status, 200);   // Premium −50 %
  const r = await appel("POST", "/api/reservations", { token, corps: { salleId: 1, membreId: 2, date: dans(60), heureDebut: "09:00", heureFin: "11:30" } });
  assert.equal(r.corps.prixTotal, 31.25);
  assert.equal((await appel("PUT", "/api/membres/2/abonnement", { token, corps: { abonnementId: null } })).corps.abonnementId, null);
  assert.equal((await appel("PUT", "/api/membres/1/abonnement", { token, corps: { abonnementId: 1 } })).status, 403, "pas celui d'un autre membre");
});

test("créneaux publics : aucune donnée personnelle", async () => {
  const r = await appel("GET", "/api/salles/1/creneaux");
  assert.equal(r.status, 200);
  assert.ok(r.corps.length > 0);
  assert.deepEqual(Object.keys(r.corps[0]).sort(), ["date", "heureDebut", "heureFin"]);
});

test("liste des membres réservée à l'administrateur, sans mot de passe", async () => {
  const { token: membre } = await connexion("sarra@example.tn", "Membre123!");
  const { token: admin } = await connexion("admin@coworktn.tn", "Admin123!");
  assert.equal((await appel("GET", "/api/membres", { token: membre })).status, 403);
  const liste = await appel("GET", "/api/membres", { token: admin });
  assert.equal(liste.status, 200);
  assert.ok(!JSON.stringify(liste.corps).includes("motDePasse"));
});

test("route inconnue → 404 JSON ; JSON mal formé → 400", async () => {
  assert.equal((await appel("GET", "/api/inexistant")).status, 404);
  const res = await fetch(`${base}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: "{pas du json" });
  assert.equal(res.status, 400);
});

test("salles réelles : filtre par zone, localisations et images distinctes", async () => {
  const toutes = (await appel("GET", "/api/salles")).corps.filter((s) => s.id <= 50);
  const parZone = {};
  toutes.forEach((s) => (parZone[s.region] = (parZone[s.region] || 0) + 1));
  assert.deepEqual(Object.keys(parZone).sort(), ["Grand Tunis", "Monastir", "Sfax", "Sousse"]);
  const sfax = (await appel("GET", "/api/salles?region=Sfax")).corps.filter((s) => s.id <= 50);
  assert.equal(sfax.length, parZone.Sfax);
  assert.ok(sfax.every((s) => s.ville === "Sfax"));
  assert.equal(new Set(toutes.map((s) => s.image)).size, toutes.length, "une image distincte par salle");
  assert.equal(new Set(toutes.map((s) => s.nom)).size, toutes.length, "noms distincts");
  assert.ok(toutes.every((s) => s.description && s.adresse && s.latitude && s.longitude && s.source));
});

test("salle : nouveaux champs validés à la création (admin)", async () => {
  const { token: admin } = await connexion("admin@coworktn.tn", "Admin123!");
  const base = { nom: "Salle Ville", type: "open-space", capacite: 3, tarifHoraire: 5 };
  const ok = await appel("POST", "/api/salles", { token: admin, corps: { ...base, region: "Sfax", ville: "Sfax", adresse: "Rue X", description: "Courte description", latitude: 34.74, longitude: 10.76, tarifSource: "reel" } });
  assert.equal(ok.status, 201);
  assert.equal(ok.corps.region, "Sfax");
  assert.equal((await appel("POST", "/api/salles", { token: admin, corps: { ...base, latitude: 120 } })).status, 400);
  assert.equal((await appel("POST", "/api/salles", { token: admin, corps: { ...base, tarifSource: "gratuit" } })).status, 400);
  assert.equal((await appel("POST", "/api/salles", { token: admin, corps: { ...base, description: "x".repeat(401) } })).status, 400);
});
