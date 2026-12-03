const crypto = require("crypto");

const SECRET = process.env.JWT_SECRET || "dev-secret-a-changer";
const DUREE_HEURES = Number(process.env.JWT_DUREE_HEURES) || 8;

// ----- Mots de passe : scrypt + sel aléatoire (aucune dépendance externe) -----
function hasherMotDePasse(motDePasse) {
  const sel = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(motDePasse, sel, 64).toString("hex");
  return `${sel}:${hash}`;
}

function verifierMotDePasse(motDePasse, stocke) {
  if (!stocke || !stocke.includes(":")) return false;
  const [sel, hash] = stocke.split(":");
  const calcule = crypto.scryptSync(motDePasse, sel, 64);
  const attendu = Buffer.from(hash, "hex");
  return attendu.length === calcule.length && crypto.timingSafeEqual(calcule, attendu);
}

// ----- Jeton JWT (HS256) -----
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const signature = (donnees) =>
  crypto.createHmac("sha256", SECRET).update(donnees).digest("base64url");

function signerToken(membre) {
  const entete = b64({ alg: "HS256", typ: "JWT" });
  const exp = Math.floor(Date.now() / 1000) + DUREE_HEURES * 3600;
  const charge = b64({ sub: membre.id, role: membre.role, nom: membre.nom, exp });
  return `${entete}.${charge}.${signature(`${entete}.${charge}`)}`;
}

function lireToken(token) {
  const parties = String(token).split(".");
  if (parties.length !== 3) return null;
  const [entete, charge, sig] = parties;
  const attendue = Buffer.from(signature(`${entete}.${charge}`));
  const recue = Buffer.from(sig);
  if (attendue.length !== recue.length || !crypto.timingSafeEqual(attendue, recue)) return null;
  try {
    const donnees = JSON.parse(Buffer.from(charge, "base64url").toString("utf8"));
    return donnees.exp > Math.floor(Date.now() / 1000) ? donnees : null;
  } catch {
    return null;
  }
}

// ----- Middlewares Express -----
/** Exige un jeton valide (en-tête Authorization: Bearer ...). Renseigne req.utilisateur. */
function authentifier(req, res, next) {
  const [type, token] = (req.headers.authorization || "").split(" ");
  const donnees = type === "Bearer" && token ? lireToken(token) : null;
  if (!donnees) {
    return res.status(401).json({ message: "Authentification requise ou session expirée" });
  }
  req.utilisateur = { id: donnees.sub, role: donnees.role, nom: donnees.nom };
  next();
}

/** À placer après `authentifier` : réservé aux administrateurs. */
function exigerAdmin(req, res, next) {
  if (req.utilisateur?.role !== "admin") {
    return res.status(403).json({ message: "Accès réservé aux administrateurs" });
  }
  next();
}

const estAdmin = (req) => req.utilisateur?.role === "admin";

module.exports = {
  hasherMotDePasse, verifierMotDePasse, signerToken, lireToken,
  authentifier, exigerAdmin, estAdmin,
};
