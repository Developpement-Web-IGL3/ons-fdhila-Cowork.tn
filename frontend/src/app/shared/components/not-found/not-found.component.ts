import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink],
  template: `
    <div class="empty">
      <h1>404</h1>
      <p>Cette page n'existe pas.</p>
      <a class="btn btn-primary" routerLink="/salles">Retour aux salles</a>
    </div>
  `,
})
export class NotFoundComponent {}