import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api.config';
import { CreneauFutur, Disponibilites, Salle, SalleInput, TypeSalle } from '../../shared/models';
import { versParams } from '../../shared/utils/http';

@Injectable({ providedIn: 'root' })
export class SalleService {
  private http = inject(HttpClient);
  private url = `${inject(API_URL)}/salles`;

  getAll(filtres: { type?: TypeSalle; capaciteMin?: number } = {}): Observable<Salle[]> {
    return this.http.get<Salle[]>(this.url, { params: versParams(filtres) });
  }
  getById(id: number): Observable<Salle> {
    return this.http.get<Salle>(`${this.url}/${id}`);
  }
  /** Créneaux occupés à venir (public, sans donnée personnelle). */
  getCreneaux(id: number): Observable<CreneauFutur[]> {
    return this.http.get<CreneauFutur[]>(`${this.url}/${id}/creneaux`);
  }
  getDisponibilites(id: number, date: string): Observable<Disponibilites> {
    return this.http.get<Disponibilites>(`${this.url}/${id}/disponibilites`, { params: versParams({ date }) });
  }
  create(salle: SalleInput): Observable<Salle> {
    return this.http.post<Salle>(this.url, salle);
  }
  update(id: number, salle: SalleInput): Observable<Salle> {
    return this.http.put<Salle>(`${this.url}/${id}`, salle);
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}