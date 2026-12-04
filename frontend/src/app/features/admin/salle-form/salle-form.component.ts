import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { API_URL } from '../../../core/config/api.config';
import { NotificationService } from '../../../core/services/notification.service';
import { SalleService } from '../../../core/services/salle.service';
import { IMAGES_SALLES, IMAGE_PAR_DEFAUT } from '../../../shared/constants/images-salles';
import { ApiErreur, REGIONS, SalleInput } from '../../../shared/models';
import { messageErreur } from '../../../shared/utils/erreurs';

@Component({
  selector: 'app-salle-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a routerLink="/admin/salles">← Retour aux salles</a>
    <h2>{{ modeModification ? 'Modifier la salle' : 'Nouvelle salle' }}</h2>

    @if (chargement()) {
      <p class="empty">Chargement…</p>
    } @else if (erreurChargement()) {
      <div class="alert alert-danger">{{ erreurChargement() }}</div>
    } @else {
      @for (m of erreursServeur(); track m) { <div class="alert alert-danger">{{ m }}</div> }

      <form class="card" [formGroup]="form" (ngSubmit)="enregistrer()" novalidate>
        <div class="form-grid">
          <div class="form-row full">
            <label for="nom">Nom de la salle</label>
            <input id="nom" type="text" formControlName="nom" [class.invalid]="invalide(f.nom)" />
            @if (invalide(f.nom)) { <div class="error">Le nom est obligatoire (2 caractères minimum).</div> }
          </div>

          <div class="form-row">
            <label for="type">Type</label>
            <select id="type" formControlName="type">
              <option value="open-space">Open space</option>
              <option value="bureau-prive">Bureau privé</option>
              <option value="salle-reunion">Salle de réunion</option>
            </select>
          </div>

          <div class="form-row">
            <label for="capacite">Capacité (personnes)</label>
            <input id="capacite" type="number" min="1" step="1" formControlName="capacite" [class.invalid]="invalide(f.capacite)" />
            @if (invalide(f.capacite)) { <div class="error">Entier supérieur ou égal à 1.</div> }
          </div>

          <div class="form-row">
            <label for="tarif">Tarif horaire (TND)</label>
            <input id="tarif" type="number" min="0.5" step="0.5" formControlName="tarifHoraire" [class.invalid]="invalide(f.tarifHoraire)" />
            @if (invalide(f.tarifHoraire)) { <div class="error">Tarif strictement positif.</div> }
          </div>

          <div class="form-row">
            <label for="image">Image</label>
            <select id="image" formControlName="image">
              @for (img of images; track img.valeur) { <option [value]="img.valeur">{{ img.libelle }}</option> }
            </select>
          </div>

          <div class="form-row full">
            <label for="equipements">Équipements</label>
            <input id="equipements" type="text" formControlName="equipements" placeholder="Wi-Fi, Projecteur, Tableau blanc" />
            <div class="hint">Séparez les équipements par des virgules.</div>
          </div>

          <div class="form-row full"><h3 style="font-size:1.2rem;margin-top:6px">Localisation et description</h3></div>

          <div class="form-row">
            <label for="espace">Espace de coworking</label>
            <input id="espace" type="text" formControlName="espace" placeholder="Ex. MindSpace Sfax" />
          </div>
          <div class="form-row">
            <label for="region">Zone</label>
            <select id="region" formControlName="region">
              <option value="">—</option>
              @for (r of regions; track r) { <option [value]="r">{{ r }}</option> }
            </select>
          </div>
          <div class="form-row">
            <label for="ville">Ville</label>
            <input id="ville" type="text" formControlName="ville" />
          </div>
          <div class="form-row">
            <label for="quartier">Quartier</label>
            <input id="quartier" type="text" formControlName="quartier" />
          </div>
          <div class="form-row full">
            <label for="adresse">Adresse</label>
            <input id="adresse" type="text" formControlName="adresse" />
          </div>
          <div class="form-row">
            <label for="latitude">Latitude</label>
            <input id="latitude" type="number" step="any" formControlName="latitude" [class.invalid]="invalide(f.latitude)" />
            @if (invalide(f.latitude)) { <div class="error">Entre -90 et 90.</div> }
          </div>
          <div class="form-row">
            <label for="longitude">Longitude</label>
            <input id="longitude" type="number" step="any" formControlName="longitude" [class.invalid]="invalide(f.longitude)" />
            @if (invalide(f.longitude)) { <div class="error">Entre -180 et 180.</div> }
          </div>
          <div class="form-row full">
            <label for="description">Courte description du lieu</label>
            <textarea id="description" formControlName="description" maxlength="400" [class.invalid]="invalide(f.description)"></textarea>
            <div class="hint">400 caractères maximum.</div>
          </div>
          <div class="form-row">
            <label for="tarifSource">Origine du tarif</label>
            <select id="tarifSource" formControlName="tarifSource">
              <option value="estime">Estimé (tarif par défaut)</option>
              <option value="reel">Réel (publié par l'espace)</option>
            </select>
          </div>
          <div class="form-row">
            <label for="tarifIndicatif">Prix publics (information)</label>
            <input id="tarifIndicatif" type="text" formControlName="tarifIndicatif" placeholder="Poste dès 76 TND/mois" />
          </div>

          <div class="form-row full check-row">
            <input id="actif" type="checkbox" formControlName="actif" />
            <label for="actif" style="margin:0">Salle active (réservable par les membres)</label>
          </div>
        </div>

        <img class="preview-img" [src]="apercu()" alt="Aperçu de la salle" />

        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="envoiEnCours()">
            {{ envoiEnCours() ? 'Enregistrement…' : (modeModification ? 'Enregistrer les modifications' : 'Créer la salle') }}
          </button>
          <a class="btn btn-outline" routerLink="/admin/salles">Annuler</a>
        </div>
      </form>
    }
  `,
})
export class SalleFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private salleService = inject(SalleService);
  private notifications = inject(NotificationService);
  private apiUrl = inject(API_URL);

  private readonly id = Number(this.route.snapshot.paramMap.get('id')) || null;
  readonly modeModification = this.id !== null;
  readonly images = IMAGES_SALLES;
  readonly regions = REGIONS;

  chargement = signal(this.modeModification);
  envoiEnCours = signal(false);
  erreurChargement = signal<string | null>(null);
  erreursServeur = signal<string[]>([]);

  form = this.fb.nonNullable.group({
    nom: ['', [Validators.required, Validators.minLength(2)]],
    type: ['open-space' as SalleInput['type'], Validators.required],
    capacite: [1, [Validators.required, Validators.min(1), Validators.pattern(/^\d+$/)]],
    tarifHoraire: [10, [Validators.required, Validators.min(0.5)]],
    equipements: [''],
    actif: [true],
    image: [IMAGE_PAR_DEFAUT],
    espace: [''],
    region: [''],
    ville: [''],
    quartier: [''],
    adresse: [''],
    description: ['', Validators.maxLength(400)],
    latitude: [null as number | null, [Validators.min(-90), Validators.max(90)]],
    longitude: [null as number | null, [Validators.min(-180), Validators.max(180)]],
    tarifSource: ['estime' as 'reel' | 'estime'],
    tarifIndicatif: [''],
  });

  private imageChoisie = toSignal(this.form.controls.image.valueChanges, { initialValue: this.form.controls.image.value });
  apercu = computed(() => this.imageChoisie() || IMAGE_PAR_DEFAUT);

  get f() { return this.form.controls; }

  ngOnInit(): void {
    if (this.id === null) return;
    this.salleService.getById(this.id).subscribe({
      next: s => {
        this.form.patchValue({
          nom: s.nom, type: s.type, capacite: s.capacite, tarifHoraire: s.tarifHoraire,
          equipements: s.equipements.join(', '), actif: s.actif, image: s.image ?? IMAGE_PAR_DEFAUT,
          espace: s.espace ?? '', region: s.region ?? '', ville: s.ville ?? '', quartier: s.quartier ?? '',
          adresse: s.adresse ?? '', description: s.description ?? '', latitude: s.latitude ?? null,
          longitude: s.longitude ?? null, tarifSource: s.tarifSource ?? 'estime', tarifIndicatif: s.tarifIndicatif ?? '',
        });
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erreurChargement.set(e.status === 404 ? 'Salle introuvable.' : messageErreur(e, this.apiUrl));
        this.chargement.set(false);
      },
    });
  }

  invalide(c: AbstractControl): boolean {
    return c.invalid && (c.touched || c.dirty);
  }

  enregistrer(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const salle: SalleInput = {
      nom: v.nom.trim(),
      type: v.type,
      capacite: Number(v.capacite),
      tarifHoraire: Number(v.tarifHoraire),
      equipements: v.equipements.split(',').map(e => e.trim()).filter(Boolean),
      actif: v.actif,
      image: v.image,
      espace: v.espace.trim() || undefined,
      region: v.region || undefined,
      ville: v.ville.trim() || undefined,
      quartier: v.quartier.trim() || undefined,
      adresse: v.adresse.trim() || undefined,
      description: v.description.trim() || undefined,
      latitude: v.latitude === null || (v.latitude as unknown) === '' ? undefined : Number(v.latitude),
      longitude: v.longitude === null || (v.longitude as unknown) === '' ? undefined : Number(v.longitude),
      tarifSource: v.tarifSource,
      tarifIndicatif: v.tarifIndicatif.trim() || undefined,
    };

    this.envoiEnCours.set(true);
    this.erreursServeur.set([]);
    const requete$ = this.id === null ? this.salleService.create(salle) : this.salleService.update(this.id, salle);

    requete$.subscribe({
      next: s => {
        this.notifications.succes(this.id === null ? `La salle « ${s.nom} » a été créée.` : `La salle « ${s.nom} » a été modifiée.`);
        this.router.navigate(['/admin/salles']);
      },
      error: (e: HttpErrorResponse) => {
        this.envoiEnCours.set(false);
        const api = e.error as ApiErreur | null;
        this.erreursServeur.set(api?.erreurs?.length ? api.erreurs : [messageErreur(e, this.apiUrl)]);
      },
    });
  }
}
