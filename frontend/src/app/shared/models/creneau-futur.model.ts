/** Créneau occupé à venir (GET /api/salles/{id}/creneaux) : aucune donnée personnelle. */
export interface CreneauFutur {
  date: string;        // 'YYYY-MM-DD'
  heureDebut: string;  // 'HH:mm'
  heureFin: string;    // 'HH:mm'
}
