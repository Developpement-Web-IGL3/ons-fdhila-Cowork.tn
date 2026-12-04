const express = require("express");
const db = require("../db/database");
const { enMinutes, calculerPrix } = require("../utils/tarif");
const { parseId, validerReservation, RE_DATE } = require("../utils/validation");
const { donneesInvalides, introuvable, conflit } = require("../utils/erreurs");

const { authentifier, estAdmin } = require("../utils/auth");

const router = express.Router();
router.use(authentifier); // toutes les routes de réservation exigent une connexion

/** Un membre ne gère que ses réservations ; l'administrateur gère toutes. */
const peutAcceder = (req, membreId) => estAdmin(req) || req.utilisateur.id === membreId;
const interdit = (res) =>
  res.status(403).json({ message: "Vous ne pouvez pas accéder aux réservations d'un autre membre" });

/** Chevauchement : début < fin_existante ET fin > début_existant (même salle, même date, non annulée). */
function creneauOccupe(salleId, date, debut, fin, ignorerId = 0) {
  const autres = db
    .prepare(
      `SELECT heureDebut, heureFin FROM reservations
     WHERE salleId = ? AND date = ? AND statut != 'annulee' AND id != ?`,
    )
    .all(salleId, date, ignorerId);
  return autres.some(
    (r) =>
      enMinutes(debut) < enMinutes(r.heureFin) &&
      enMinutes(fin) > enMinutes(r.heureDebut),
  );
}

/** Valide, vérifie les références, détecte les conflits, calcule le prix. Retourne { erreur } ou { valeurs }. */
function preparer(body, ignorerId = 0) {
  const erreurs = validerReservation(body);
  if (erreurs.length)
    return { status: 400, corps: { message: "Données invalides", erreurs } };

  const salle = db
    .prepare("SELECT * FROM salles WHERE id = ?")
    .get(body.salleId);
  if (!salle) return { status: 404, corps: { message: "Salle introuvable" } };
  if (!salle.actif)
    return {
      status: 409,
      corps: { message: "Cette salle n'est plus disponible à la réservation" },
    };

  const membre = db
    .prepare("SELECT * FROM membres WHERE id = ?")
    .get(body.membreId);
  if (!membre) return { status: 404, corps: { message: "Membre introuvable" } };

  if (
    creneauOccupe(
      salle.id,
      body.date,
      body.heureDebut,
      body.heureFin,
      ignorerId,
    )
  ) {
    return {
      status: 409,
      corps: {
        message:
          "Créneau indisponible : la salle est déjà réservée sur cette plage horaire",
      },
    };
  }

  let reduction = 0;
  if (membre.abonnementId) {
    reduction =
      db
        .prepare("SELECT reductionPourcent FROM abonnements WHERE id = ?")
        .get(membre.abonnementId)?.reductionPourcent ?? 0;
  }
  const prixTotal = calculerPrix(
    body.heureDebut,
    body.heureFin,
    salle.tarifHoraire,
    reduction,
  );
  return { valeurs: { ...body, prixTotal } };
}

/**
 * @openapi
 * /api/reservations:
 *   get:
 *     tags: [Réservations]
 *     security:
 *       - bearerAuth: []
 *     summary: Liste des réservations
 *     description: Filtres facultatifs. Sans filtre, retourne toutes les réservations (vue administrateur).
 *     parameters:
 *       - in: query
 *         name: membreId
 *         schema: { type: integer }
 *         description: Réservations d'un membre ("Mes réservations")
 *       - in: query
 *         name: salleId
 *         schema: { type: integer }
 *       - in: query
 *         name: statut
 *         schema: { type: string, enum: [en-attente, confirmee, annulee] }
 *       - in: query
 *         name: date
 *         schema: { type: string, format: date }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: Liste des réservations
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items: { $ref: '#/components/schemas/Reservation' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 */
router.get("/", (req, res) => {
  const { membreId, salleId, statut, date } = req.query;
  const erreurs = [];
  if (membreId !== undefined && parseId(membreId) === null)
    erreurs.push("membreId : entier > 0");
  if (salleId !== undefined && parseId(salleId) === null)
    erreurs.push("salleId : entier > 0");
  if (
    statut !== undefined &&
    !["en-attente", "confirmee", "annulee"].includes(statut)
  )
    erreurs.push("statut invalide");
  if (date !== undefined && !RE_DATE.test(date))
    erreurs.push("date : format AAAA-MM-JJ");
  if (erreurs.length) return donneesInvalides(res, erreurs);
  if (!estAdmin(req) && membreId && +membreId !== req.utilisateur.id) return interdit(res);

  let sql = "SELECT * FROM reservations WHERE 1=1";
  const params = [];
  if (!estAdmin(req)) {
    sql += " AND membreId = ?";
    params.push(req.utilisateur.id);
  } else if (membreId) {
    sql += " AND membreId = ?";
    params.push(+membreId);
  }
  if (salleId) {
    sql += " AND salleId = ?";
    params.push(+salleId);
  }
  if (statut) {
    sql += " AND statut = ?";
    params.push(statut);
  }
  if (date) {
    sql += " AND date = ?";
    params.push(date);
  }
  sql += " ORDER BY date, heureDebut";
  res.json(db.prepare(sql).all(...params));
});

/**
 * @openapi
 * /api/reservations/{id}:
 *   get:
 *     tags: [Réservations]
 *     security:
 *       - bearerAuth: []
 *     summary: Détail d'une réservation
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: La réservation demandée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Reservation' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.get("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  const r = db.prepare("SELECT * FROM reservations WHERE id = ?").get(id);
  if (!r) return introuvable(res, "Réservation");
  if (!peutAcceder(req, r.membreId)) return interdit(res);
  res.json(r);
});

/**
 * @openapi
 * /api/reservations:
 *   post:
 *     tags: [Réservations]
 *     security:
 *       - bearerAuth: []
 *     summary: Créer une réservation
 *     description: |
 *       Le prix total est calculé par le serveur : durée × tarif horaire de la salle,
 *       puis réduction de l'abonnement du membre. Durée minimale : 1 h. Date non passée.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ReservationInput' }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       201:
 *         description: Réservation créée (statut confirmee)
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Reservation' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 *       409: { $ref: '#/components/responses/Conflit' }
 */
router.post("/", (req, res) => {
  if (!estAdmin(req) && req.body?.membreId !== undefined && +req.body.membreId !== req.utilisateur.id)
    return interdit(res);
  const p = preparer(req.body);
  if (!p.valeurs) return res.status(p.status).json(p.corps);
  const v = p.valeurs;
  const info = db
    .prepare(
      `INSERT INTO reservations (salleId, membreId, date, heureDebut, heureFin, prixTotal, statut)
     VALUES (?,?,?,?,?,?, 'confirmee')`,
    )
    .run(v.salleId, v.membreId, v.date, v.heureDebut, v.heureFin, v.prixTotal);
  const cree = db
    .prepare("SELECT * FROM reservations WHERE id = ?")
    .get(info.lastInsertRowid);
  res.status(201).location(`/api/reservations/${cree.id}`).json(cree);
});

/**
 * @openapi
 * /api/reservations/{id}:
 *   put:
 *     tags: [Réservations]
 *     security:
 *       - bearerAuth: []
 *     summary: Modifier une réservation
 *     description: Mêmes règles que la création (conflit, durée, date). Le prix est recalculé.
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema: { $ref: '#/components/schemas/ReservationInput' }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: Réservation modifiée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Reservation' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 *       409: { $ref: '#/components/responses/Conflit' }
 */
router.put("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  const existante = db
    .prepare("SELECT * FROM reservations WHERE id = ?")
    .get(id);
  if (!existante) return introuvable(res, "Réservation");
  if (!peutAcceder(req, existante.membreId)) return interdit(res);
  if (!estAdmin(req) && req.body?.membreId !== undefined && +req.body.membreId !== req.utilisateur.id)
    return interdit(res);
  if (existante.statut === "annulee") {
    return conflit(res, "Une réservation annulée ne peut plus être modifiée");
  }

  const p = preparer(req.body, id);
  if (!p.valeurs) return res.status(p.status).json(p.corps);
  const v = p.valeurs;
  db.prepare(
    `UPDATE reservations SET salleId=?, membreId=?, date=?, heureDebut=?, heureFin=?, prixTotal=? WHERE id=?`,
  ).run(
    v.salleId,
    v.membreId,
    v.date,
    v.heureDebut,
    v.heureFin,
    v.prixTotal,
    id,
  );
  res.json(db.prepare("SELECT * FROM reservations WHERE id = ?").get(id));
});

/**
 * @openapi
 * /api/reservations/{id}/annuler:
 *   patch:
 *     tags: [Réservations]
 *     security:
 *       - bearerAuth: []
 *     summary: Annuler une réservation
 *     description: Passe le statut à "annulee" (la réservation reste consultable, le créneau est libéré).
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       200:
 *         description: Réservation annulée
 *         content:
 *           application/json:
 *             schema: { $ref: '#/components/schemas/Reservation' }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.patch("/:id/annuler", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  const cible = db.prepare("SELECT membreId FROM reservations WHERE id = ?").get(id);
  if (!cible) return introuvable(res, "Réservation");
  if (!peutAcceder(req, cible.membreId)) return interdit(res);
  db.prepare("UPDATE reservations SET statut = 'annulee' WHERE id = ?").run(id);
  res.json(db.prepare("SELECT * FROM reservations WHERE id = ?").get(id));
});

/**
 * @openapi
 * /api/reservations/{id}:
 *   delete:
 *     tags: [Réservations]
 *     security:
 *       - bearerAuth: []
 *     summary: Supprimer définitivement une réservation
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema: { type: integer }
 *     responses:
 *       401: { $ref: '#/components/responses/NonAuthentifie' }
 *       403: { $ref: '#/components/responses/Interdit' }
 *       204: { description: Réservation supprimée }
 *       400: { $ref: '#/components/responses/DonneesInvalides' }
 *       404: { $ref: '#/components/responses/Introuvable' }
 */
router.delete("/:id", (req, res) => {
  const id = parseId(req.params.id);
  if (id === null) return donneesInvalides(res, ["id : entier > 0"]);
  const cible = db.prepare("SELECT membreId FROM reservations WHERE id = ?").get(id);
  if (!cible) return introuvable(res, "Réservation");
  if (!peutAcceder(req, cible.membreId)) return interdit(res);
  db.prepare("DELETE FROM reservations WHERE id = ?").run(id);
  res.status(204).end();
});

module.exports = router;
