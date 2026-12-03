import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { API_URL } from '../../../core/config/api.config';
import { AuthService } from '../../../core/services/auth.service';
import { NotificationService } from '../../../core/services/notification.service';
import { HttpErrorResponse } from '@angular/common/http';
import { messageErreur } from '../../../shared/utils/erreurs';
import { emailTolerant } from '../../../shared/validators/email-tolerant.validator';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth">
      <div class="auth-visual">
        <div class="logo-big"><span>C</span><span>CoWork<i>TN</i></span></div>
        <div>
          <h2>Content de vous <em>revoir</em>.</h2>
          <p>Réservez votre espace de travail en quelques clics à Tunis, Sousse, Sfax ou Monastir, et gérez vos abonnements.</p>
        </div>
        <div class="floaters"><span>📍 4 zones</span><span>⚡ Wi-Fi inclus</span><span>🗓️ À l'heure</span></div>
      </div>
      <div class="auth-panel">
        <h1>Connexion</h1>
        <p class="sub">Entrez vos identifiants pour accéder à vos réservations.</p>

        @if (erreur()) { <div class="alert alert-danger">{{ erreur() }}</div> }

        <form class="card" [formGroup]="form" (ngSubmit)="connexion()" novalidate>
          <div class="form-row">
            <label for="email">Email</label>
            <input id="email" type="email" formControlName="email" placeholder="vous@exemple.tn"
                   autocomplete="username" [class.invalid]="invalide('email')" />
            @if (invalide('email')) { <div class="error">Saisissez une adresse email valide.</div> }
          </div>
          <div class="form-row">
            <label for="mdp">Mot de passe</label>
            <input id="mdp" type="password" formControlName="motDePasse" placeholder="••••••••"
                   autocomplete="current-password" [class.invalid]="invalide('motDePasse')" />
            @if (invalide('motDePasse')) { <div class="error">Le mot de passe est obligatoire.</div> }
          </div>
          <button class="btn btn-primary btn-lg" type="submit" [disabled]="envoiEnCours()">
            {{ envoiEnCours() ? 'Connexion…' : 'Se connecter' }}
          </button>
        </form>

        <p class="auth-switch">Pas encore de compte ? <a routerLink="/inscription" [queryParams]="route.snapshot.queryParams">Créer un compte</a></p>

        <div class="demo-box">
          <strong>Comptes de démonstration</strong>
          <div class="demo-actions">
            <button class="btn btn-outline" type="button" (click)="remplir('sarra@example.tn', 'Membre123!')">Membre (Pro)</button>
            <button class="btn btn-outline" type="button" (click)="remplir('admin@coworktn.tn', 'Admin123!')">Administrateur</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private auth = inject(AuthService);
  private router = inject(Router);
  readonly route = inject(ActivatedRoute);
  private notifications = inject(NotificationService);
  private apiUrl = inject(API_URL);

  envoiEnCours = signal(false);
  erreur = signal<string | null>(null);

  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, emailTolerant]],
    motDePasse: ['', Validators.required],
  });

  ngOnInit(): void {
    // Déjà connecté : inutile de rester sur cette page
    if (this.auth.estConnecte()) this.router.navigateByUrl('/salles');
  }

  invalide(champ: 'email' | 'motDePasse'): boolean {
    const c = this.form.controls[champ];
    return c.invalid && (c.touched || c.dirty);
  }

  remplir(email: string, motDePasse: string): void {
    this.form.setValue({ email, motDePasse });
  }

  connexion(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { email, motDePasse } = this.form.getRawValue();
    this.envoiEnCours.set(true);
    this.erreur.set(null);

    this.auth.login(email.trim(), motDePasse).subscribe({
      next: utilisateur => {
        this.notifications.succes(`Bienvenue ${utilisateur.nom} !`);
        // Retour à la page demandée ; sinon redirection selon le rôle
        const redirect = this.route.snapshot.queryParamMap.get('redirect');
        const sure = redirect && redirect.startsWith('/') && !redirect.startsWith('//');
        this.router.navigateByUrl(sure ? redirect : utilisateur.role === 'admin' ? '/admin' : '/salles');
      },
      error: (e: HttpErrorResponse) => {
        this.envoiEnCours.set(false);
        this.erreur.set(messageErreur(e, this.apiUrl));
      },
    });
  }
}
