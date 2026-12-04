export interface CreneauOccupe {
  reservationId: number;
  heureDebut: string;   // 'HH:mm'
  heureFin: string;     // 'HH:mm'
}

export interface Disponibilites {
  salleId: number;
  date: string;         // 'YYYY-MM-DD'
  creneauxOccupes: CreneauOccupe[];
}