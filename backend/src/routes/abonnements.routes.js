const express = require("express");
const db = require("../db/database");
const { parseId, validerAbonnement } = require("../utils/validation");
const { donneesInvalides, introuvable, conflit } = require("../utils/erreurs");

const { authentifier, exigerAdmin } = require("../utils/auth");

const router = express.Router();

/**
 * @openapi
 * /api/abonnements:
 *   get:
 *     tags: [Abonnements]
 *     summary: Liste des formules d'abonnement
 *     responses:
 *       200:
 *         description: Liste des formules
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Abonnement' }
 */
router.get("/", (_req, res) => {
  res.json(db.prepare("SELECT * FROM abonnements ORDER BY prixMensuel").all());
});

/**
 * @openapi
 * /api/abonnements/{id}:
 *   get:
 *     tags: [Abonnements]
 *     summary: Détail d'une formule
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: La formule demandée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Abonnement' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.get("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  const abo = db.prepare("SELECT * FROM abonnements WHERE id = ?").get(id);
  if (!abo) return introuvable(res, "Abonnement");
  res.json(abo);
});

/**
 * @openapi
 * /api/abonnements:
 *   post:
 *     tags: [Abonnements]
 *     security:
 *       - bearerAuth: []
 *     summary: Créer une formule d'abonnement
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/AbonnementInput' }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       201:
 *         description: Formule créée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Abonnement' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       409: { $ref: '#/components/responses/Conflit' }
 */
router.post("/", authentifier, exigerAdmin, (req, res) => {
  const erreurs = validerAbonnement(req.body);
  if (erreurs.length) return donneesInvalides(res, erreurs);
  const {
    nom,
    prixMensuel,
    heuresIncluses = null,
    reductionPourcent,
  } = req.body;
  if (db.prepare("SELECT 1 FROM abonnements WHERE nom = ?").get(nom.trim())) {
    return conflit(res, `Une formule nommée « ${nom.trim()} » existe déjà`);
  }
  const info = db
    .prepare(
      "INSERT INTO abonnements (nom, prixMensuel, heuresIncluses, reductionPourcent) VALUES (?,?,?,?)",
    )
    .run(nom.trim(), prixMensuel, heuresIncluses, reductionPourcent);
  const cree = db
    .prepare("SELECT * FROM abonnements WHERE id = ?")
    .get(info.lastInsertRowid);
  res.status(201).location(`/api/abonnements/${cree.id}`).json(cree);
});

/**
 * @openapi
 * /api/abonnements/{id}:
 *   put:
 *     tags: [Abonnements]
 *     security:
 *       - bearerAuth: []
 *     summary: Modifier une formule
 *     description: Réservé aux administrateurs.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/AbonnementInput' }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: Formule modifiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Abonnement' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 *       409: { $ref: '#/components/responses/Conflit' }
 */
router.put("/:id", authentifier, exigerAdmin, (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  const erreurs = validerAbonnement(req.body);
  if (erreurs.length) return donneesInvalides(res, erreurs);
  if (!db.prepare("SELECT 1 FROM abonnements WHERE id = ?").get(id))
    return introuvable(res, "Abonnement");

  const {
    nom,
    prixMensuel,
    heuresIncluses = null,
    reductionPourcent,
  } = req.body;
  if (
    db
      .prepare("SELECT 1 FROM abonnements WHERE nom = ? AND id != ?")
      .get(nom.trim(), id)
  ) {
    return conflit(res, `Une formule nommée « ${nom.trim()} » existe déjà`);
  }
  db.prepare(
    "UPDATE abonnements SET nom=?, prixMensuel=?, heuresIncluses=?, reductionPourcent=? WHERE id=?",
  ).run(nom.trim(), prixMensuel, heuresIncluses, reductionPourcent, id);
  res.json(db.prepare("SELECT * FROM abonnements WHERE id = ?").get(id));
});

/**
 * @openapi
 * /api/abonnements/{id}:
 *   delete:
 *     tags: [Abonnements]
 *     security:
 *       - bearerAuth: []
 *     summary: Supprimer une formule
 *     description: Les membres abonnés à cette formule se retrouvent sans abonnement.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       204: { description: Formule supprimée }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.delete("/:id", authentifier, exigerAdmin, (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  if (!db.prepare("SELECT 1 FROM abonnements WHERE id = ?").get(id))
    return introuvable(res, "Abonnement");
  db.prepare("DELETE FROM abonnements WHERE id = ?").run(id);
  res.status(204).end();
});

module.exports = router;
