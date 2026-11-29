import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-abonnement-form',
  imports: [RouterLink],
  template: `
    <a routerLink="/admin/abonnements">← Retour aux formules</a>
    <h2>{{ modeModification ? "Modifier la formule n°" + id : "Nouvelle formule" }}</h2>
    <p class="empty">Formulaire réactif de la formule : étape 8.</p>
  `,
})
export class AbonnementFormComponent {
  private route = inject(ActivatedRoute);
  id = this.route.snapshot.paramMap.get('id');
  modeModification = this.id !== null;
}