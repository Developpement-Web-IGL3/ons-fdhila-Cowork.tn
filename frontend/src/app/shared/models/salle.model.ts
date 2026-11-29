export type TypeSalle = 'open-space' | 'bureau-prive' | 'salle-reunion';

export const TYPE_LABELS: Record<TypeSalle, string> = {
  'open-space': 'Open space',
  'bureau-prive': 'Bureau privé',
  'salle-reunion': 'Salle de réunion',
};

export interface Salle {
  id: number;
  nom: string;
  type: TypeSalle;
  capacite: number;
  tarifHoraire: number;   // en TND
  equipements: string[];
  actif: boolean;
  image?: string;         // chemin de la photo (public/images/salles)
}
/** Corps envoyé à POST/PUT /api/salles (sans id). */
export type SalleInput = Omit<Salle, 'id'>;