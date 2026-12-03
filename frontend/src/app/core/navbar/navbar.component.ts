import { Component, inject, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

@Component({
  selector: 'app-navbar',
  imports: [RouterLink, RouterLinkActive],
  template: `
    <header class="nav-wrap">
      <nav class="nav">
        <a class="brand" routerLink="/salles" (click)="ouvert.set(false)">
          <span class="logo">C</span><span>CoWork<span class="tn">TN</span></span>
        </a>
        <button class="burger" type="button" aria-label="Menu" [class.open]="ouvert()" (click)="ouvert.set(!ouvert())">
          <span></span><span></span><span></span>
        </button>
        <div class="links" [class.open]="ouvert()" (click)="ouvert.set(false)">
          <a routerLink="/salles" routerLinkActive="active">Salles</a>
          <a routerLink="/abonnements" routerLinkActive="active">Abonnements</a>
          @if (auth.estConnecte()) {
            <a routerLink="/mes-reservations" routerLinkActive="active">Mes réservations</a>
          }
          @if (auth.estAdmin()) {
            <a routerLink="/admin" routerLinkActive="active">Admin</a>
          }
          @if (auth.utilisateur(); as u) {
            <span class="user" [title]="u.email">{{ u.nom }}</span>
            <button class="cta" type="button" (click)="deconnexion()">Déconnexion</button>
          } @else {
            <a class="cta" routerLink="/connexion" routerLinkActive="active">Connexion</a>
          }
        </div>
      </nav>
    </header>
  `,
  styles: [`
    .nav-wrap { position: sticky; top: 0; z-index: 50; background: rgba(250, 249, 245, .82);
                backdrop-filter: blur(16px) saturate(1.5); border-bottom: 1px solid var(--line); }
    .nav { max-width: 1240px; margin: 0 auto; display: flex; justify-content: space-between;
           align-items: center; padding: 12px 22px; position: relative; }
    .brand { display: flex; align-items: center; gap: 10px; color: var(--ink); font: 500 1.55rem var(--font-title);
             text-decoration: none; letter-spacing: -.02em; }
    .brand .tn { font-style: italic; color: var(--clay-dark); }
    .logo { width: 38px; height: 38px; border-radius: 13px; display: grid; place-items: center; background: var(--clay); color: #fff;
            font: 600 1.25rem var(--font-title); box-shadow: 0 8px 18px rgba(217, 119, 87, .4); transform: rotate(-6deg);
            transition: transform .4s var(--ease), border-radius .4s var(--ease); }
    .brand:hover .logo { transform: rotate(8deg) scale(1.1); border-radius: 50%; }
    .links { display: flex; gap: 4px; align-items: center; }
    .links a { color: var(--ink-2); text-decoration: none; font-weight: 600; font-size: .93rem; padding: 8px 15px;
               border-radius: 999px; transition: background .25s, color .25s; position: relative; }
    .links a:hover { color: var(--ink); background: var(--sand); }
    .links a.active { color: var(--ink); background: var(--clay-soft); }
    .links a.cta { background: var(--ink); color: var(--cream); margin-left: 8px; }
    .links a.cta:hover { background: var(--clay-dark); transform: translateY(-1px); }
    .links .user { color: var(--ink); font-weight: 600; font-size: .88rem; padding: 6px 13px; border-radius: 999px;
                   background: var(--sand); max-width: 180px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; margin-left: 6px; }
    .links button.cta { background: var(--ink); color: var(--cream); margin-left: 6px; border: 0; cursor: pointer;
                        font: 600 .93rem var(--font); padding: 9px 16px; border-radius: 999px; transition: background .25s, transform .25s; }
    .links button.cta:hover { background: var(--clay-dark); transform: translateY(-1px); }
    .burger { display: none; background: none; border: 0; cursor: pointer; padding: 8px; flex-direction: column; gap: 5px; }
    .burger span { width: 24px; height: 2.5px; background: var(--ink); border-radius: 2px; transition: transform .3s, opacity .3s; }
    .burger.open span:nth-child(1) { transform: translateY(7.5px) rotate(45deg); }
    .burger.open span:nth-child(2) { opacity: 0; }
    .burger.open span:nth-child(3) { transform: translateY(-7.5px) rotate(-45deg); }
    @media (max-width: 860px) {
      .burger { display: flex; }
      .links { position: absolute; top: 100%; left: 0; right: 0; flex-direction: column; align-items: stretch;
               gap: 4px; padding: 14px 20px 20px; background: rgba(250, 249, 245, .98); border-bottom: 1px solid var(--line);
               transform: translateY(-12px); opacity: 0; pointer-events: none; transition: .3s; }
      .links.open { transform: none; opacity: 1; pointer-events: auto; }
      .links a { padding: 12px 16px; }
      .links a.cta, .links button.cta { margin: 6px 0 0; text-align: center; }
      .links .user { margin: 4px 0 0; max-width: none; }
    }
  `],
})
export class NavbarComponent {
  auth = inject(AuthService);
  private router = inject(Router);
  private notifications = inject(NotificationService);
  ouvert = signal(false);

  deconnexion(): void {
    this.auth.logout();
    this.notifications.info('Vous êtes déconnecté.');
    this.router.navigateByUrl('/salles');
  }
}
