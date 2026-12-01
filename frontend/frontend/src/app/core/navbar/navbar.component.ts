import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';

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
          <a routerLink="/mes-reservations" routerLinkActive="active">Mes réservations</a>
          <a routerLink="/admin" routerLinkActive="active">Admin</a>
          <a class="cta" routerLink="/connexion" routerLinkActive="active">Connexion</a>
        </div>
      </nav>
    </header>
  `,
  styles: [`
    .nav-wrap { position: sticky; top: 0; z-index: 50; background: rgba(30, 27, 75, .82);
                backdrop-filter: blur(16px) saturate(1.4); border-bottom: 1px solid rgba(255,255,255,.12);
                box-shadow: 0 6px 24px rgba(30, 27, 75, .25); }
    .nav { max-width: 1200px; margin: 0 auto; display: flex; justify-content: space-between;
           align-items: center; padding: 12px 20px; position: relative; }
    .brand { display: flex; align-items: center; gap: 10px; color: #fff; font: 800 1.35rem var(--font-title);
             text-decoration: none; letter-spacing: -.02em; }
    .brand .tn { background: linear-gradient(90deg, #5eead4, #a78bfa); -webkit-background-clip: text;
                 background-clip: text; color: transparent; }
    .logo { width: 36px; height: 36px; border-radius: 12px; display: grid; place-items: center;
            background: linear-gradient(135deg, #14b8a6, #8b5cf6 60%, #ec4899); font-weight: 800;
            box-shadow: 0 6px 16px rgba(139, 92, 246, .5); transform: rotate(-6deg); transition: transform .3s; }
    .brand:hover .logo { transform: rotate(6deg) scale(1.08); }
    .links { display: flex; gap: 6px; align-items: center; }
    .links a { color: #c7d2fe; text-decoration: none; font-weight: 600; font-size: .94rem; padding: 8px 14px;
               border-radius: 999px; transition: background .25s, color .25s; }
    .links a:hover { color: #fff; background: rgba(255,255,255,.1); }
    .links a.active { color: #fff; background: rgba(255,255,255,.18); }
    .links a.cta { background: linear-gradient(135deg, #14b8a6, #6366f1); color: #fff; margin-left: 6px;
                   box-shadow: 0 6px 16px rgba(20,184,166,.35); }
    .links a.cta:hover { filter: brightness(1.1); transform: translateY(-1px); }
    .burger { display: none; background: none; border: 0; cursor: pointer; padding: 8px; flex-direction: column; gap: 5px; }
    .burger span { width: 24px; height: 2.5px; background: #fff; border-radius: 2px; transition: transform .3s, opacity .3s; }
    .burger.open span:nth-child(1) { transform: translateY(7.5px) rotate(45deg); }
    .burger.open span:nth-child(2) { opacity: 0; }
    .burger.open span:nth-child(3) { transform: translateY(-7.5px) rotate(-45deg); }
    @media (max-width: 860px) {
      .burger { display: flex; }
      .links { position: absolute; top: 100%; left: 0; right: 0; flex-direction: column; align-items: stretch;
               gap: 4px; padding: 14px 20px 20px; background: rgba(30, 27, 75, .97);
               transform: translateY(-12px); opacity: 0; pointer-events: none; transition: .3s; }
      .links.open { transform: none; opacity: 1; pointer-events: auto; }
      .links a { padding: 12px 16px; }
      .links a.cta { margin: 6px 0 0; text-align: center; }
    }
  `],
})
export class NavbarComponent {
  ouvert = signal(false);
}
