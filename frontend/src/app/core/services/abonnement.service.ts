import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../config/api.config';
import { Abonnement, AbonnementInput } from '../../shared/models';

@Injectable({ providedIn: 'root' })
export class AbonnementService {
  private http = inject(HttpClient);
  private url = `${inject(API_URL)}/abonnements`;

  getAll(): Observable<Abonnement[]> {
    return this.http.get<Abonnement[]>(this.url);
  }
  getById(id: number): Observable<Abonnement> {
    return this.http.get<Abonnement>(`${this.url}/${id}`);
  }
  create(a: AbonnementInput): Observable<Abonnement> {
    return this.http.post<Abonnement>(this.url, a);
  }
  update(id: number, a: AbonnementInput): Observable<Abonnement> {
    return this.http.put<Abonnement>(`${this.url}/${id}`, a);
  }
  supprimer(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }
}