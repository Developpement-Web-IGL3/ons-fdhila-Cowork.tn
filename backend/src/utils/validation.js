const { enMinutes } = require("./tarif");

const TYPES_SALLE = ["open-space", "bureau-prive", "salle-reunion"];
const RE_DATE = /^\d{4}-\d{2}-\d{2}$/;
const RE_HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

const estTexte = (v) => typeof v === "string" && v.trim().length > 0;
const estNombre = (v) => typeof v === "number" && Number.isFinite(v);

function parseId(valeur) {
  const n = Number(valeur);
  return Number.isInteger(n) && n > 0 ? n : null;
}

function aujourdhui() {
  return new Date().toISOString().slice(0, 10);
}

function validerSalle(b = {}) {
  const e = [];
  if (!estTexte(b.nom)) e.push("nom : obligatoire");
  if (!TYPES_SALLE.includes(b.type))
    e.push(`type : doit être ${TYPES_SALLE.join(", ")}`);
  if (!Number.isInteger(b.capacite) || b.capacite < 1)
    e.push("capacite : entier >= 1");
  if (!estNombre(b.tarifHoraire) || b.tarifHoraire <= 0)
    e.push("tarifHoraire : nombre > 0");
  if (
    b.equipements !== undefined &&
    !(Array.isArray(b.equipements) && b.equipements.every(estTexte))
  ) {
    e.push("equipements : tableau de textes");
  }
  if (b.actif !== undefined && typeof b.actif !== "boolean")
    e.push("actif : booléen");
  if (b.image !== undefined && b.image !== null && typeof b.image !== "string")
    e.push("image : texte (chemin de l'image) ou null");
  for (const champ of ["espace", "region", "ville", "quartier", "adresse", "description", "tarifIndicatif", "source"]) {
    if (b[champ] !== undefined && b[champ] !== null && typeof b[champ] !== "string")
      e.push(`${champ} : texte ou null`);
  }
  if (typeof b.description === "string" && b.description.length > 400)
    e.push("description : 400 caractères maximum");
  if (b.latitude !== undefined && b.latitude !== null && !(estNombre(b.latitude) && Math.abs(b.latitude) <= 90))
    e.push("latitude : nombre entre -90 et 90, ou null");
  if (b.longitude !== undefined && b.longitude !== null && !(estNombre(b.longitude) && Math.abs(b.longitude) <= 180))
    e.push("longitude : nombre entre -180 et 180, ou null");
  if (b.tarifSource !== undefined && !["reel", "estime"].includes(b.tarifSource))
    e.push("tarifSource : doit être reel ou estime");
  return e;
}

function validerAbonnement(b = {}) {
  const e = [];
  if (!estTexte(b.nom)) e.push("nom : obligatoire");
  if (!estNombre(b.prixMensuel) || b.prixMensuel < 0)
    e.push("prixMensuel : nombre >= 0");
  if (
    b.heuresIncluses !== null &&
    b.heuresIncluses !== undefined &&
    (!Number.isInteger(b.heuresIncluses) || b.heuresIncluses < 0)
  ) {
    e.push("heuresIncluses : entier >= 0 ou null (illimitées)");
  }
  if (
    !estNombre(b.reductionPourcent) ||
    b.reductionPourcent < 0 ||
    b.reductionPourcent > 100
  ) {
    e.push("reductionPourcent : nombre entre 0 et 100");
  }
  return e;
}

function validerReservation(b = {}) {
  const e = [];
  if (parseId(b.salleId) === null) e.push("salleId : entier > 0");
  if (parseId(b.membreId) === null) e.push("membreId : entier > 0");

  const dateOk = typeof b.date === "string" && RE_DATE.test(b.date);
  const debutOk =
    typeof b.heureDebut === "string" && RE_HEURE.test(b.heureDebut);
  const finOk = typeof b.heureFin === "string" && RE_HEURE.test(b.heureFin);

  if (!dateOk) e.push("date : format AAAA-MM-JJ");
  else if (b.date < aujourdhui())
    e.push("date : ne peut pas être dans le passé");
  if (!debutOk) e.push("heureDebut : format HH:mm");
  if (!finOk) e.push("heureFin : format HH:mm");

  if (debutOk && finOk) {
    const duree = enMinutes(b.heureFin) - enMinutes(b.heureDebut);
    if (duree <= 0)
      e.push("heureFin : doit être postérieure à l'heure de début");
    else if (duree < 60) e.push("durée : minimum 1 heure");
  }
  return e;
}

module.exports = {
  TYPES_SALLE,
  RE_DATE,
  parseId,
  validerSalle,
  validerAbonnement,
  validerReservation,
};
