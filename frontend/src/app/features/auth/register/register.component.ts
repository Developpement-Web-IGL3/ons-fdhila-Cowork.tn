import { HttpErrorResponse } from '@angular/common/http';
import { Component, OnInit, inject, signal } from '@angular/core';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { API_URL } from '../../../core/config/api.config';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { messageErreur } from '../../../shared/utils/erreurs';
import { emailTolerant } from '../../../shared/validators/email-tolerant.validator';

/** Validateur de groupe : les deux mots de passe saisis doivent être identiques. */
export function motsDePasseIdentiques(group: AbstractControl): ValidationErrors | null {
  const a = group.get('motDePasse')?.value;
  const b = group.get('confirmation')?.value;
  return a && b && a !== b ? { motsDePasseDifferents: true } : null;
}

@Component({
  selector: 'app-register',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth">
      <div class="auth-visual">
        <div class="logo-big"><span>C</span><span>CoWork<i>TN</i></span></div>
        <div>
          <h2>Rejoignez la <em>communauté</em>.</h2>
          <p>Créez votre compte pour réserver des salles, suivre vos réservations et profiter des formules d'abonnement.</p>
        </div>
        <div class="floaters"><span>🌱 Basic</span><span>🚀 Pro</span><span>👑 Premium</span></div>
      </div>
      <div class="auth-panel">
        <h1>Créer un compte</h1>
        <p class="sub">Quelques secondes suffisent pour commencer à réserver.</p>

        @if (erreur()) { <div class="alert alert-danger">{{ erreur() }}</div> }

        <form class="card" [formGroup]="form" (ngSubmit)="inscription()" novalidate>
          <div class="form-row">
            <label for="nom">Nom complet</label>
            <input id="nom" type="text" formControlName="nom" autocomplete="name" [class.invalid]="invalide('nom')" />
            @if (invalide('nom')) { <div class="error">Le nom est obligatoire (2 caractères minimum).</div> }
          </div>
          <div class="form-row">
            <label for="email">Email</label>
            <input id="email" type="email" formControlName="email" autocomplete="email" [class.invalid]="invalide('email')" />
            @if (invalide('email')) { <div class="error">Saisissez une adresse email valide.</div> }
          </div>
          <div class="form-row">
            <label for="telephone">Téléphone (facultatif)</label>
            <input id="telephone" type="tel" formControlName="telephone" autocomplete="tel" />
          </div>
          <div class="form-row">
            <label for="mdp">Mot de passe</label>
            <input id="mdp" type="password" formControlName="motDePasse" autocomplete="new-password" [class.invalid]="invalide('motDePasse')" />
            @if (invalide('motDePasse')) { <div class="error">8 caractères minimum.</div> }
          </div>
          <div class="form-row">
            <label for="confirmation">Confirmer le mot de passe</label>
            <input id="confirmation" type="password" formControlName="confirmation" autocomplete="new-password" [class.invalid]="invalide('confirmation') || differents()" />
            @if (differents()) { <div class="error">Les deux mots de passe ne correspondent pas.</div> }
          </div>
          <button class="btn btn-primary btn-lg" type="submit" [disabled]="envoiEnCours()">
            {{ envoiEnCours() ? 'Création…' : 'Créer mon compte' }}
          </button>
        </form>

        <p class="auth-switch">Déjà inscrit ? <a routerLink="/connexion" [queryParams]="route.snapshot.queryParams">Se connecter</a></p>
      </div>
    </div>
  `,
})
export class RegisterComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly route = inject(ActivatedRoute);
  private notifications = inject(NotificationService);
  private apiUrl = inject(API_URL);

  envoiEnCours = signal(false);
  erreur = signal<string | null>(null);

  form = this.fb.nonNullable.group(
    {
      nom: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, emailTolerant]],
      telephone: [''],
      motDePasse: ['', [Validators.required, Validators.minLength(8)]],
      confirmation: ['', Validators.required],
    },
    { validators: motsDePasseIdentiques }
  );

  ngOnInit(): void {
    if (this.auth.estConnecte()) this.router.navigateByUrl('/salles');
  }

  invalide(champ: 'nom' | 'email' | 'motDePasse' | 'confirmation'): boolean {
    const c = this.form.controls[champ];
    return c.invalid && (c.touched || c.dirty);
  }

  differents(): boolean {
    return !!this.form.errors?.['motsDePasseDifferents'] && this.form.controls.confirmation.dirty;
  }

  inscription(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nom, email, telephone, motDePasse } = this.form.getRawValue();
    this.envoiEnCours.set(true);
    this.erreur.set(null);

    this.auth.register({ nom: nom.trim(), email: email.trim(), motDePasse, telephone: telephone.trim() || undefined }).subscribe({
      next: utilisateur => {
        this.notifications.succes(`Compte créé : bienvenue ${utilisateur.nom} !`);
        const redirect = this.route.snapshot.queryParamMap.get('redirect');
        const sure = redirect && redirect.startsWith('/') && !redirect.startsWith('//');
        this.router.navigateByUrl(sure ? redirect : '/salles');
      },
      error: (e: HttpErrorResponse) => {
        this.envoiEnCours.set(false);
        this.erreur.set(messageErreur(e, this.apiUrl));
      },
    });
  }
}
