export interface Abonnement {
  id: number;
  nom: string;
  prixMensuel: number;
  heuresIncluses: number | null;   // null = illimitées (Premium)
  reductionPourcent: number;
}
/** Corps envoyé à POST/PUT /api/abonnements (sans id). */
export type AbonnementInput = Omit<Abonnement, 'id'>;