import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { SalleCardComponent } from '../../../shared/components/salle-card/salle-card.component';
import { SALLES_MOCK } from '../../../shared/mock/mock-data';
import { Salle, TypeSalle } from '../../../shared/models/salle.model';

@Component({
  selector: 'app-salle-list',
  imports: [SalleCardComponent],
  template: `
    <section class="hero">
      <h1>Nos salles</h1>
      <p>Open spaces lumineux, bureaux privés et salles de réunion équipées au cœur de Tunis.</p>
      <div class="hero-stats">
        <span>🏢 {{ sallesFiltrees().length }} espace(s)</span>
        <span>⚡ Wi-Fi très haut débit</span>
        <span>☕ Café inclus</span>
      </div>
    </section>

    <div class="filters">
      <div>
        <label for="type">Type</label>
        <select id="type" (change)="filtreType.set($any($event.target).value); limite.set(pas)">
          <option value="tous">Tous les types</option>
          <option value="open-space">Open space</option>
          <option value="bureau-prive">Bureau privé</option>
          <option value="salle-reunion">Salle de réunion</option>
        </select>
      </div>
      <div>
        <label for="cap">Capacité minimale</label>
        <input id="cap" type="number" min="0" [value]="capaciteMin()"
               (input)="capaciteMin.set(+$any($event.target).value); limite.set(pas)" />
      </div>
    </div>

    @if (sallesFiltrees().length === 0) {
      <p class="empty">Aucune salle disponible pour ces critères.</p>
    } @else {
      <div class="grid">
        @for (s of sallesAffichees(); track s.id) {
          <app-salle-card [salle]="s"
                          (voir)="allerDetail($event)"
                          (reserver)="allerReservation($event)" />
        }
      </div>
      <div class="more">
        <p>{{ sallesAffichees().length }} salle(s) affichée(s) sur {{ sallesFiltrees().length }}</p>
        @if (sallesAffichees().length < sallesFiltrees().length) {
          <button class="btn btn-outline btn-lg" (click)="limite.set(limite() + pas)">Afficher plus de salles</button>
        }
      </div>
    }
  `,
})
export class SalleListComponent {
  private router = inject(Router);

  salles = signal<Salle[]>(SALLES_MOCK.filter(s => s.actif));
  filtreType = signal<'tous' | TypeSalle>('tous');
  capaciteMin = signal(0);
  readonly pas = 12;
  limite = signal(this.pas);

  sallesFiltrees = computed(() =>
    this.salles().filter(s =>
      (this.filtreType() === 'tous' || s.type === this.filtreType()) &&
      s.capacite >= this.capaciteMin()
    )
  );

  sallesAffichees = computed(() => this.sallesFiltrees().slice(0, this.limite()));

  allerDetail(id: number) { this.router.navigate(['/salles', id]); }
  allerReservation(id: number) { this.router.navigate(['/salles', id, 'reserver']); }
}
