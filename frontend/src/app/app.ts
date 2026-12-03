import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './core/navbar/navbar.component';
import { ToastComponent } from './core/toast/toast.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent, ToastComponent],
  template: `
    <app-navbar />
    <app-toast />
    <main class="container">
      <router-outlet />
    </main>
    <footer class="footer">
      <div class="cols">
        <div>
          <div class="fbrand">CoWork<i>TN</i></div>
          <p>Réservez une salle de coworking en Tunisie : open space, bureau privé ou salle de réunion, au tarif de votre abonnement.</p>
        </div>
        <div>
          <h4>Zones</h4>
          <ul><li>Grand Tunis</li><li>Sousse</li><li>Sfax</li><li>Monastir</li></ul>
        </div>
        <div>
          <h4>Projet</h4>
          <ul>
            <li>Module Développement Angular</li>
            <li>API REST · <a href="/swagger" target="_blank" rel="noopener">Swagger UI</a></li>
          </ul>
        </div>
      </div>
      <div class="legal">© 2026 CoWorkTN · Projet pédagogique. Les espaces et tarifs affichés proviennent de pages publiques (workin.space, coworker.com, proxity.tn) et peuvent évoluer : vérifiez auprès de chaque espace.</div>
    </footer>
  `,
})
export class App {}
