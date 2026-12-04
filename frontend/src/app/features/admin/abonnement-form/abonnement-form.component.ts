import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { API_URL } from '../../../core/config/api.config';
import { AbonnementService } from '../../../core/services/abonnement.service';
import { NotificationService } from '../../../core/services/notification.service';
import { AbonnementInput, ApiErreur } from '../../../shared/models';
import { messageErreur } from '../../../shared/utils/erreurs';

/** Validateur de groupe : les heures incluses sont obligatoires, sauf si la formule est illimitée. */
const heuresOuIllimitees: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const illimitees = group.get('illimitees')?.value as boolean;
  const heures = group.get('heuresIncluses')?.value as number | null;
  if (illimitees) return null;
  return heures !== null && heures !== undefined && Number.isInteger(+heures) && +heures >= 0
    ? null
    : { heuresRequises: true };
};

@Component({
  selector: 'app-abonnement-form',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <a routerLink="/admin/abonnements">← Retour aux formules</a>
    <h2>{{ modeModification ? "Modifier la formule" : "Nouvelle formule" }}</h2>

    @if (chargement()) {
      <p class="empty">Chargement…</p>
    } @else if (erreurChargement()) {
      <div class="alert alert-danger">{{ erreurChargement() }}</div>
    } @else {
      @for (m of erreursServeur(); track m) { <div class="alert alert-danger">{{ m }}</div> }

      <form class="card" [formGroup]="form" (ngSubmit)="enregistrer()" novalidate>
        <div class="form-grid">
          <div class="form-row full">
            <label for="nom">Nom de la formule</label>
            <input id="nom" type="text" formControlName="nom" [class.invalid]="invalide(f.nom)" />
            @if (invalide(f.nom)) { <div class="error">Le nom est obligatoire.</div> }
          </div>

          <div class="form-row">
            <label for="prix">Prix mensuel (TND)</label>
            <input id="prix" type="number" min="0" step="1" formControlName="prixMensuel" [class.invalid]="invalide(f.prixMensuel)" />
            @if (invalide(f.prixMensuel)) { <div class="error">Prix positif ou nul.</div> }
          </div>

          <div class="form-row">
            <label for="reduction">Réduction (%)</label>
            <input id="reduction" type="number" min="0" max="100" step="1" formControlName="reductionPourcent" [class.invalid]="invalide(f.reductionPourcent)" />
            @if (invalide(f.reductionPourcent)) { <div class="error">Entre 0 et 100.</div> }
          </div>

          <div class="form-row">
            <label for="heures">Heures incluses par mois</label>
            <input id="heures" type="number" min="0" step="1" formControlName="heuresIncluses" />
            @if (form.errors?.['heuresRequises'] && (f.heuresIncluses.touched || f.heuresIncluses.dirty)) {
              <div class="error">Indiquez un nombre d'heures, ou cochez « illimitées ».</div>
            }
          </div>

          <div class="form-row check-row">
            <input id="illimitees" type="checkbox" formControlName="illimitees" />
            <label for="illimitees" style="margin:0">Heures illimitées</label>
          </div>
        </div>

        <div class="form-actions">
          <button class="btn btn-primary" type="submit" [disabled]="envoiEnCours()">
            {{ envoiEnCours() ? 'Enregistrement…' : (modeModification ? 'Enregistrer les modifications' : 'Créer la formule') }}
          </button>
          <a class="btn btn-outline" routerLink="/admin/abonnements">Annuler</a>
        </div>
      </form>
    }
  `,
})
export class AbonnementFormComponent implements OnInit {
  private fb = inject(FormBuilder);
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private abonnementService = inject(AbonnementService);
  private notifications = inject(NotificationService);
  private apiUrl = inject(API_URL);

  private readonly id = Number(this.route.snapshot.paramMap.get('id')) || null;
  readonly modeModification = this.id !== null;

  chargement = signal(this.modeModification);
  envoiEnCours = signal(false);
  erreurChargement = signal<string | null>(null);
  erreursServeur = signal<string[]>([]);

  form = this.fb.group(
    {
      nom: this.fb.nonNullable.control('', Validators.required),
      prixMensuel: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0)]),
      reductionPourcent: this.fb.nonNullable.control(0, [Validators.required, Validators.min(0), Validators.max(100)]),
      heuresIncluses: this.fb.control<number | null>(5),
      illimitees: this.fb.nonNullable.control(false),
    },
    { validators: heuresOuIllimitees }
  );

  get f() { return this.form.controls; }

  ngOnInit(): void {
    // Case « illimitées » cochée : le champ des heures est désactivé
    this.f.illimitees.valueChanges.subscribe(illimitees => {
      if (illimitees) this.f.heuresIncluses.disable({ emitEvent: false });
      else this.f.heuresIncluses.enable({ emitEvent: false });
      this.form.updateValueAndValidity();
    });

    if (this.id === null) return;
    this.abonnementService.getById(this.id).subscribe({
      next: a => {
        this.form.patchValue({
          nom: a.nom, prixMensuel: a.prixMensuel, reductionPourcent: a.reductionPourcent,
          heuresIncluses: a.heuresIncluses, illimitees: a.heuresIncluses === null,
        });
        this.chargement.set(false);
      },
      error: (e: HttpErrorResponse) => {
        this.erreurChargement.set(e.status === 404 ? 'Formule introuvable.' : messageErreur(e, this.apiUrl));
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
    const abonnement: AbonnementInput = {
      nom: (v.nom ?? '').trim(),
      prixMensuel: Number(v.prixMensuel),
      reductionPourcent: Number(v.reductionPourcent),
      heuresIncluses: v.illimitees ? null : Number(v.heuresIncluses),
    };

    this.envoiEnCours.set(true);
    this.erreursServeur.set([]);
    const requete$ = this.id === null
      ? this.abonnementService.create(abonnement)
      : this.abonnementService.update(this.id, abonnement);

    requete$.subscribe({
      next: a => {
        this.notifications.succes(this.id === null ? `La formule « ${a.nom} » a été créée.` : `La formule « ${a.nom} » a été modifiée.`);
        this.router.navigate(['/admin/abonnements']);
      },
      error: (e: HttpErrorResponse) => {
        this.envoiEnCours.set(false);
        const api = e.error as ApiErreur | null;
        this.erreursServeur.set(api?.erreurs?.length ? api.erreurs : [messageErreur(e, this.apiUrl)]);
      },
    });
  }
}
