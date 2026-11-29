import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { NavbarComponent } from './core/navbar/navbar.component';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, NavbarComponent],
  template: `
    <app-navbar />
    <main class="container">
      <router-outlet />
    </main>
    <footer class="footer">© 2026 CoWorkTN · Espaces de coworking à Tunis · Projet Angular</footer>
  `,
})
export class App {}
