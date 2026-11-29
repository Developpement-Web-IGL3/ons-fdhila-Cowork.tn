import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api.config';
import { Membre } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class MembreService {
  private http = inject(HttpClient);
  private url = `${inject(API_URL)}/membres`;

  getById(id: number): Observable<Membre> {
    return this.http.get<Membre>(`${this.url}/${id}`);
  }
  changerAbonnement(id: number, abonnementId: number | null): Observable<Membre> {
    return this.http.put<Membre>(`${this.url}/${id}/abonnement`, { abonnementId });
  }
}