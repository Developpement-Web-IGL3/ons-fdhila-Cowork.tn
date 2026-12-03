const test = require("node:test");
const assert = require("node:assert/strict");
const { hasherMotDePasse, verifierMotDePasse, signerToken, lireToken } = require("../src/utils/auth");

test("le mot de passe haché ne contient pas le mot de passe, et deux hachages diffèrent (sel aléatoire)", () => {
  const h1 = hasherMotDePasse("Secret123!");
  const h2 = hasherMotDePasse("Secret123!");
  assert.ok(!h1.includes("Secret123!"));
  assert.notEqual(h1, h2);
});

test("verifierMotDePasse accepte le bon mot de passe et refuse les autres", () => {
  const h = hasherMotDePasse("Secret123!");
  assert.equal(verifierMotDePasse("Secret123!", h), true);
  assert.equal(verifierMotDePasse("secret123!", h), false);
  assert.equal(verifierMotDePasse("x", null), false);
  assert.equal(verifierMotDePasse("x", "pas-un-hash"), false);
});

test("un jeton signé est relu avec l'identifiant et le rôle", () => {
  const donnees = lireToken(signerToken({ id: 7, role: "admin", nom: "Admin" }));
  assert.equal(donnees.sub, 7);
  assert.equal(donnees.role, "admin");
});

test("un jeton falsifié ou mal formé est refusé", () => {
  const jeton = signerToken({ id: 1, role: "membre", nom: "A" });
  const [e, , s] = jeton.split(".");
  const charge = Buffer.from(JSON.stringify({ sub: 1, role: "admin", nom: "A", exp: 9999999999 })).toString("base64url");
  assert.equal(lireToken(`${e}.${charge}.${s}`), null);   // rôle modifié : signature invalide
  assert.equal(lireToken(jeton + "x"), null);
  assert.equal(lireToken("n'importe quoi"), null);
});

test("un jeton expiré est refusé", () => {
  const crypto = require("node:crypto");
  const secret = process.env.JWT_SECRET || "dev-secret-a-changer";
  const entete = Buffer.from(JSON.stringify({ alg: "HS256", typ: "JWT" })).toString("base64url");
  const charge = Buffer.from(JSON.stringify({ sub: 1, role: "membre", nom: "A", exp: 1 })).toString("base64url");
  const sig = crypto.createHmac("sha256", secret).update(`${entete}.${charge}`).digest("base64url");
  assert.equal(lireToken(`${entete}.${charge}.${sig}`), null);
});
