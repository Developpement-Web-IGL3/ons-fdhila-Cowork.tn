const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");
const SALLES = require("./seed-salles");
const { calculerPrix } = require("../utils/tarif");
const { hasherMotDePasse } = require("../utils/auth");

// Le chemin de la base est relatif au dossier backend (et non au dossier courant du terminal) :
// l'API trouve toujours la même base, qu'on la lance depuis backend/ ou backend/src/.
const racineBackend = path.resolve(__dirname, "..", "..");
const dbPath = path.resolve(racineBackend, process.env.DB_PATH || "./data/coworktn.db");
fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
  CREATE TABLE IF NOT EXISTS salles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('open-space','bureau-prive','salle-reunion')),
    capacite INTEGER NOT NULL CHECK (capacite >= 1),
    tarifHoraire REAL NOT NULL CHECK (tarifHoraire > 0),
    equipements TEXT NOT NULL DEFAULT '[]',
    actif INTEGER NOT NULL DEFAULT 1,
    image TEXT,
    espace TEXT,
    region TEXT,
    ville TEXT,
    quartier TEXT,
    adresse TEXT,
    description TEXT,
    latitude REAL,
    longitude REAL,
    tarifSource TEXT NOT NULL DEFAULT 'estime' CHECK (tarifSource IN ('reel','estime')),
    tarifIndicatif TEXT,
    source TEXT
  );

  CREATE TABLE IF NOT EXISTS abonnements (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL UNIQUE,
    prixMensuel REAL NOT NULL CHECK (prixMensuel >= 0),
    heuresIncluses INTEGER,                       -- NULL = illimitées
    reductionPourcent REAL NOT NULL CHECK (reductionPourcent BETWEEN 0 AND 100)
  );

  CREATE TABLE IF NOT EXISTS membres (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    nom TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    telephone TEXT,
    abonnementId INTEGER REFERENCES abonnements(id) ON DELETE SET NULL,
    dateDebutAbonnement TEXT,
    role TEXT NOT NULL DEFAULT 'membre' CHECK (role IN ('membre','admin')),
    motDePasse TEXT
  );

  CREATE TABLE IF NOT EXISTS reservations (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    salleId INTEGER NOT NULL REFERENCES salles(id),
    membreId INTEGER NOT NULL REFERENCES membres(id),
    date TEXT NOT NULL,
    heureDebut TEXT NOT NULL,
    heureFin TEXT NOT NULL,
    prixTotal REAL NOT NULL,
    statut TEXT NOT NULL DEFAULT 'confirmee'
      CHECK (statut IN ('en-attente','confirmee','annulee'))
  );
`);

/** Date AAAA-MM-JJ (fuseau local) décalée de n jours par rapport à aujourd'hui. */
function datePlus(jours) {
  const d = new Date();
  d.setDate(d.getDate() + jours);
  return d.toLocaleDateString("en-CA");
}

// ---------------------------------------------------------------------------
// Initialisation / migration (exécutée une seule fois, suivie par PRAGMA user_version)
//   v2 : colonne `image` + 50 salles (mêmes id/noms/images que le frontend)
//   v3 : comptes (colonnes `role` et `motDePasse`), administrateur de démonstration
//   v4 : salles réelles (espaces de coworking tunisiens) : localisation, description, tarif réel/estimé
// ---------------------------------------------------------------------------
const VERSION_SCHEMA = 4;
const COLONNES_V4 = {
  espace: "TEXT", region: "TEXT", ville: "TEXT", quartier: "TEXT", adresse: "TEXT", description: "TEXT",
  latitude: "REAL", longitude: "REAL", tarifSource: "TEXT NOT NULL DEFAULT 'estime'", tarifIndicatif: "TEXT", source: "TEXT",
};

if (db.pragma("user_version", { simple: true }) < VERSION_SCHEMA) {
  const migrer = db.transaction(() => {
    // 1. Base créée avant la v2 : ajouter la colonne image
    const colonnes = db.prepare("PRAGMA table_info(salles)").all().map((c) => c.name);
    if (!colonnes.includes("image")) db.exec("ALTER TABLE salles ADD COLUMN image TEXT");

    // 1 bis. Base créée avant la v4 : ajouter les colonnes de localisation / description / tarif
    for (const [nom, def] of Object.entries(COLONNES_V4)) {
      if (!colonnes.includes(nom)) db.exec(`ALTER TABLE salles ADD COLUMN ${nom} ${def}`);
    }

    // 2. Installer / mettre à jour les 50 salles (clé = id : les réservations existantes restent valides).
    //    Les salles créées ensuite par l'administrateur (id > 50) ne sont jamais modifiées.
    const upsert = db.prepare(`
      INSERT INTO salles (id, nom, type, capacite, tarifHoraire, equipements, image, espace, region, ville, quartier,
                          adresse, description, latitude, longitude, tarifSource, tarifIndicatif, source)
      VALUES (@id, @nom, @type, @capacite, @tarifHoraire, @equipements, @image, @espace, @region, @ville, @quartier,
              @adresse, @description, @latitude, @longitude, @tarifSource, @tarifIndicatif, @source)
      ON CONFLICT(id) DO UPDATE SET
        nom=excluded.nom, type=excluded.type, capacite=excluded.capacite, tarifHoraire=excluded.tarifHoraire,
        equipements=excluded.equipements, image=excluded.image, espace=excluded.espace, region=excluded.region,
        ville=excluded.ville, quartier=excluded.quartier, adresse=excluded.adresse, description=excluded.description,
        latitude=excluded.latitude, longitude=excluded.longitude, tarifSource=excluded.tarifSource,
        tarifIndicatif=excluded.tarifIndicatif, source=excluded.source`);
    for (const salle of SALLES) upsert.run({ ...salle, equipements: JSON.stringify(salle.equipements) });

    // 3. Formules, membres et réservations de démonstration (uniquement si les tables sont vides)
    if (db.prepare("SELECT COUNT(*) AS n FROM abonnements").get().n === 0) {
      const addAbo = db.prepare(
        "INSERT INTO abonnements (nom, prixMensuel, heuresIncluses, reductionPourcent) VALUES (?,?,?,?)",
      );
      addAbo.run("Basic", 49, 5, 10);
      addAbo.run("Pro", 129, 20, 30);
      addAbo.run("Premium", 249, null, 50);
    }

    if (db.prepare("SELECT COUNT(*) AS n FROM membres").get().n === 0) {
      const addMembre = db.prepare(
        "INSERT INTO membres (nom, email, telephone, abonnementId, dateDebutAbonnement) VALUES (?,?,?,?,?)",
      );
      addMembre.run("Sarra Ben Ali", "sarra@example.tn", "20 123 456", 2, datePlus(-20));
      addMembre.run("Ahmed Trabelsi", "ahmed@example.tn", "22 456 789", null, null);
    }

    if (db.prepare("SELECT COUNT(*) AS n FROM reservations").get().n === 0) {
      const tarif = db.prepare("SELECT tarifHoraire FROM salles WHERE id = ?");
      const reduction = db.prepare(
        `SELECT COALESCE(a.reductionPourcent, 0) AS r FROM membres m
         LEFT JOIN abonnements a ON a.id = m.abonnementId WHERE m.id = ?`,
      );
      const addResa = db.prepare(
        `INSERT INTO reservations (salleId, membreId, date, heureDebut, heureFin, prixTotal, statut)
         VALUES (?,?,?,?,?,?,?)`,
      );
      // [salleId, membreId, jours à partir d'aujourd'hui, début, fin, statut]
      [
        [1, 1, 3, "09:00", "11:30", "confirmee"],   // salle 1 (25 TND/h), membre Pro : 43,75 TND (exemple du cahier des charges)
        [2, 1, 4, "14:00", "16:00", "en-attente"],
        [4, 1, 7, "10:00", "13:00", "annulee"],
        [1, 2, 3, "14:00", "16:00", "confirmee"],    // membre sans abonnement : plein tarif
      ].forEach(([salleId, membreId, jours, debut, fin, statut]) => {
        const prix = calculerPrix(
          debut, fin, tarif.get(salleId).tarifHoraire, reduction.get(membreId).r,
        );
        addResa.run(salleId, membreId, datePlus(jours), debut, fin, prix, statut);
      });
    }

    // ---- v3 : authentification ----
    const colonnesMembres = db.prepare("PRAGMA table_info(membres)").all().map((c) => c.name);
    if (!colonnesMembres.includes("role"))
      db.exec("ALTER TABLE membres ADD COLUMN role TEXT NOT NULL DEFAULT 'membre'");
    if (!colonnesMembres.includes("motDePasse"))
      db.exec("ALTER TABLE membres ADD COLUMN motDePasse TEXT");

    // Mot de passe de démonstration pour les membres existants qui n'en ont pas
    const MDP_MEMBRE = "Membre123!";
    const sansMdp = db.prepare("SELECT id FROM membres WHERE motDePasse IS NULL").all();
    const majMdp = db.prepare("UPDATE membres SET motDePasse = ? WHERE id = ?");
    sansMdp.forEach((m) => majMdp.run(hasherMotDePasse(MDP_MEMBRE), m.id));

    // Administrateur de démonstration
    if (!db.prepare("SELECT 1 FROM membres WHERE role = 'admin'").get() &&
        !db.prepare("SELECT 1 FROM membres WHERE email = 'admin@coworktn.tn'").get()) {
      db.prepare(
        `INSERT INTO membres (nom, email, telephone, abonnementId, dateDebutAbonnement, role, motDePasse)
         VALUES ('Administrateur CoWorkTN', 'admin@coworktn.tn', '71 000 000', NULL, NULL, 'admin', ?)`,
      ).run(hasherMotDePasse("Admin123!"));
    }

    db.pragma(`user_version = ${VERSION_SCHEMA}`);
  });
  migrer();
}

module.exports = db;
