import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, tap } from 'rxjs';
import { InscriptionRequest, LoginResponse, Membre } from '../../shared/models';
import { API_URL } from '../config/api.config';

interface Session {
  token: string;
  utilisateur: Membre;
}

const CLE_SESSION = 'coworktn.session';

/** Date d'expiration (en secondes) lue dans le jeton JWT ; 0 si illisible. */
function expiration(token: string): number {
  try {
    const charge = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(charge)).exp ?? 0;
  } catch {
    return 0;
  }
}

/** Session de l'utilisateur : état en Signals, conservé dans le navigateur (localStorage). */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = inject(API_URL);

  private readonly session = signal<Session | null>(this.restaurer());

  readonly utilisateur = computed(() => this.session()?.utilisateur ?? null);
  readonly token = computed(() => this.session()?.token ?? null);
  readonly estConnecte = computed(() => this.session() !== null);
  readonly estAdmin = computed(() => this.utilisateur()?.role === 'admin');
  readonly membreId = computed(() => this.utilisateur()?.id ?? null);

  login(email: string, motDePasse: string): Observable<Membre> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/login`, { email, motDePasse }).pipe(
      tap(r => this.enregistrer({ token: r.token, utilisateur: r.utilisateur })),
      map(r => r.utilisateur)
    );
  }

  /** Crée un compte membre puis connecte directement l'utilisateur. */
  register(demande: InscriptionRequest): Observable<Membre> {
    return this.http.post<LoginResponse>(`${this.apiUrl}/auth/register`, demande).pipe(
      tap(r => this.enregistrer({ token: r.token, utilisateur: r.utilisateur })),
      map(r => r.utilisateur)
    );
  }

  logout(): void {
    this.session.set(null);
    try { localStorage.removeItem(CLE_SESSION); } catch { /* stockage indisponible */ }
  }

  private enregistrer(session: Session): void {
    this.session.set(session);
    try { localStorage.setItem(CLE_SESSION, JSON.stringify(session)); } catch { /* stockage indisponible */ }
  }

  /** Relit la session au démarrage ; ignore un jeton expiré ou illisible. */
  private restaurer(): Session | null {
    try {
      const brut = localStorage.getItem(CLE_SESSION);
      if (!brut) return null;
      const session = JSON.parse(brut) as Session;
      if (!session.token || expiration(session.token) <= Date.now() / 1000) {
        localStorage.removeItem(CLE_SESSION);
        return null;
      }
      return session;
    } catch {
      return null;
    }
  }
}
