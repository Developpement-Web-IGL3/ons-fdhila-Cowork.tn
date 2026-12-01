import { Component, EventEmitter, Input, Output } from '@angular/core';
import { Abonnement } from '../../models/abonnement.model';
import { TndPipe } from '../../pipes/tnd.pipe';

@Component({
  selector: 'app-abonnement-card',
  imports: [TndPipe],
  template: `
    <article class="card plan" [class.featured]="actif">
      @if (actif) { <span class="ribbon">Actuelle</span> }
      <div class="plan-ic">{{ icone }}</div>
      <h3>{{ abonnement.nom }}</h3>
      <p class="price">{{ abonnement.prixMensuel | tnd }} <small style="font-size:.9rem;-webkit-text-fill-color:var(--muted)">/ mois</small></p>
      <ul>
        <li>{{ abonnement.heuresIncluses === null ? 'Heures illimitées' : abonnement.heuresIncluses + ' h incluses / mois' }}</li>
        <li>Réduction : <strong>{{ abonnement.reductionPourcent }} %</strong></li>
        <li>Accès à toutes les salles</li>
      </ul>
      <button class="btn" [class]="actif ? 'btn btn-outline' : 'btn btn-primary'"
              [disabled]="actif" (click)="choisir.emit(abonnement.id)">
        {{ actif ? 'Formule actuelle' : 'Choisir cette formule' }}
      </button>
    </article>
  `,
})
export class AbonnementCardComponent {
  @Input({ required: true }) abonnement!: Abonnement;
  @Input() actif = false;
  @Output() choisir = new EventEmitter<number>();

  get icone() {
    return ({ Basic: '🌱', Pro: '🚀', Premium: '👑' } as Record<string, string>)[this.abonnement.nom] ?? '⭐';
  }
}
