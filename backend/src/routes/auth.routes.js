const express = require("express");
const db = require("../db/database");
const { hasherMotDePasse, verifierMotDePasse, signerToken, authentifier } = require("../utils/auth");
const { donneesInvalides, conflit } = require("../utils/erreurs");

const router = express.Router();

const COLONNES = "id, nom, email, telephone, abonnementId, dateDebutAbonnement, role";

/**
 * @openapi
 * /api/auth/login:
 *   post:
 *     tags: [Authentification]
 *     summary: Se connecter
 *     description: |
 *       Retourne un jeton JWT à envoyer ensuite dans l'en-tête `Authorization: Bearer <jeton>`.
 *       Comptes de démonstration : `admin@coworktn.tn` / `Admin123!` (administrateur),
 *       `sarra@example.tn` / `Membre123!` (membre Pro), `ahmed@example.tn` / `Membre123!` (membre sans abonnement).
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [email, motDePasse]
 *             properties:
 *               email: { type: string, example: sarra@example.tn }
 *               motDePasse: { type: string, example: Membre123! }
 *     responses:
 *       200:
 *         description: Connexion réussie
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token: { type: string }
 *                 utilisateur: { $ref: '#/components/schemas/Membre' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 */
router.post("/login", (req, res) => {
  const { email, motDePasse } = req.body ?? {};
  const erreurs = [];
  if (typeof email !== "string" || !email.trim()) erreurs.push("email : obligatoire");
  if (typeof motDePasse !== "string" || !motDePasse) erreurs.push("motDePasse : obligatoire");
  if (erreurs.length) return donneesInvalides(res, erreurs);

  const membre = db
    .prepare("SELECT * FROM membres WHERE lower(email) = lower(?)")
    .get(email.trim());
  if (!membre || !verifierMotDePasse(motDePasse, membre.motDePasse)) {
    return res.status(401).json({ message: "Email ou mot de passe incorrect" });
  }
  const utilisateur = db.prepare(`SELECT ${COLONNES} FROM membres WHERE id = ?`).get(membre.id);
  res.json({ token: signerToken(membre), utilisateur });
});

/**
 * @openapi
 * /api/auth/register:
 *   post:
 *     tags: [Authentification]
 *     summary: Créer un compte membre
 *     description: |
 *       Crée un compte avec le rôle `membre` (sans abonnement) et connecte directement l'utilisateur
 *       (la réponse contient un jeton JWT). Le rôle administrateur ne peut pas être demandé ici.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [nom, email, motDePasse]
 *             properties:
 *               nom: { type: string, example: Ons Fdhila }
 *               email: { type: string, example: ons@example.tn }
 *               telephone: { type: string, example: '22 333 444' }
 *               motDePasse: { type: string, minLength: 8, example: MotDePasse1 }
 *     responses:
 *       201:
 *         description: Compte créé et connecté
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 token: { type: string }
 *                 utilisateur: { $ref: '#/components/schemas/Membre' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       409: { $ref: '#/components/responses/Conflit' }
 */
router.post("/register", (req, res) => {
  const { nom, email, telephone, motDePasse } = req.body ?? {};
  const erreurs = [];
  if (typeof nom !== "string" || nom.trim().length < 2) erreurs.push("nom : 2 caractères minimum");
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    erreurs.push("email : adresse invalide");
  if (typeof motDePasse !== "string" || motDePasse.length < 8)
    erreurs.push("motDePasse : 8 caractères minimum");
  if (telephone !== undefined && telephone !== null && typeof telephone !== "string")
    erreurs.push("telephone : texte");
  if (erreurs.length) return donneesInvalides(res, erreurs);

  if (db.prepare("SELECT 1 FROM membres WHERE lower(email) = lower(?)").get(email.trim())) {
    return conflit(res, "Un compte existe déjà avec cette adresse email");
  }
  const info = db
    .prepare(
      `INSERT INTO membres (nom, email, telephone, role, motDePasse)
       VALUES (?, ?, ?, 'membre', ?)`,
    )
    .run(nom.trim(), email.trim(), telephone?.trim() || null, hasherMotDePasse(motDePasse));
  const utilisateur = db.prepare(`SELECT ${COLONNES} FROM membres WHERE id = ?`).get(info.lastInsertRowid);
  const membre = { ...utilisateur };
  res.status(201).location(`/api/membres/${utilisateur.id}`).json({ token: signerToken(membre), utilisateur });
});

/**
 * @openapi
 * /api/auth/me:
 *   get:
 *     tags: [Authentification]
 *     summary: Utilisateur connecté
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Profil de l'utilisateur du jeton
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Membre' }
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 */
router.get("/me", authentifier, (req, res) => {
  const u = db.prepare(`SELECT ${COLONNES} FROM membres WHERE id = ?`).get(req.utilisateur.id);
  if (!u) return res.status(401).json({ message: "Compte introuvable" });
  res.json(u);
});

module.exports = router;
