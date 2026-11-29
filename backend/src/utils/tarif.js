function enMinutes(hhmm) {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

/**
 *   durée     = heureFin - heureDebut (en heures)
 *   prixBrut  = durée × tarifHoraire
 *   sans abonnement : prixTotal = prixBrut
 *   avec abonnement : prixTotal = prixBrut × (1 - réduction)
 */
function calculerPrix(
  heureDebut,
  heureFin,
  tarifHoraire,
  reductionPourcent = 0,
) {
  const dureeHeures = (enMinutes(heureFin) - enMinutes(heureDebut)) / 60;
  const prixBrut = dureeHeures * tarifHoraire;
  const total = prixBrut * (1 - reductionPourcent / 100);
  return Math.round(total * 100) / 100;
}

module.exports = { enMinutes, calculerPrix };
