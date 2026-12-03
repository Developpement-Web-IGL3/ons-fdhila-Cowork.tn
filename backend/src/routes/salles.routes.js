const express = require("express");
const db = require("../db/database");
const { toSalle, valeursSalle } = require("../utils/mappers");
const { parseId, validerSalle, RE_DATE } = require("../utils/validation");
const { donneesInvalides, introuvable, conflit } = require("../utils/erreurs");

const { authentifier, exigerAdmin } = require("../utils/auth");

const router = express.Router();

/**
 * @openapi
 * /api/salles:
 *   get:
 *     tags: [Salles]
 *     summary: Liste des salles
 *     description: Retourne toutes les salles, avec filtres facultatifs par type, par zone (region) et par capacité minimale.
 *     parameters:
 *       - in: query
 *         name: type
 *         schema: { type: string, enum: [open-space, bureau-prive, salle-reunion] }
 *         description: Filtrer par type de salle
 *       - in: query
 *         name: region
 *         schema: { type: string, example: Sfax }
 *         description: Filtrer par zone (Grand Tunis, Sousse, Sfax, Monastir)
 *       - in: query
 *         name: capaciteMin
 *         schema: { type: integer, minimum: 1 }
 *         description: Capacité minimale
 *     responses:
 *       200:
 *         description: Liste des salles
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Salle' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 */
router.get("/", (req, res) => {
  const { type, capaciteMin, region } = req.query;
  const erreurs = [];
  if (
    capaciteMin !== undefined &&
    !(Number.isInteger(+capaciteMin) && +capaciteMin >= 1)
  ) {
    erreurs.push("capaciteMin : entier >= 1");
  }
  if (erreurs.length) return donneesInvalides(res, erreurs);

  let sql = "SELECT * FROM salles WHERE 1=1";
  const params = [];
  if (type) {
    sql += " AND type = ?";
    params.push(type);
  }
  if (typeof region === "string" && region.trim()) {
    sql += " AND region = ?";
    params.push(region.trim());
  }
  if (capaciteMin) {
    sql += " AND capacite >= ?";
    params.push(+capaciteMin);
  }
  sql += " ORDER BY id";
  res.json(
    db
      .prepare(sql)
      .all(...params)
      .map(toSalle),
  );
});

/**
 * @openapi
 * /api/salles/{id}:
 *   get:
 *     tags: [Salles]
 *     summary: Détail d'une salle
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: La salle demandée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Salle' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.get("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  const salle = db.prepare("SELECT * FROM salles WHERE id = ?").get(id);
  if (!salle) return introuvable(res, "Salle");
  res.json(toSalle(salle));
});

/**
 * @openapi
 * /api/salles/{id}/creneaux:
 *   get:
 *     tags: [Salles]
 *     summary: Créneaux occupés à venir d'une salle
 *     description: |
 *       Liste publique des créneaux déjà réservés (réservations non annulées, à partir d'aujourd'hui).
 *       Ne contient aucune information sur les membres.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Créneaux occupés, triés par date et heure
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   date: { type: string, format: date, example: '2026-12-10' }
 *                   heureDebut: { type: string, example: '09:00' }
 *                   heureFin: { type: string, example: '11:30' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.get("/:id/creneaux", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  if (!db.prepare("SELECT 1 FROM salles WHERE id = ?").get(id))
    return introuvable(res, "Salle");
  const aujourdhui = new Date().toLocaleDateString("en-CA");
  res.json(
    db
      .prepare(
        `SELECT date, heureDebut, heureFin FROM reservations
         WHERE salleId = ? AND statut != 'annulee' AND date >= ?
         ORDER BY date, heureDebut`,
      )
      .all(id, aujourdhui),
  );
});

/**
 * @openapi
 * /api/salles/{id}/disponibilites:
 *   get:
 *     tags: [Salles]
 *     summary: Créneaux occupés d'une salle pour une date
 *     description: Retourne les créneaux déjà réservés (réservations non annulées) pour la date donnée.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *       - in: query
 *         name: date
 *         required: true
 *         schema: { type: string, format: date, example: '2026-11-25' }
 *         description: Date au format AAAA-MM-JJ
 *     responses:
 *       200:
 *         description: Créneaux occupés
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Disponibilites' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.get("/:id/disponibilites", (req, res) => {
  const id = parseId(req.params.id);
  const { date } = req.query;
  const erreurs = [];
  if (id === null) erreurs.push("id : entier > 0");
  if (typeof date !== "string" || !RE_DATE.test(date))
    erreurs.push("date : format AAAA-MM-JJ obligatoire");
  if (erreurs.length) return donneesInvalides(res, erreurs);

  if (!db.prepare("SELECT 1 FROM salles WHERE id = ?").get(id))
    return introuvable(res, "Salle");

  const creneauxOccupes = db
    .prepare(
      `SELECT id AS reservationId, heureDebut, heureFin FROM reservations
     WHERE salleId = ? AND date = ? AND statut != 'annulee' ORDER BY heureDebut`,
    )
    .all(id, date);
  res.json({ salleId: id, date, creneauxOccupes });
});

/**
 * @openapi
 * /api/salles:
 *   post:
 *     tags: [Salles]
 *     security:
 *       - bearerAuth: []
 *     summary: Créer une salle
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/SalleInput' }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       201:
 *         description: Salle créée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Salle' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 */
router.post("/", authentifier, exigerAdmin, (req, res) => {
  const erreurs = validerSalle(req.body);
  if (erreurs.length) return donneesInvalides(res, erreurs);
  const info = db
    .prepare(
      `INSERT INTO salles (nom, type, capacite, tarifHoraire, equipements, actif, image, espace, region, ville, quartier,
                           adresse, description, latitude, longitude, tarifSource, tarifIndicatif, source)
       VALUES (@nom, @type, @capacite, @tarifHoraire, @equipements, @actif, @image, @espace, @region, @ville, @quartier,
               @adresse, @description, @latitude, @longitude, @tarifSource, @tarifIndicatif, @source)`,
    )
    .run(valeursSalle(req.body));
  const cree = toSalle(
    db.prepare("SELECT * FROM salles WHERE id = ?").get(info.lastInsertRowid),
  );
  res.status(201).location(`/api/salles/${cree.id}`).json(cree);
});

/**
 * @openapi
 * /api/salles/{id}:
 *   put:
 *     tags: [Salles]
 *     security:
 *       - bearerAuth: []
 *     summary: Modifier une salle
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
 *           schema: { $ref: '#/components/schemas/SalleInput' }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: Salle modifiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Salle' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.put("/:id", authentifier, exigerAdmin, (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  const erreurs = validerSalle(req.body);
  if (erreurs.length) return donneesInvalides(res, erreurs);
  if (!db.prepare("SELECT 1 FROM salles WHERE id = ?").get(id))
    return introuvable(res, "Salle");

  db.prepare(
    `UPDATE salles SET nom=@nom, type=@type, capacite=@capacite, tarifHoraire=@tarifHoraire, equipements=@equipements,
       actif=@actif, image=@image, espace=@espace, region=@region, ville=@ville, quartier=@quartier, adresse=@adresse,
       description=@description, latitude=@latitude, longitude=@longitude, tarifSource=@tarifSource,
       tarifIndicatif=@tarifIndicatif, source=@source WHERE id=@id`,
  ).run({ ...valeursSalle(req.body), id });
  res.json(toSalle(db.prepare("SELECT * FROM salles WHERE id = ?").get(id)));
});

/**
 * @openapi
 * /api/salles/{id}:
 *   delete:
 *     tags: [Salles]
 *     security:
 *       - bearerAuth: []
 *     summary: Supprimer une salle
 *     description: Impossible si la salle possède des réservations (409). Désactivez-la plutôt (actif = false).
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       204: { description: Salle supprimée }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 *       409: { $ref: '#/components/responses/Conflit' }
 */
router.delete("/:id", authentifier, exigerAdmin, (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  if (!db.prepare("SELECT 1 FROM salles WHERE id = ?").get(id))
    return introuvable(res, "Salle");
  if (db.prepare("SELECT 1 FROM reservations WHERE salleId = ?").get(id)) {
    return conflit(
      res,
      "Cette salle possède des réservations : désactivez-la au lieu de la supprimer",
    );
  }
  db.prepare("DELETE FROM salles WHERE id = ?").run(id);
  res.status(204).end();
});

module.exports = router;
