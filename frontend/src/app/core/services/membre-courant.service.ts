import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { EMPTY, Observable, map, of, switchMap, tap } from 'rxjs';
import { Abonnement, Membre } from '../../shared/models';
import { AbonnementService } from './abonnement.service';
import { AuthService } from './auth.service';
import { MembreService } from './membre.service';

/** Membre connecté avec sa formule d'abonnement : sert au calcul du prix (réduction). */
@Injectable({ providedIn: 'root' })
export class MembreCourantService {
  private auth = inject(AuthService);
  private membreService = inject(MembreService);
  private abonnementService = inject(AbonnementService);

  /** Identifiant du membre connecté (0 si personne n'est connecté). */
  readonly membreId = computed(() => this.auth.membreId() ?? 0);

  readonly membre = signal<Membre | null>(null);
  readonly abonnement = signal<Abonnement | null>(null);
  readonly reductionPourcent = computed(() => this.abonnement()?.reductionPourcent ?? 0);

  constructor() {
    // À la déconnexion, on oublie le membre et sa réduction
    effect(() => {
      if (!this.auth.estConnecte()) {
        this.membre.set(null);
        this.abonnement.set(null);
      }
    });
  }

  /** Charge le membre puis son abonnement (s'il en a un). */
  charger(): Observable<Membre> {
    if (!this.auth.estConnecte()) return EMPTY;
    return this.membreService.getById(this.membreId()).pipe(
      tap(m => this.membre.set(m)),
      switchMap(m =>
        m.abonnementId
          ? this.abonnementService.getById(m.abonnementId).pipe(
              tap(a => this.abonnement.set(a)),
              map(() => m))
          : of(m).pipe(tap(() => this.abonnement.set(null)))
      )
    );
  }
}
