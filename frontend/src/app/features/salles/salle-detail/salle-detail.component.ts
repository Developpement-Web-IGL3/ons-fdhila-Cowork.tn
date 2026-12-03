import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { API_URL } from '../../../core/config/api.config';
import { SalleService } from '../../../core/services/salle.service';
import { CreneauFutur, Salle, TYPE_LABELS } from '../../../shared/models';
import { DureePipe } from '../../../shared/pipes/duree.pipe';
import { TndPipe } from '../../../shared/pipes/tnd.pipe';
import { messageErreur } from '../../../shared/utils/erreurs';
import { dureeMinutes } from '../../../shared/utils/time';

@Component({
  selector: 'app-salle-detail',
  imports: [RouterLink, DureePipe, TndPipe],
  template: `
    @if (chargement()) {
      <p class="empty">Chargement…</p>
    } @else if (erreur()) {
      <div class="alert alert-danger">{{ erreur() }}</div>
      <a class="back" routerLink="/salles">← Retour aux salles</a>
    } @else if (salle(); as s) {
      <a class="back" routerLink="/salles">← Retour aux salles</a>
      <div class="detail">
        <div class="detail-media">
          <img [src]="s.image ?? '/images/salles/defaut.svg'" [alt]="'Salle ' + s.nom"
               (error)="$any($event.target).src = '/images/salles/defaut.svg'" />
          <div class="overlay">
            <span class="badge type-tag" [class]="'badge type-tag type-' + s.type">{{ typeLabels[s.type] }}</span>
            <h1>{{ s.nom }}</h1>
            @if (s.espace) { <span class="espace">{{ s.espace }}@if (s.ville) { · {{ s.ville }} }</span> }
          </div>
        </div>

        <aside class="card detail-panel">
          <p class="price">{{ s.tarifHoraire | tnd }} / h</p>
          @if (s.tarifSource) {
            <div><span class="src" [class]="'src ' + s.tarifSource">{{ s.tarifSource === 'reel' ? 'Tarif réel de l’espace' : 'Tarif estimé' }}</span></div>
            <p class="note">
              {{ s.tarifSource === 'reel'
                  ? 'Calculé d’après le prix public de l’espace (à l’heure, ou à la journée ÷ 8 h).'
                  : 'L’espace ne publie pas de prix horaire : tarif par défaut du projet.' }}
            </p>
          }
          <div class="info-line"><span class="info-ic">👥</span> Capacité : {{ s.capacite }} personnes</div>
          <div class="info-line"><span class="info-ic">🏷️</span> {{ typeLabels[s.type] }}</div>
          @if (s.quartier) { <div class="info-line"><span class="info-ic">📍</span> {{ s.quartier }}{{ s.region ? ', ' + s.region : '' }}</div> }
          <div>@for (eq of s.equipements; track eq) { <span class="badge equip">{{ eq }}</span> }</div>
          @if (s.tarifIndicatif) {
            <div class="tarif-box"><b>Prix publics de l'espace</b>{{ s.tarifIndicatif }}</div>
          }
          <div class="actions">
            <a class="btn btn-primary btn-lg" style="flex:1;text-align:center" [routerLink]="['/salles', s.id, 'reserver']">Réserver cette salle</a>
          </div>
        </aside>

        @if (s.description) {
          <section class="detail-about">
            <h2>Le lieu</h2>
            <p class="lead">{{ s.description }}</p>
          </section>
        }

        @if (s.adresse) {
          <section class="detail-map">
            <h2>Localisation</h2>
            <div class="map-box">
              @if (carte(); as url) { <iframe [src]="url" title="Carte du quartier" loading="lazy"></iframe> }
              <div class="map-meta">
                <div>
                  <strong>{{ s.adresse }}</strong>
                  <small>Position approximative du quartier sur la carte</small>
                </div>
                <div class="actions" style="margin:0">
                  <a class="btn btn-outline" [href]="lienGoogleMaps()" target="_blank" rel="noopener">Itinéraire ↗</a>
                  @if (s.source) { <a class="btn btn-outline" [href]="s.source" target="_blank" rel="noopener">Source ↗</a> }
                </div>
              </div>
            </div>
          </section>
        }

        <section class="detail-slots">
          <h2>Créneaux déjà occupés (à venir)</h2>
          @if (creneaux().length === 0) {
            <p class="empty">Aucun créneau occupé : la salle est libre.</p>
          } @else {
            <div class="table-wrap">
              <table>
                <thead><tr><th>Date</th><th>Début</th><th>Fin</th><th>Durée</th></tr></thead>
                <tbody>
                  @for (c of creneaux(); track c.date + c.heureDebut) {
                    <tr>
                      <td data-label="Date">{{ c.date }}</td><td data-label="Début">{{ c.heureDebut }}</td>
                      <td data-label="Fin">{{ c.heureFin }}</td><td data-label="Durée">{{ minutes(c) | duree }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>
      </div>
    }
  `,
})
export class SalleDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private salleService = inject(SalleService);
  private apiUrl = inject(API_URL);
  private sanitizer = inject(DomSanitizer);

  typeLabels = TYPE_LABELS;

  salle = signal<Salle | null>(null);
  creneaux = signal<CreneauFutur[]>([]);
  chargement = signal(true);
  erreur = signal<string | null>(null);

  /** Carte OpenStreetMap intégrée (sans clé d'API) centrée sur le quartier de la salle. */
  carte = computed<SafeResourceUrl | null>(() => {
    const s = this.salle();
    if (!s || s.latitude == null || s.longitude == null) return null;
    const d = 0.006;
    const bbox = [s.longitude - d, s.latitude - d / 1.5, s.longitude + d, s.latitude + d / 1.5].join(',');
    const url = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${s.latitude},${s.longitude}`;
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  });

  lienGoogleMaps = computed(() => {
    const s = this.salle();
    const requete = [s?.espace ?? s?.nom, s?.adresse, 'Tunisie'].filter(Boolean).join(', ');
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(requete)}`;
  });

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({
      salle: this.salleService.getById(id),
      creneaux: this.salleService.getCreneaux(id),
    }).subscribe({
      next: ({ salle, creneaux }) => {
        this.salle.set(salle);
        this.creneaux.set(creneaux);   // déjà filtrés (à venir, non annulés) et triés par l'API
        this.chargement.set(false);
      },
      error: e => {
        this.erreur.set(messageErreur(e, this.apiUrl));
        this.chargement.set(false);
      },
    });
  }

  minutes(r: CreneauFutur): number {
    return dureeMinutes(r.heureDebut, r.heureFin);
  }
}
