export type TypeSalle = 'open-space' | 'bureau-prive' | 'salle-reunion';

export const TYPE_LABELS: Record<TypeSalle, string> = {
  'open-space': 'Open space',
  'bureau-prive': 'Bureau privé',
  'salle-reunion': 'Salle de réunion',
};

/** Zones géographiques proposées dans les filtres (les salles viennent d'espaces de coworking réels). */
export const REGIONS = ['Grand Tunis', 'Sousse', 'Sfax', 'Monastir'] as const;

/** reel = tarif publié par l'espace (heure, ou jour ÷ 8 h) ; estime = tarif par défaut du projet. */
export type TarifSource = 'reel' | 'estime';

export interface Salle {
  id: number;
  nom: string;
  type: TypeSalle;
  capacite: number;
  tarifHoraire: number;   // en TND
  equipements: string[];
  actif: boolean;
  image?: string;         // chemin de la photo (public/images/salles)
  espace?: string;        // nom de l'espace de coworking réel
  region?: string;        // Grand Tunis | Sousse | Sfax | Monastir
  ville?: string;
  quartier?: string;
  adresse?: string;
  description?: string;   // courte description du lieu
  latitude?: number;
  longitude?: number;
  tarifSource?: TarifSource;
  tarifIndicatif?: string; // prix publics à titre d'information (mensuel, journalier...)
  source?: string;        // page publique d'où viennent les informations
}
/** Corps envoyé à POST/PUT /api/salles (sans id). */
export type SalleInput = Omit<Salle, 'id'>;
