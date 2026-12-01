import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { API_URL } from '../../../core/config/api.config';
import { AbonnementService } from '../../../core/services/abonnement.service';
import { MembreCourantService } from '../../../core/services/membre-courant.service';
import { MembreService } from '../../../core/services/membre.service';
import { AbonnementCardComponent } from '../../../shared/components/abonnement-card/abonnement-card.component';
import { Abonnement } from '../../../shared/models';
import { messageErreur } from '../../../shared/utils/erreurs';

@Component({
  selector: 'app-abonnements-page',
  imports: [AbonnementCardComponent],
  template: `
    <div class="page-head">
      <h1>Nos formules d'abonnement</h1>
      <p>Choisissez la formule qui correspond à votre rythme de travail et profitez de réductions sur toutes nos salles.</p>
    </div>

    @if (message()) { <div class="alert alert-success">{{ message() }}</div> }
    @if (erreur()) { <div class="alert alert-danger">{{ erreur() }}</div> }

    @if (chargement()) {
      <p class="empty">Chargement des formules…</p>
    } @else {
      <div class="grid">
        @for (a of abonnements(); track a.id) {
          <app-abonnement-card [abonnement]="a"
                               [actif]="abonnementChoisi() === a.id"
                               (choisir)="choisir($event)" />
        }
      </div>
    }
  `,
})
export class AbonnementsPageComponent implements OnInit {
  private abonnementService = inject(AbonnementService);
  private membreService = inject(MembreService);
  private membreCourant = inject(MembreCourantService);
  private apiUrl = inject(API_URL);

  abonnements = signal<Abonnement[]>([]);
  chargement = signal(true);
  erreur = signal<string | null>(null);
  message = signal<string | null>(null);

  /** Formule actuelle du membre connecté (lue dans l'état partagé du service). */
  abonnementChoisi = computed(() => this.membreCourant.abonnement()?.id ?? null);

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
    // Formule actuelle du membre
    this.membreCourant.charger().subscribe({ error: () => { /* l'erreur principale est déjà affichée */ } });
  }

  choisir(abonnementId: number): void {
    this.erreur.set(null);
    this.message.set(null);
    this.membreService.changerAbonnement(this.membreCourant.membreId(), abonnementId).subscribe({
      next: () => {
        // On recharge le membre : sa réduction est immédiatement prise en compte partout
        this.membreCourant.charger().subscribe(() => {
          const nom = this.membreCourant.abonnement()?.nom;
          this.message.set(`Votre formule ${nom ?? ''} est activée : la réduction s'applique à vos prochaines réservations.`);
        });
      },
      error: e => this.erreur.set(messageErreur(e, this.apiUrl)),
    });
  }
}
