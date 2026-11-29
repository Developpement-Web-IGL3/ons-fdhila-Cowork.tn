import { Component, inject } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';

@Component({
  selector: 'app-salle-form',
  imports: [RouterLink],
  template: `
    <a routerLink="/admin/salles">← Retour aux salles</a>
    <h2>{{ modeModification ? 'Modifier la salle n°' + id : 'Nouvelle salle' }}</h2>
    <p class="empty">Formulaire réactif de la salle : étape 8.</p>
  `,
})
export class SalleFormComponent {
  private route = inject(ActivatedRoute);
  id = this.route.snapshot.paramMap.get('id');
  modeModification = this.id !== null;
}