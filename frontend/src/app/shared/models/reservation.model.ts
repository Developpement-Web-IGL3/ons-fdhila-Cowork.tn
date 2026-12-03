export type StatutReservation = 'en-attente' | 'confirmee' | 'annulee';

export interface Reservation {
  id: number;
  salleId: number;
  membreId: number;
  date: string;          // 'YYYY-MM-DD'
  heureDebut: string;    // 'HH:mm'
  heureFin: string;      // 'HH:mm'
  prixTotal: number;
  statut: StatutReservation;
}
/** Corps envoyé à POST/PUT /api/reservations : le prix est calculé par le serveur. */
export type ReservationInput = Pick<
  Reservation,
  'salleId' | 'membreId' | 'date' | 'heureDebut' | 'heureFin'
>;
export const STATUT_LABELS: Record<StatutReservation, string> = {
  'en-attente': 'En attente',
  'confirmee': 'Confirmée',
  'annulee': 'Annulée',
};