// Champs facultatifs d'une salle : omis du JSON quand ils sont vides (le frontend a des valeurs par défaut)
const CHAMPS_FACULTATIFS = [
  "image", "espace", "region", "ville", "quartier", "adresse", "description",
  "latitude", "longitude", "tarifIndicatif", "source",
];

const toSalle = (r) => {
  const salle = { ...r, equipements: JSON.parse(r.equipements), actif: !!r.actif };
  for (const c of CHAMPS_FACULTATIFS) salle[c] = r[c] ?? undefined;
  salle.tarifSource = r.tarifSource || "estime";
  return salle;
};

/** Valeurs d'une salle prêtes pour SQLite (paramètres nommés), à partir du corps validé d'une requête. */
const valeursSalle = (b) => ({
  nom: b.nom.trim(),
  type: b.type,
  capacite: b.capacite,
  tarifHoraire: b.tarifHoraire,
  equipements: JSON.stringify(b.equipements ?? []),
  actif: (b.actif ?? true) ? 1 : 0,
  image: b.image ?? null,
  espace: b.espace ?? null,
  region: b.region ?? null,
  ville: b.ville ?? null,
  quartier: b.quartier ?? null,
  adresse: b.adresse ?? null,
  description: b.description ?? null,
  latitude: b.latitude ?? null,
  longitude: b.longitude ?? null,
  tarifSource: b.tarifSource ?? "estime",
  tarifIndicatif: b.tarifIndicatif ?? null,
  source: b.source ?? null,
});

module.exports = { toSalle, valeursSalle };
