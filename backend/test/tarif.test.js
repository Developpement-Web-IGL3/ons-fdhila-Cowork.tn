const test = require("node:test");
const assert = require("node:assert/strict");
const { calculerPrix, enMinutes } = require("../src/utils/tarif");

test("enMinutes convertit HH:mm en minutes", () => {
  assert.equal(enMinutes("09:30"), 570);
  assert.equal(enMinutes("00:00"), 0);
});

test("exemple du cahier des charges : Atlas 25 TND/h, 2h30, membre Pro (-30 %) → 43,75 TND", () => {
  assert.equal(calculerPrix("09:00", "11:30", 25, 30), 43.75);
});

test("sans abonnement : prix = durée × tarif horaire", () => {
  assert.equal(calculerPrix("09:00", "11:30", 25), 62.5);
  assert.equal(calculerPrix("14:00", "16:00", 8, 0), 16);
});

test("Premium (-50 %) et Basic (-10 %)", () => {
  assert.equal(calculerPrix("10:00", "12:00", 35, 50), 35);
  assert.equal(calculerPrix("10:00", "12:00", 35, 10), 63);
});

test("le résultat est arrondi à 2 décimales", () => {
  assert.equal(calculerPrix("09:00", "10:20", 10, 0), 13.33);
});
