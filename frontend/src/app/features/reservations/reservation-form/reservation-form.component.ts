import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, OnInit, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { Observable, catchError, distinctUntilChanged, filter, of, startWith, switchMap, tap } from 'rxjs';

import { MembreCourantService } from '../../../core/services/membre-courant.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { SalleService } from '../../../core/services/salle.service';
import {
  ApiErreur, CreneauOccupe, Reservation, ReservationInput, Salle, TYPE_LABELS,
} from '../../../shared/models';
import { DureePipe } from '../../../shared/pipes/duree.pipe';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';
import { aujourdhui, dureeMinutes } from '../../../shared/utils/time';
import { detailPrix } from '../../../shared/utils/tarif';
import {
  creneauLibre, dateNonPassee, dureeMinimale, finApresDebut,
} from '../../../shared/validators/creneau.validators';

@Component({
  selector: 'app-reservation-form',
  imports: [ReactiveFormsModule, RouterLink, DureePipe, TndPipe],
  templateUrl: './reservation-form.component.html',
})
export class ReservationFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private salleService = inject(SalleService);
  private reservationService = inject(ReservationService);
  private destroyRef = inject(DestroyRef);
  readonly membreCourant = inject(MembreCourantService);

  // ---- Mode : création (/salles/:id/reserver) ou modification (/mes-reservations/:reservationId/modifier)
  private readonly reservationId: number | null =
    Number(this.route.snapshot.paramMap.get('reservationId')) || null;
  readonly modeModification = this.reservationId !== null;

  // ---- État (Signals)
  readonly salle = signal<Salle | null>(null);
  readonly reservation = signal<Reservation | null>(null);
  readonly creneauxOccupes = signal<CreneauOccupe[]>([]);
  readonly chargement = signal(true);
  readonly envoiEnCours = signal(false);
  readonly erreurChargement = signal<string | null>(null);
  readonly erreursServeur = signal<string[]>([]);

  readonly typeLabels = TYPE_LABELS;
  readonly aujourdhui = aujourdhui();

  /** En modification, on ignore le créneau de la réservation qu'on est en train de modifier. */
  readonly creneauxAutres = computed(() =>
    this.creneauxOccupes().filter(c => c.reservationId !== this.reservationId)
  );

  // ---- Formulaire réactif + validateurs
  readonly form = this.fb.nonNullable.group(
    {
      date: ['', [Validators.required, dateNonPassee()]],
      heureDebut: ['', Validators.required],
      heureFin: ['', Validators.required],
    },
    {
      validators: [finApresDebut(), dureeMinimale(60), creneauLibre(() => this.creneauxAutres())],
    }
  );

  // ---- Valeurs du formulaire sous forme de Signal, base du calcul en direct
  private readonly valeurs = toSignal(this.form.valueChanges, {
    initialValue: this.form.getRawValue(),
  });

  readonly dureeMinutes = computed(() => {
    const v = this.valeurs();
    if (!v.heureDebut || !v.heureFin) return 0;
    return Math.max(0, dureeMinutes(v.heureDebut, v.heureFin));
  });

  readonly reductionPourcent = this.membreCourant.reductionPourcent;

  /** Prix brut, réduction et total, recalculés dès qu'une valeur change. */
  readonly prix = computed(() =>
    detailPrix(this.dureeMinutes(), this.salle()?.tarifHoraire ?? 0, this.reductionPourcent())
  );

  get f() {
    return this.form.controls;
  }

  ngOnInit(): void {
    // Réduction du membre (pour le prix en direct)
    this.membreCourant.charger().subscribe({
      error: () => this.erreursServeur.set(["Impossible de charger votre abonnement : la réduction n'est pas appliquée."]),
    });

    // Chargement de la salle (et de la réservation en mode modification)
    const source$: Observable<Salle> = this.modeModification
      ? this.reservationService.getById(this.reservationId!).pipe(
          tap(r => this.reservation.set(r)),
          switchMap(r => this.salleService.getById(r.salleId))
        )
      : this.salleService.getById(Number(this.route.snapshot.paramMap.get('id')));

    source$.subscribe({
      next: salle => {
        this.salle.set(salle);
        this.initialiserFormulaire();
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        console.error('Erreur de chargement', e);
        this.erreurChargement.set(
          e.status === 0
            ? "Impossible de joindre l'API (serveur arrêté ou blocage CORS)."
            : e.status === 404
              ? 'Salle ou réservation introuvable.'
              : `Erreur ${e.status} : ${(e.error as ApiErreur | null)?.message ?? e.statusText}`
        );
        this.chargement.set(false);
      },
    });
  }

  private initialiserFormulaire(): void {
    const r = this.reservation();
    if (r) {
      this.form.patchValue({ date: r.date, heureDebut: r.heureDebut, heureFin: r.heureFin });
    }

    // À chaque changement de date valide : recharger les créneaux occupés de la salle
    this.form.controls.date.valueChanges
      .pipe(
        startWith(this.form.controls.date.value),
        filter(date => !!date),
        distinctUntilChanged(),
        switchMap(date =>
          this.salleService.getDisponibilites(this.salle()!.id, date).pipe(catchError(() => of(null)))
        ),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(dispo => this.appliquerCreneaux(dispo?.creneauxOccupes ?? []));
  }

  private appliquerCreneaux(creneaux: CreneauOccupe[]): void {
    this.creneauxOccupes.set(creneaux);
    // Le validateur creneauLibre lit la nouvelle liste : on relance la validation du groupe
    this.form.updateValueAndValidity({ emitEvent: false });
  }

  private rafraichirCreneaux(): void {
    const date = this.form.controls.date.value;
    const salle = this.salle();
    if (!date || !salle) return;
    this.salleService.getDisponibilites(salle.id, date).subscribe(d => this.appliquerCreneaux(d.creneauxOccupes));
  }

  // ---- Affichage des erreurs
  champInvalide(c: AbstractControl): boolean {
    return c.invalid && (c.touched || c.dirty);
  }

  erreurGroupe(nom: 'finAvantDebut' | 'dureeMinimale' | 'creneauOccupe'): boolean {
    const touche = this.f.heureDebut.dirty || this.f.heureFin.dirty || this.f.heureDebut.touched || this.f.heureFin.touched;
    return touche && !!this.form.errors?.[nom];
  }

  get creneauEnConflit(): { debut: string; fin: string } | null {
    return this.form.errors?.['creneauOccupe'] ?? null;
  }

  // ---- Envoi
  soumettre(): void {
    if (this.form.invalid || !this.salle()) {
      this.form.markAllAsTouched();
      return;
    }

    const input: ReservationInput = {
      salleId: this.salle()!.id,
      membreId: this.reservation()?.membreId ?? this.membreCourant.membreId(),
      ...this.form.getRawValue(),
    };

    this.envoiEnCours.set(true);
    this.erreursServeur.set([]);

    const requete$ = this.modeModification
      ? this.reservationService.update(this.reservationId!, input)
      : this.reservationService.create(input);

    requete$.subscribe({
      next: () => this.router.navigate(['/mes-reservations']),
      error: (e: HttpErrorResponse) => {
        this.envoiEnCours.set(false);
        const api = e.error as ApiErreur | null;
        this.erreursServeur.set(
          api?.erreurs?.length ? api.erreurs : [api?.message ?? "Erreur inattendue, veuillez réessayer."]
        );
        // 409 : quelqu'un a pris le créneau entre-temps → on met la liste à jour
        if (e.status === 409) this.rafraichirCreneaux();
      },
    });
  }
}
