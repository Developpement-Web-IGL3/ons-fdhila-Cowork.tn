const test = require("node:test");
const assert = require("node:assert/strict");
const { validerReservation, validerSalle, validerAbonnement, parseId } = require("../src/utils/validation");

const demain = () => new Date(Date.now() + 86400000).toLocaleDateString("en-CA");
const resa = (o = {}) => ({ salleId: 1, membreId: 1, date: demain(), heureDebut: "09:00", heureFin: "11:00", ...o });

test("une réservation correcte est valide", () => {
  assert.deepEqual(validerReservation(resa()), []);
});

test("date passée refusée", () => {
  assert.match(validerReservation(resa({ date: "2020-01-01" })).join(), /passé/);
});

test("fin avant début refusée", () => {
  assert.match(validerReservation(resa({ heureDebut: "11:00", heureFin: "09:00" })).join(), /postérieure/);
});

test("durée inférieure à 1 heure refusée, 1 heure exactement acceptée", () => {
  assert.match(validerReservation(resa({ heureFin: "09:30" })).join(), /minimum 1 heure/);
  assert.deepEqual(validerReservation(resa({ heureFin: "10:00" })), []);
});

test("formats invalides signalés", () => {
  const e = validerReservation({ salleId: "x", membreId: 0, date: "10/12/2026", heureDebut: "9h", heureFin: "25:00" }).join();
  assert.match(e, /salleId/);
  assert.match(e, /membreId/);
  assert.match(e, /date/);
  assert.match(e, /heureDebut/);
  assert.match(e, /heureFin/);
});

test("validerSalle : champs obligatoires, type, capacité, tarif", () => {
  assert.deepEqual(validerSalle({ nom: "A", type: "open-space", capacite: 3, tarifHoraire: 5 }), []);
  const e = validerSalle({ nom: " ", type: "inconnu", capacite: 0, tarifHoraire: -1, image: 4 }).join();
  assert.match(e, /nom/);
  assert.match(e, /type/);
  assert.match(e, /capacite/);
  assert.match(e, /tarifHoraire/);
  assert.match(e, /image/);
});

test("validerAbonnement : réduction entre 0 et 100, heures illimitées (null) acceptées", () => {
  assert.deepEqual(validerAbonnement({ nom: "X", prixMensuel: 10, heuresIncluses: null, reductionPourcent: 50 }), []);
  assert.match(validerAbonnement({ nom: "X", prixMensuel: 10, reductionPourcent: 120 }).join(), /reductionPourcent/);
});

test("parseId n'accepte que des entiers positifs", () => {
  assert.equal(parseId("12"), 12);
  assert.equal(parseId("0"), null);
  assert.equal(parseId("abc"), null);
  assert.equal(parseId("1.5"), null);
});
