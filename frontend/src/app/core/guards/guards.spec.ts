import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { ActivatedRouteSnapshot, Router, RouterStateSnapshot, UrlTree, provideRouter } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { jetonDeTest } from '../testing/jwt';
import { authGuard } from './auth.guard';
import { roleGuard } from './role.guard';

const etat = (url: string) => ({ url }) as RouterStateSnapshot;
const route = (data: Record<string, unknown> = {}) => ({ data }) as unknown as ActivatedRouteSnapshot;

function connecterEn(role: 'membre' | 'admin') {
  localStorage.setItem('coworktn.session', JSON.stringify({
    token: jetonDeTest(Math.floor(Date.now() / 1000) + 3600),
    utilisateur: { id: 1, nom: 'Test', email: 't@x.tn', telephone: '', abonnementId: null, dateDebutAbonnement: null, role },
  }));
}

describe('guards de routes', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  function config() {
    TestBed.configureTestingModule({ providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()] });
  }

  it('authGuard laisse passer un utilisateur connecté', () => {
    connecterEn('membre');
    config();
    expect(TestBed.runInInjectionContext(() => authGuard(route(), etat('/mes-reservations')))).toBe(true);
  });

  it("authGuard redirige un visiteur vers /connexion en mémorisant la page demandée", () => {
    config();
    const resultat = TestBed.runInInjectionContext(() => authGuard(route(), etat('/mes-reservations'))) as UrlTree;
    expect(resultat).toBeInstanceOf(UrlTree);
    expect(TestBed.inject(Router).serializeUrl(resultat)).toBe('/connexion?redirect=%2Fmes-reservations');
  });

  it("roleGuard refuse un membre sur une route admin (redirection vers /salles)", () => {
    connecterEn('membre');
    config();
    const resultat = TestBed.runInInjectionContext(() => roleGuard(route({ role: 'admin' }), etat('/admin'))) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultat)).toBe('/salles');
  });

  it("roleGuard laisse entrer un administrateur", () => {
    connecterEn('admin');
    config();
    expect(TestBed.runInInjectionContext(() => roleGuard(route({ role: 'admin' }), etat('/admin')))).toBe(true);
  });

  it("roleGuard renvoie un visiteur non connecté vers /connexion", () => {
    config();
    const resultat = TestBed.runInInjectionContext(() => roleGuard(route({ role: 'admin' }), etat('/admin'))) as UrlTree;
    expect(TestBed.inject(Router).serializeUrl(resultat)).toContain('/connexion');
  });

  it('la session conservée est bien lue par AuthService', () => {
    connecterEn('admin');
    config();
    expect(TestBed.inject(AuthService).estAdmin()).toBe(true);
  });
});
