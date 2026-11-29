import { Component, signal } from '@angular/core';
import { AbonnementCardComponent } from '../../../shared/components/abonnement-card/abonnement-card.component';
import { ABONNEMENTS_MOCK, MEMBRE_MOCK } from '../../../shared/mock/mock-data';

@Component({
  selector: 'app-abonnements-page',
  imports: [AbonnementCardComponent],
  template: `
    <div class="page-head">
      <h1>Nos formules d'abonnement</h1>
      <p>Choisissez la formule qui correspond à votre rythme de travail et profitez de réductions sur toutes nos salles.</p>
    </div>
    <div class="grid">
      @for (a of abonnements; track a.id) {
        <app-abonnement-card [abonnement]="a"
                             [actif]="abonnementChoisi() === a.id"
                             (choisir)="abonnementChoisi.set($event)" />
      }
    </div>
  `,
})
export class AbonnementsPageComponent {
  abonnements = ABONNEMENTS_MOCK;
  abonnementChoisi = signal<number | null>(MEMBRE_MOCK.abonnementId);
}