import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api.config';
import { Reservation, ReservationInput, StatutReservation } from '../../shared/models';
import { versParams } from '../../shared/utils/http';

export interface FiltresReservation {
  membreId?: number;
  salleId?: number;
  statut?: StatutReservation;
  date?: string;
}

@Injectable({ providedIn: 'root' })
export class ReservationService {
  private http = inject(HttpClient);
  private url = `${inject(API_URL)}/reservations`;

  getAll(filtres: FiltresReservation = {}): Observable<Reservation[]> {
    return this.http.get<Reservation[]>(this.url, { params: versParams({ ...filtres }) });
  }
  getById(id: number): Observable<Reservation> {
    return this.http.get<Reservation>(`${this.url}/${id}`);
  }
  create(input: ReservationInput): Observable<Reservation> {
    return this.http.post<Reservation>(this.url, input);
  }
  update(id: number, input: ReservationInput): Observable<Reservation> {
    return this.http.put<Reservation>(`${this.url}/${id}`, input);
  }
  annuler(id: number): Observable<Reservation> {
    return this.http.patch<Reservation>(`${this.url}/${id}/annuler`, {});
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}