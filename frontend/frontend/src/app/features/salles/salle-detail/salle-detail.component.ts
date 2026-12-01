import { Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { API_URL } from '../../../core/config/api.config';
import { ReservationService } from '../../../core/services/reservation.service';
import { SalleService } from '../../../core/services/salle.service';
import { Reservation, Salle, TYPE_LABELS } from '../../../shared/models';
import { DureePipe } from '../../../shared/pipes/duree.pipe';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';
import { messageErreur } from '../../../shared/utils/erreurs';
import { aujourdhui, dureeMinutes } from '../../../shared/utils/time';

@Component({
  selector: 'app-salle-detail',
  imports: [RouterLink, DureePipe, TndPipe],
  template: `
    @if (chargement()) {
      <p class="empty">Chargement…</p>
    } @else if (erreur()) {
      <div class="alert alert-danger">{{ erreur() }}</div>
      <a class="back" routerLink="/salles">← Retour aux salles</a>
    } @else if (salle(); as s) {
      <a class="back" routerLink="/salles">← Retour aux salles</a>
      <div class="detail">
        <div class="detail-media">
          <img [src]="s.image ?? '/images/salles/defaut.svg'" [alt]="'Salle ' + s.nom"
               (error)="$any($event.target).src = '/images/salles/defaut.svg'" />
          <div class="overlay">
            <span class="badge type-tag" [class]="'badge type-tag type-' + s.type">{{ typeLabels[s.type] }}</span>
            <h1>{{ s.nom }}</h1>
          </div>
        </div>

        <aside class="card detail-panel">
          <p class="price">{{ s.tarifHoraire | tnd }} / h</p>
          <div class="info-line"><span class="info-ic">👥</span> Capacité : {{ s.capacite }} personnes</div>
          <div class="info-line"><span class="info-ic">🏷️</span> {{ typeLabels[s.type] }}</div>
          <div>@for (eq of s.equipements; track eq) { <span class="badge equip">{{ eq }}</span> }</div>
          <div class="actions">
            <a class="btn btn-primary btn-lg" style="flex:1;text-align:center" [routerLink]="['/salles', s.id, 'reserver']">Réserver cette salle</a>
          </div>
        </aside>

        <section class="detail-slots">
          <h2>Créneaux déjà occupés (à venir)</h2>
          @if (creneaux().length === 0) {
            <p class="empty">Aucun créneau occupé : la salle est libre.</p>
          } @else {
            <div class="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Début</th><th>Fin</th><th>Durée</th></tr></thead>
                <tbody>
                  @for (c of creneaux(); track c.id) {
                    <tr>
                      <td data-label="Date">{{ c.date }}</td><td data-label="Début">{{ c.heureDebut }}</td>
                      <td data-label="Fin">{{ c.heureFin }}</td><td data-label="Durée">{{ minutes(c) | duree }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      </div>
    }
  `,
})
export class SalleDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private salleService = inject(SalleService);
  private reservationService = inject(ReservationService);
  private apiUrl = inject(API_URL);

  typeLabels = TYPE_LABELS;

  salle = signal<Salle | null>(null);
  creneaux = signal<Reservation[]>([]);
  chargement = signal(true);
  erreur = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({
      salle: this.salleService.getById(id),
      reservations: this.reservationService.getAll({ salleId: id }),
    }).subscribe({
      next: ({ salle, reservations }) => {
        this.salle.set(salle);
        // Créneaux à venir, non annulés, dans l'ordre chronologique
        this.creneaux.set(
          reservations
            .filter(r => r.statut !== 'annulee' && r.date >= aujourdhui())
            .sort((a, b) => (a.date + a.heureDebut).localeCompare(b.date + b.heureDebut))
        );
        this.chargement.set(false);
      },
      error: e => {
        this.erreur.set(messageErreur(e, this.apiUrl));
        this.chargement.set(false);
      },
    });
  }

  minutes(r: Reservation): number {
    return dureeMinutes(r.heureDebut, r.heureFin);
  }
}
