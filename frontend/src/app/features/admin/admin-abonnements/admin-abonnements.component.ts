import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { API_URL } from '../../../core/config/api.config';
import { AbonnementService } from '../../../core/services/abonnement.service';
import { Abonnement } from '../../../shared/models';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';
import { messageErreur } from '../../../shared/utils/erreurs';

@Component({
  selector: 'app-admin-abonnements',
  imports: [RouterLink, TndPipe],
  template: `
    <div class="admin-head">
      <h2>Formules d'abonnement</h2>
      <a class="btn btn-primary" routerLink="/admin/abonnements/nouveau">+ Ajouter une formule</a>
    </div>

    @if (message()) { <div class="alert alert-success">{{ message() }}</div> }
    @if (erreur()) { <div class="alert alert-danger">{{ erreur() }}</div> }

    @if (chargement()) {
      <p class="empty">Chargement…</p>
    } @else if (abonnements().length === 0) {
      <p class="empty">Aucune formule d'abonnement.</p>
    } @else {
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nom</th><th>Prix mensuel</th><th>Heures incluses</th><th>Réduction</th><th></th></tr></thead>
          <tbody>
            @for (a of abonnements(); track a.id) {
              <tr>
                <td data-label="Nom"><strong>{{ a.nom }}</strong></td>
                <td data-label="Prix mensuel">{{ a.prixMensuel | tnd }}</td>
                <td data-label="Heures incluses">{{ a.heuresIncluses === null ? 'Illimitées' : a.heuresIncluses + ' h' }}</td>
                <td data-label="Réduction">{{ a.reductionPourcent }} %</td>
                <td data-label="Actions">
                  <a class="btn btn-outline" [routerLink]="['/admin/abonnements', a.id, 'modifier']">Modifier</a>
                  <button class="btn btn-danger" type="button" (click)="supprimer(a)">Supprimer</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class AdminAbonnementsComponent implements OnInit {
  private abonnementService = inject(AbonnementService);
  private apiUrl = inject(API_URL);

  abonnements = signal<Abonnement[]>([]);
  chargement = signal(true);
  erreur = signal<string | null>(null);
  message = signal<string | null>(null);

  ngOnInit(): void {
    this.abonnementService.getAll().subscribe({
      next: liste => {
        this.abonnements.set(liste);
        this.chargement.set(false);
      },
      error: e => {
        this.erreur.set(messageErreur(e, this.apiUrl));
        this.chargement.set(false);
      },
    });
  }

  supprimer(a: Abonnement): void {
    if (!confirm(`Supprimer la formule « ${a.nom} » ? Les membres abonnés se retrouveront sans abonnement.`)) return;
    this.erreur.set(null);
    this.message.set(null);
    this.abonnementService.supprimer(a.id).subscribe({
      next: () => {
        this.abonnements.update(liste => liste.filter(x => x.id !== a.id));
        this.message.set(`La formule « ${a.nom} » a été supprimée.`);
      },
      error: e => this.erreur.set(messageErreur(e, this.apiUrl)),
    });
  }
}
