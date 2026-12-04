import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { API_URL } from '../../../core/config/api.config';
import { SalleService } from '../../../core/services/salle.service';
import { Salle, TYPE_LABELS } from '../../../shared/models';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';
import { messageErreur } from '../../../shared/utils/erreurs';

@Component({
  selector: 'app-admin-salles',
  imports: [TndPipe, RouterLink],
  template: `
    <div class="admin-head">
      <h2>Salles</h2>
      <a class="btn btn-primary" routerLink="/admin/salles/nouveau">+ Ajouter une salle</a>
    </div>

    @if (message()) { <div class="alert alert-success">{{ message() }}</div> }
    @if (erreur()) { <div class="alert alert-danger">{{ erreur() }}</div> }

    @if (chargement()) {
      <p class="empty">Chargement…</p>
    } @else {
      <div class="table-wrap">
        <table>
          <thead><tr><th>Nom</th><th>Zone</th><th>Type</th><th>Capacité</th><th>Tarif</th><th>Actif</th><th></th></tr></thead>
          <tbody>
            @for (s of salles(); track s.id) {
              <tr>
                <td data-label="Nom">
                  <img class="thumb" [src]="s.image ?? '/images/salles/defaut.svg'" [alt]="s.nom" /><strong>{{ s.nom }}</strong>
                </td>
                <td data-label="Zone">{{ s.ville ?? '—' }}</td>
                <td data-label="Type"><span class="badge">{{ typeLabels[s.type] }}</span></td>
                <td data-label="Capacité">{{ s.capacite }}</td>
                <td data-label="Tarif">{{ s.tarifHoraire | tnd }}</td>
                <td data-label="Actif"><span class="dot" [class.on]="s.actif" [class.off]="!s.actif">{{ s.actif ? 'Oui' : 'Non' }}</span></td>
                <td data-label="Actions">
                  <a class="btn btn-outline" [routerLink]="['/admin/salles', s.id, 'modifier']">Modifier</a>
                  <button class="btn btn-danger" type="button" (click)="supprimer(s)">Supprimer</button>
                </td>
              </tr>
            }
          </tbody>
        </table>
      </div>
    }
  `,
})
export class AdminSallesComponent implements OnInit {
  private salleService = inject(SalleService);
  private apiUrl = inject(API_URL);

  typeLabels = TYPE_LABELS;
  salles = signal<Salle[]>([]);
  chargement = signal(true);
  erreur = signal<string | null>(null);
  message = signal<string | null>(null);

  ngOnInit(): void {
    this.salleService.getAll().subscribe({
      next: salles => {
        this.salles.set(salles);
        this.chargement.set(false);
      },
      error: e => {
        this.erreur.set(messageErreur(e, this.apiUrl));
        this.chargement.set(false);
      },
    });
  }

  supprimer(s: Salle): void {
    if (!confirm(`Supprimer définitivement la salle « ${s.nom} » ?`)) return;
    this.erreur.set(null);
    this.message.set(null);
    this.salleService.supprimer(s.id).subscribe({
      next: () => {
        this.salles.update(liste => liste.filter(x => x.id !== s.id));
        this.message.set(`La salle « ${s.nom} » a été supprimée.`);
      },
      // 409 : la salle a des réservations, l'API renvoie le message explicatif
      error: e => this.erreur.set(messageErreur(e, this.apiUrl)),
    });
  }
}
