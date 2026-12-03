import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { API_URL } from '../../../core/config/api.config';
import { SalleService } from '../../../core/services/salle.service';
import { SalleCardComponent } from '../../../shared/components/salle-card/salle-card.component';
import { RevealDirective } from '../../../shared/directives/reveal.directive';
import { REGIONS, Salle, TypeSalle } from '../../../shared/models';
import { messageErreur } from '../../../shared/utils/erreurs';

type Tri = 'pertinence' | 'prix-asc' | 'prix-desc' | 'capacite-desc';

@Component({
  selector: 'app-salle-list',
  imports: [SalleCardComponent, RevealDirective],
  template: `
    <section class="hero">
      <span class="blob b1"></span><span class="blob b2"></span>
      <span class="kicker">Espaces réels · Tunisie</span>
      <h1>Votre bureau, <em>où que vous soyez</em> en Tunisie.</h1>
      <p>Open spaces, bureaux privés et salles de réunion dans de vrais espaces de coworking à Tunis, Sousse, Sfax et Monastir. Réservez à l'heure, au tarif de votre abonnement.</p>
      <div class="hero-stats">
        <span><b>{{ salles().length }}</b> salles</span>
        <span><b>{{ nbEspaces() }}</b> espaces de coworking</span>
        <span><b>{{ regions.length }}</b> zones</span>
        <span>⚡ Wi-Fi inclus</span>
      </div>
    </section>

    <div class="marquee" aria-hidden="true">
      <div class="track">
        @for (n of defilement; track $index) { <span>{{ n }}</span> }
      </div>
    </div>

    <div class="chips" role="tablist" aria-label="Zones">
      <button class="chip" type="button" [class.on]="filtreRegion() === 'toutes'" (click)="choisirRegion('toutes')">
        Toutes <small>{{ salles().length }}</small>
      </button>
      @for (r of regions; track r) {
        <button class="chip" type="button" [class.on]="filtreRegion() === r" (click)="choisirRegion(r)">
          {{ r }} <small>{{ compteRegion(r) }}</small>
        </button>
      }
    </div>

    <div class="filters">
      <div>
        <label for="q">Recherche</label>
        <input id="q" type="search" placeholder="Nom, espace, quartier…" [value]="recherche()"
               (input)="recherche.set($any($event.target).value); limite.set(pas)" />
      </div>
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
      <div>
        <label for="tri">Trier par</label>
        <select id="tri" (change)="tri.set($any($event.target).value)">
          <option value="pertinence">Pertinence</option>
          <option value="prix-asc">Prix croissant</option>
          <option value="prix-desc">Prix décroissant</option>
          <option value="capacite-desc">Capacité</option>
        </select>
      </div>
    </div>

    @if (chargement()) {
      <p class="empty">Chargement des salles…</p>
    } @else if (erreur()) {
      <div class="alert alert-danger">{{ erreur() }}</div>
      <button class="btn btn-primary" type="button" (click)="charger()">Réessayer</button>
    } @else if (sallesFiltrees().length === 0) {
      <p class="empty">Aucune salle disponible pour ces critères.</p>
    } @else {
      <div class="grid">
        @for (s of sallesAffichees(); track s.id; let i = $index) {
          <app-salle-card [appReveal]="i % 3" [salle]="s"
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
export class SalleListComponent implements OnInit {
  private router = inject(Router);
  private salleService = inject(SalleService);
  private apiUrl = inject(API_URL);

  readonly regions = REGIONS;
  readonly defilement = [...REGIONS, 'Tunis', 'Ariana', 'La Marsa', 'Carthage', 'Sousse', 'Sfax', 'Monastir', 'Berges du Lac',
    ...REGIONS, 'Tunis', 'Ariana', 'La Marsa', 'Carthage', 'Sousse', 'Sfax', 'Monastir', 'Berges du Lac'];

  // ---- État (Signals)
  salles = signal<Salle[]>([]);
  chargement = signal(true);
  erreur = signal<string | null>(null);
  filtreType = signal<'tous' | TypeSalle>('tous');
  filtreRegion = signal<'toutes' | string>('toutes');
  recherche = signal('');
  tri = signal<Tri>('pertinence');
  capaciteMin = signal(0);
  readonly pas = 12;
  limite = signal(this.pas);

  nbEspaces = computed(() => new Set(this.salles().map(s => s.espace ?? s.nom)).size);

  sallesFiltrees = computed(() => {
    const q = this.recherche().trim().toLowerCase();
    const liste = this.salles().filter(s =>
      (this.filtreType() === 'tous' || s.type === this.filtreType()) &&
      (this.filtreRegion() === 'toutes' || s.region === this.filtreRegion()) &&
      s.capacite >= this.capaciteMin() &&
      (!q || [s.nom, s.espace, s.quartier, s.ville, s.region].some(t => t?.toLowerCase().includes(q)))
    );
    switch (this.tri()) {
      case 'prix-asc': return [...liste].sort((a, b) => a.tarifHoraire - b.tarifHoraire);
      case 'prix-desc': return [...liste].sort((a, b) => b.tarifHoraire - a.tarifHoraire);
      case 'capacite-desc': return [...liste].sort((a, b) => b.capacite - a.capacite);
      default: return liste;
    }
  });

  sallesAffichees = computed(() => this.sallesFiltrees().slice(0, this.limite()));

  ngOnInit(): void {
    this.charger();
  }

  compteRegion(region: string): number {
    return this.salles().filter(s => s.region === region).length;
  }

  choisirRegion(region: 'toutes' | string): void {
    this.filtreRegion.set(region);
    this.limite.set(this.pas);
  }

  charger(): void {
    this.chargement.set(true);
    this.erreur.set(null);
    this.salleService.getAll().subscribe({
      next: salles => {
        this.salles.set(salles.filter(s => s.actif));
        this.chargement.set(false);
      },
      error: e => {
        this.erreur.set(messageErreur(e, this.apiUrl));
        this.chargement.set(false);
      },
    });
  }

  allerDetail(id: number) { this.router.navigate(['/salles', id]); }
  allerReservation(id: number) { this.router.navigate(['/salles', id, 'reserver']); }
}
