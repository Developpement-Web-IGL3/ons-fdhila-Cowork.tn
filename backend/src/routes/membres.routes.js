const express = require("express");
const db = require("../db/database");
const { parseId } = require("../utils/validation");
const { donneesInvalides, introuvable } = require("../utils/erreurs");

const { authentifier, exigerAdmin, estAdmin } = require("../utils/auth");

const router = express.Router();
router.use(authentifier);

// Le mot de passe (même haché) n'est jamais renvoyé
const COLONNES = "id, nom, email, telephone, abonnementId, dateDebutAbonnement, role";
const interdit = (res) =>
  res.status(403).json({ message: "Vous ne pouvez pas accéder au compte d'un autre membre" });

/**
 * @openapi
 * /api/membres:
 *   get:
 *     tags: [Membres]
 *     security:
 *       - bearerAuth: []
 *     summary: Liste des membres
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: Liste des membres
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Membre' }
 */
router.get("/", exigerAdmin, (_req, res) => {
  res.json(db.prepare(`SELECT ${COLONNES} FROM membres ORDER BY id`).all());
});

/**
 * @openapi
 * /api/membres/{id}:
 *   get:
 *     tags: [Membres]
 *     security:
 *       - bearerAuth: []
 *     summary: Détail d'un membre
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: Le membre demandé
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Membre' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.get("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  if (!estAdmin(req) && id !== req.utilisateur.id) return interdit(res);
  const m = db.prepare(`SELECT ${COLONNES} FROM membres WHERE id = ?`).get(id);
  if (!m) return introuvable(res, "Membre");
  res.json(m);
});

/**
 * @openapi
 * /api/membres/{id}/abonnement:
 *   put:
 *     tags: [Membres]
 *     security:
 *       - bearerAuth: []
 *     summary: Choisir ou changer de formule d'abonnement
 *     description: Met à jour la formule du membre (null pour résilier). Les tarifs des prochaines réservations changent.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [abonnementId]
 *             properties:
 *               abonnementId: { type: integer, nullable: true, example: 3 }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: Membre mis à jour
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Membre' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.put("/:id/abonnement", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  if (!estAdmin(req) && id !== req.utilisateur.id) return interdit(res);
  const { abonnementId } = req.body ?? {};
  if (abonnementId !== null && parseId(abonnementId) === null) {
    return donneesInvalides(res, ["abonnementId : entier > 0 ou null"]);
  }
  if (!db.prepare("SELECT 1 FROM membres WHERE id = ?").get(id))
    return introuvable(res, "Membre");
  if (
    abonnementId !== null &&
    !db.prepare("SELECT 1 FROM abonnements WHERE id = ?").get(abonnementId)
  ) {
    return introuvable(res, "Abonnement");
  }
  const debut =
    abonnementId === null ? null : new Date().toISOString().slice(0, 10);
  db.prepare(
    "UPDATE membres SET abonnementId = ?, dateDebutAbonnement = ? WHERE id = ?",
  ).run(abonnementId, debut, id);
  res.json(db.prepare(`SELECT ${COLONNES} FROM membres WHERE id = ?`).get(id));
});

module.exports = router;
