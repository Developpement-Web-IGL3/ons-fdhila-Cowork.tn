import { DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';

import { MembreCourantService } from '../../../core/services/membre-courant.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { SalleService } from '../../../core/services/salle.service';
import { ApiErreur, Reservation, Salle, STATUT_LABELS, StatutReservation } from '../../../shared/models';
import { DureePipe } from '../../../shared/pipes/duree.pipe';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';
import { arrondir2 } from '../../../shared/utils/tarif';
import { aujourdhui, dureeMinutes } from '../../../shared/utils/time';

@Component({
  selector: 'app-mes-reservations',
  imports: [RouterLink, DatePipe, DureePipe, TndPipe],
  templateUrl: './mes-reservations.component.html',
})
export class MesReservationsComponent implements OnInit {
  private reservationService = inject(ReservationService);
  private salleService = inject(SalleService);
  private membreCourant = inject(MembreCourantService);

  readonly statutLabels = STATUT_LABELS;

  // ---- État (Signals)
  readonly reservations = signal<Reservation[]>([]);
  readonly salles = signal<Salle[]>([]);
  readonly chargement = signal(true);
  readonly erreur = signal<string | null>(null);
  readonly filtreStatut = signal<'tous' | StatutReservation>('tous');

  // ---- État dérivé (computed)
  readonly nomsSalles = computed(() => new Map(this.salles().map(s => [s.id, s.nom])));

  readonly reservationsFiltrees = computed(() =>
    this.reservations().filter(r => this.filtreStatut() === 'tous' || r.statut === this.filtreStatut())
  );

  /** Total des réservations non annulées parmi celles affichées. */
  readonly totalDepense = computed(() =>
    arrondir2(
      this.reservationsFiltrees()
        .filter(r => r.statut !== 'annulee')
        .reduce((somme, r) => somme + r.prixTotal, 0)
    )
  );

  ngOnInit(): void {
    forkJoin({
      reservations: this.reservationService.getAll({ membreId: this.membreCourant.membreId() }),
      salles: this.salleService.getAll(),
    }).subscribe({
      next: ({ reservations, salles }) => {
        this.reservations.set(reservations);
        this.salles.set(salles);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set("Impossible de charger vos réservations. L'API est-elle démarrée ?");
        this.chargement.set(false);
      },
    });
  }

  nomSalle(id: number): string {
    return this.nomsSalles().get(id) ?? 'Salle inconnue';
  }

  minutes(r: Reservation): number {
    return dureeMinutes(r.heureDebut, r.heureFin);
  }

  /** Modifiable : ni annulée, ni dans le passé. */
  peutModifier(r: Reservation): boolean {
    return r.statut !== 'annulee' && r.date >= aujourdhui();
  }

  annuler(r: Reservation): void {
    if (!confirm(`Annuler la réservation de ${this.nomSalle(r.salleId)} le ${r.date} ?`)) return;

    this.reservationService.annuler(r.id).subscribe({
      // On met à jour la ligne localement : pas besoin de recharger toute la liste
      next: maj => this.reservations.update(liste => liste.map(x => (x.id === maj.id ? maj : x))),
      error: (e: HttpErrorResponse) =>
        this.erreur.set((e.error as ApiErreur | null)?.message ?? "L'annulation a échoué."),
    });
  }
}