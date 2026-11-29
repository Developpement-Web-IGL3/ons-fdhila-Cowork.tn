import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule],
  template: `
    <div class="auth">
      <div class="auth-visual">
        <div>
          <h2>Bienvenue sur CoWorkTN</h2>
          <p>Réservez votre espace de travail en quelques clics et gérez vos abonnements.</p>
        </div>
      </div>
      <div class="auth-panel">
        <h1>Connexion</h1>
        <form class="card" [formGroup]="form" (ngSubmit)="connexion()">
          <div class="form-row">
            <label for="email">Email</label>
            <input id="email" type="email" formControlName="email" placeholder="vous@exemple.tn" />
          </div>
          <div class="form-row">
            <label for="mdp">Mot de passe</label>
            <input id="mdp" type="password" formControlName="motDePasse" placeholder="••••••••" />
          </div>
          <button class="btn btn-primary btn-lg" type="submit" [disabled]="form.invalid">Se connecter</button>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private fb = inject(FormBuilder);
  form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    motDePasse: ['', Validators.required],
  });
  connexion() { console.log('Connexion (maquette)'); }
}