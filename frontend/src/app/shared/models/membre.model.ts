export interface Membre {
  id: number;
  nom: string;
  email: string;
  telephone: string;
  abonnementId: number | null;       // au plus un abonnement
  dateDebutAbonnement: string | null;
}
