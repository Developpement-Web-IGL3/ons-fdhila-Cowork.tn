import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, map, of, switchMap, tap } from 'rxjs';
import { Abonnement, Membre } from '../../shared/models';
import { AbonnementService } from './abonnement.service';
import { MembreService } from './membre.service';

@Injectable({ providedIn: 'root' })
export class MembreCourantService {
  private membreService = inject(MembreService);
  private abonnementService = inject(AbonnementService);

  /** À remplacer par l'identifiant du membre authentifié à l'étape 11. */
  readonly membreId = signal(1);

  readonly membre = signal<Membre | null>(null);
  readonly abonnement = signal<Abonnement | null>(null);
  readonly reductionPourcent = computed(() => this.abonnement()?.reductionPourcent ?? 0);

  /** Charge le membre puis son abonnement (s'il en a un). */
  charger(): Observable<Membre> {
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