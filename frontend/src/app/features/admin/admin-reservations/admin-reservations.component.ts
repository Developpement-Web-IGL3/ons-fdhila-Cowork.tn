import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { API_URL } from '../../../core/config/api.config';
import { MembreService } from '../../../core/services/membre.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { SalleService } from '../../../core/services/salle.service';
import { Membre, Reservation, Salle, STATUT_LABELS, StatutReservation } from '../../../shared/models';
import { DureePipe } from '../../../shared/pipes/duree.pipe';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';
import { messageErreur } from '../../../shared/utils/erreurs';
import { arrondir2 } from '../../../shared/utils/tarif';
import { dureeMinutes } from '../../../shared/utils/time';

@Component({
  selector: 'app-admin-reservations',
  imports: [DatePipe, DureePipe, TndPipe],
  template: `
    <h2>Toutes les réservations</h2>

    @if (message()) { <div class="alert alert-success">{{ message() }}</div> }
    @if (erreur()) { <div class="alert alert-danger">{{ erreur() }}</div> }

    @if (chargement()) {
      <p class="empty">Chargement…</p>
    } @else {
      <div class="filters">
        <div>
          <label for="statut">Statut</label>
          <select id="statut" (change)="filtreStatut.set($any($event.target).value)">
            <option value="tous">Tous</option>
            <option value="confirmee">Confirmée</option>
            <option value="en-attente">En attente</option>
            <option value="annulee">Annulée</option>
          </select>
        </div>
        <div>
          <label for="salle">Salle</label>
          <select id="salle" (change)="filtreSalle.set(+$any($event.target).value)">
            <option value="0">Toutes les salles</option>
            @for (s of salles(); track s.id) { <option [value]="s.id">{{ s.nom }}</option> }
          </select>
        </div>
        <div>
          <label for="date">Date</label>
          <input id="date" type="date" (input)="filtreDate.set($any($event.target).value)" />
        </div>
      </div>

      @if (reservationsFiltrees().length === 0) {
        <p class="empty">Aucune réservation ne correspond à ces filtres.</p>
      } @else {
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Membre</th><th>Salle</th><th>Date</th><th>Horaire</th><th>Durée</th><th>Prix</th><th>Statut</th><th></th></tr>
            </thead>
            <tbody>
              @for (r of reservationsFiltrees(); track r.id) {
                <tr>
                  <td data-label="Membre">{{ nomMembre(r.membreId) }}</td>
                  <td data-label="Salle">{{ nomSalle(r.salleId) }}</td>
                  <td data-label="Date">{{ r.date | date: 'dd/MM/yyyy' }}</td>
                  <td data-label="Horaire">{{ r.heureDebut }} – {{ r.heureFin }}</td>
                  <td data-label="Durée">{{ minutes(r) | duree }}</td>
                  <td data-label="Prix">{{ r.prixTotal | tnd }}</td>
                  <td data-label="Statut"><span [class]="'badge ' + r.statut">{{ statutLabels[r.statut] }}</span></td>
                  <td data-label="Actions" class="cell-actions">
                    @if (r.statut !== 'annulee') {
                      <button class="btn btn-outline" type="button" (click)="annuler(r)">Annuler</button>
                    }
                    <button class="btn btn-danger" type="button" (click)="supprimer(r)">Supprimer</button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
        <p class="total">
          {{ reservationsFiltrees().length }} réservation(s) · Chiffre d'affaires (hors annulées) :
          <span class="price">{{ chiffreAffaires() | tnd }}</span>
        </p>
      }
    }
  `,
})
export class AdminReservationsComponent implements OnInit {
  private reservationService = inject(ReservationService);
  private salleService = inject(SalleService);
  private membreService = inject(MembreService);
  private apiUrl = inject(API_URL);

  readonly statutLabels = STATUT_LABELS;

  reservations = signal<Reservation[]>([]);
  salles = signal<Salle[]>([]);
  membres = signal<Membre[]>([]);
  chargement = signal(true);
  erreur = signal<string | null>(null);
  message = signal<string | null>(null);

  filtreStatut = signal<'tous' | StatutReservation>('tous');
  filtreSalle = signal(0);
  filtreDate = signal('');

  reservationsFiltrees = computed(() =>
    this.reservations().filter(r =>
      (this.filtreStatut() === 'tous' || r.statut === this.filtreStatut()) &&
      (this.filtreSalle() === 0 || r.salleId === this.filtreSalle()) &&
      (!this.filtreDate() || r.date === this.filtreDate())
    )
  );

  chiffreAffaires = computed(() =>
    arrondir2(this.reservationsFiltrees().filter(r => r.statut !== 'annulee').reduce((t, r) => t + r.prixTotal, 0))
  );

  private nomsSalles = computed(() => new Map(this.salles().map(s => [s.id, s.nom])));
  private nomsMembres = computed(() => new Map(this.membres().map(m => [m.id, m.nom])));

  ngOnInit(): void {
    forkJoin({
      reservations: this.reservationService.getAll(),
      salles: this.salleService.getAll(),
      membres: this.membreService.getAll(),
    }).subscribe({
      next: ({ reservations, salles, membres }) => {
        // Les plus récentes d'abord
        this.reservations.set([...reservations].sort((a, b) => (b.date + b.heureDebut).localeCompare(a.date + a.heureDebut)));
        this.salles.set(salles);
        this.membres.set(membres);
        this.chargement.set(false);
      },
      error: e => {
        this.erreur.set(messageErreur(e, this.apiUrl));
        this.chargement.set(false);
      },
    });
  }

  nomSalle(id: number): string { return this.nomsSalles().get(id) ?? `Salle n°${id}`; }
  nomMembre(id: number): string { return this.nomsMembres().get(id) ?? `Membre n°${id}`; }
  minutes(r: Reservation): number { return dureeMinutes(r.heureDebut, r.heureFin); }

  annuler(r: Reservation): void {
    if (!confirm(`Annuler la réservation de ${this.nomMembre(r.membreId)} (${this.nomSalle(r.salleId)}, ${r.date}) ?`)) return;
    this.erreur.set(null);
    this.message.set(null);
    this.reservationService.annuler(r.id).subscribe({
      next: maj => {
        this.reservations.update(liste => liste.map(x => (x.id === maj.id ? maj : x)));
        this.message.set('La réservation a été annulée.');
      },
      error: e => this.erreur.set(messageErreur(e, this.apiUrl)),
    });
  }

  supprimer(r: Reservation): void {
    if (!confirm('Supprimer définitivement cette réservation ?')) return;
    this.erreur.set(null);
    this.message.set(null);
    this.reservationService.supprimer(r.id).subscribe({
      next: () => {
        this.reservations.update(liste => liste.filter(x => x.id !== r.id));
        this.message.set('La réservation a été supprimée.');
      },
      error: e => this.erreur.set(messageErreur(e, this.apiUrl)),
    });
  }
}
