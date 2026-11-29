import { Component } from '@angular/core';
import { SALLES_MOCK } from '../../../shared/mock/mock-data';
import { TYPE_LABELS } from '../../../shared/models/salle.model';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';

@Component({
  selector: 'app-admin-salles',
  imports: [TndPipe],
  template: `
    <div class="admin-head">
      <h2>Salles</h2>
      <button class="btn btn-primary">+ Ajouter une salle</button>
    </div>
    <div class="table-wrap">
      <table>
        <thead><tr><th>Nom</th><th>Type</th><th>Capacité</th><th>Tarif</th><th>Actif</th><th></th></tr></thead>
        <tbody>
          @for (s of salles; track s.id) {
            <tr>
              <td data-label="Nom">
                <img class="thumb" [src]="s.image ?? '/images/salles/defaut.svg'" [alt]="s.nom" /><strong>{{ s.nom }}</strong>
              </td>
              <td data-label="Type"><span class="badge">{{ typeLabels[s.type] }}</span></td>
              <td data-label="Capacité">{{ s.capacite }}</td>
              <td data-label="Tarif">{{ s.tarifHoraire | tnd }}</td>
              <td data-label="Actif"><span class="dot" [class.on]="s.actif" [class.off]="!s.actif">{{ s.actif ? 'Oui' : 'Non' }}</span></td>
              <td data-label="Actions">
                <button class="btn btn-outline">Modifier</button>
                <button class="btn btn-danger">Supprimer</button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class AdminSallesComponent {
  salles = SALLES_MOCK;
  typeLabels = TYPE_LABELS;
}
