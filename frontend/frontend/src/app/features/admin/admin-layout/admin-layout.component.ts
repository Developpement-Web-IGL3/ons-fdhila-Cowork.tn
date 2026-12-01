import { Component } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <h1>Espace administrateur</h1>
    <nav class="subnav">
      <a routerLink="salles" routerLinkActive="active">Salles</a>
      <a routerLink="abonnements" routerLinkActive="active">Abonnements</a>
      <a routerLink="reservations" routerLinkActive="active">Réservations</a>
    </nav>
    <router-outlet />
  `,
  styles: [`
    .subnav { display: flex; gap: 8px; margin-bottom: 20px; border-bottom: 1px solid var(--border); }
    .subnav a { padding: 8px 16px; text-decoration: none; color: var(--muted);
                border-bottom: 3px solid transparent; }
    .subnav a.active { color: var(--primary); border-bottom-color: var(--primary); font-weight: 600; }
  `],
})
export class AdminLayoutComponent {}