export function arrondir2(n: number): number {
  return Math.round(n * 100) / 100;
}

export interface DetailPrix {
  prixBrut: number;
  reduction: number;   // montant économisé, en TND
  prixTotal: number;
}

/**
 * Règle du PDF (§5) :
 *   prixBrut  = durée (h) × tarifHoraire
 *   prixTotal = prixBrut × (1 - réduction)
 * Exemple : 150 min, 25 TND/h, −30 % → brut 62,50 ; réduction 18,75 ; total 43,75.
 */
export function detailPrix(
  dureeMinutes: number,
  tarifHoraire: number,
  reductionPourcent = 0
): DetailPrix {
  const brut = (dureeMinutes / 60) * tarifHoraire;
  const prixTotal = arrondir2(brut * (1 - reductionPourcent / 100));
  const prixBrut = arrondir2(brut);
  return { prixBrut, reduction: arrondir2(prixBrut - prixTotal), prixTotal };
}

export function calculerPrix(dureeMinutes: number, tarifHoraire: number, reductionPourcent = 0): number {
  return detailPrix(dureeMinutes, tarifHoraire, reductionPourcent).prixTotal;
}