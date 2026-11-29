import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { RESERVATIONS_MOCK, SALLES_MOCK } from '../../../shared/mock/mock-data';
import { TYPE_LABELS } from '../../../shared/models/salle.model';
import { Reservation } from '../../../shared/models/reservation.model';
import { DureePipe } from '../../../shared/pipes/duree.pipe';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';
import { dureeMinutes } from '../../../shared/utils/time';

@Component({
  selector: 'app-salle-detail',
  imports: [RouterLink, DureePipe, TndPipe],
  template: `
    @if (salle) {
      <a class="back" routerLink="/salles">← Retour aux salles</a>
      <div class="detail">
        <div class="detail-media">
          <img [src]="salle.image ?? '/images/salles/defaut.svg'" [alt]="'Salle ' + salle.nom"
               (error)="$any($event.target).src = '/images/salles/defaut.svg'" />
          <div class="overlay">
            <span class="badge type-tag" [class]="'badge type-tag type-' + salle.type">{{ typeLabels[salle.type] }}</span>
            <h1>{{ salle.nom }}</h1>
          </div>
        </div>

        <aside class="card detail-panel">
          <p class="price">{{ salle.tarifHoraire | tnd }} / h</p>
          <div class="info-line"><span class="info-ic">👥</span> Capacité : {{ salle.capacite }} personnes</div>
          <div class="info-line"><span class="info-ic">🏷️</span> {{ typeLabels[salle.type] }}</div>
          <div>@for (eq of salle.equipements; track eq) { <span class="badge equip">{{ eq }}</span> }</div>
          <div class="actions">
            <a class="btn btn-primary btn-lg" style="flex:1;text-align:center" [routerLink]="['/salles', salle.id, 'reserver']">Réserver cette salle</a>
          </div>
        </aside>

        <section class="detail-slots">
          <h2>Créneaux déjà occupés</h2>
          @if (creneaux.length === 0) {
            <p class="empty">Aucun créneau occupé.</p>
          } @else {
            <div class="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Début</th><th>Fin</th><th>Durée</th></tr></thead>
                <tbody>
                  @for (c of creneaux; track c.id) {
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
    } @else {
      <p class="empty">Salle introuvable.</p>
    }
  `,
})
export class SalleDetailComponent {
  private route = inject(ActivatedRoute);
  typeLabels = TYPE_LABELS;

  salle = SALLES_MOCK.find(s => s.id === Number(this.route.snapshot.paramMap.get('id')));
  creneaux: Reservation[] = RESERVATIONS_MOCK.filter(
    r => r.salleId === this.salle?.id && r.statut !== 'annulee'
  );

  minutes(r: Reservation) { return dureeMinutes(r.heureDebut, r.heureFin); }
}