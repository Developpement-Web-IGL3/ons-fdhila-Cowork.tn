export type RoleUtilisateur = 'membre' | 'admin';

export interface Membre {
  id: number;
  nom: string;
  email: string;
  telephone: string;
  abonnementId: number | null;       // au plus un abonnement
  dateDebutAbonnement: string | null;
  role?: RoleUtilisateur;
}

/** Réponse de POST /api/auth/login */
export interface LoginResponse {
  token: string;
  utilisateur: Membre;
}

/** Corps de POST /api/auth/register */
export interface InscriptionRequest {
  nom: string;
  email: string;
  motDePasse: string;
  telephone?: string;
}
