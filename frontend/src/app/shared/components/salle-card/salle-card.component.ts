import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Salle, TYPE_LABELS } from '../../models/salle.model';
import { TndPipe } from '../../pipes/tnd.pipe';

@Component({
  selector: 'app-salle-card',
  imports: [TndPipe],
  template: `
    <article class="card salle-card">
      <div class="media">
        <img [src]="salle.image ?? '/images/salles/defaut.svg'" [alt]="'Salle ' + salle.nom" loading="lazy"
             (error)="$any($event.target).src = '/images/salles/defaut.svg'" />
        <span class="badge type-tag" [class]="'badge type-tag type-' + salle.type">{{ typeLabels[salle.type] }}</span>
        @if (salle.ville) { <span class="loc-tag">📍 {{ salle.ville }}</span> }
        <span class="price-tag">{{ salle.tarifHoraire | tnd }} <small>/ h</small></span>
        <span class="cap-tag">👥 {{ salle.capacite }} pers.</span>
      </div>
      <div class="salle-body">
        @if (salle.espace) { <span class="espace">{{ salle.espace }}</span> }
        <h3>{{ salle.nom }}</h3>
        @if (salle.description) { <p class="desc">{{ salle.description }}</p> }
        @if (salle.quartier) { <div class="place">🧭 {{ salle.quartier }}<span> · {{ salle.region }}</span></div> }
        @if (!salle.description && !salle.quartier) {
          <p class="desc">Capacité : {{ salle.capacite }} personnes</p>
        }
        <div class="badges">
          @if (salle.tarifSource) {
            <span class="src" [class]="'src ' + salle.tarifSource"
                  [title]="salle.tarifSource === 'reel' ? 'Tarif publié par l’espace' : 'Tarif par défaut du projet'">
              {{ salle.tarifSource === 'reel' ? 'Tarif réel' : 'Tarif estimé' }}
            </span>
          }
          @for (eq of salle.equipements; track eq) {
            <span class="badge equip">{{ eq }}</span>
          }
        </div>
        <div class="actions">
          <button class="btn btn-outline" (click)="voir.emit(salle.id)">Détails</button>
          <button class="btn btn-primary" (click)="reserver.emit(salle.id)">Réserver</button>
        </div>
      </div>
    </article>
  `,
})
export class SalleCardComponent {
  @Input({ required: true }) salle!: Salle;
  @Output() voir = new EventEmitter<number>();
  @Output() reserver = new EventEmitter<number>();
  typeLabels = TYPE_LABELS;
}
