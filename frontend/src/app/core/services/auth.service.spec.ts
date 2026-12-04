import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../config/api.config';
import { jetonDeTest } from '../testing/jwt';
import { AuthService } from './auth.service';

const UTILISATEUR = { id: 1, nom: 'Sarra Ben Ali', email: 'sarra@example.tn', telephone: '', abonnementId: 2, dateDebutAbonnement: null, role: 'membre' as const };

describe('AuthService', () => {
  function creer() {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    return {
      service: TestBed.inject(AuthService),
      http: TestBed.inject(HttpTestingController),
      apiUrl: TestBed.inject(API_URL),
    };
  }

  beforeEach(() => localStorage.clear());

  it("démarre déconnecté", () => {
    const { service } = creer();
    expect(service.estConnecte()).toBe(false);
    expect(service.estAdmin()).toBe(false);
    expect(service.token()).toBeNull();
  });

  it('login appelle POST /auth/login puis enregistre la session (Signals et localStorage)', () => {
    const { service, http, apiUrl } = creer();
    const jeton = jetonDeTest(Math.floor(Date.now() / 1000) + 3600);

    service.login('sarra@example.tn', 'Membre123!').subscribe(u => expect(u.nom).toBe('Sarra Ben Ali'));
    const req = http.expectOne(`${apiUrl}/auth/login`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ email: 'sarra@example.tn', motDePasse: 'Membre123!' });
    req.flush({ token: jeton, utilisateur: UTILISATEUR });

    expect(service.estConnecte()).toBe(true);
    expect(service.membreId()).toBe(1);
    expect(service.estAdmin()).toBe(false);
    expect(service.token()).toBe(jeton);
    expect(localStorage.getItem('coworktn.session')).toContain(jeton);
    http.verify();
  });

  it("reconnaît un administrateur", () => {
    const { service, http, apiUrl } = creer();
    service.login('admin@coworktn.tn', 'Admin123!').subscribe();
    http.expectOne(`${apiUrl}/auth/login`).flush({
      token: jetonDeTest(Math.floor(Date.now() / 1000) + 3600),
      utilisateur: { ...UTILISATEUR, id: 3, role: 'admin' },
    });
    expect(service.estAdmin()).toBe(true);
  });

  it("register appelle POST /auth/register et connecte l'utilisateur", () => {
    const { service, http, apiUrl } = creer();
    service.register({ nom: 'Ons', email: 'ons@example.tn', motDePasse: 'MotDePasse1' }).subscribe();
    const req = http.expectOne(`${apiUrl}/auth/register`);
    expect(req.request.method).toBe('POST');
    req.flush({ token: jetonDeTest(Math.floor(Date.now() / 1000) + 3600), utilisateur: { ...UTILISATEUR, nom: 'Ons' } }, { status: 201, statusText: 'Created' });
    expect(service.estConnecte()).toBe(true);
    expect(service.utilisateur()?.nom).toBe('Ons');
  });

  it('logout efface la session', () => {
    const { service, http, apiUrl } = creer();
    service.login('a@b.tn', 'x').subscribe();
    http.expectOne(`${apiUrl}/auth/login`).flush({ token: jetonDeTest(Math.floor(Date.now() / 1000) + 3600), utilisateur: UTILISATEUR });

    service.logout();
    expect(service.estConnecte()).toBe(false);
    expect(localStorage.getItem('coworktn.session')).toBeNull();
  });

  it('restaure une session valide au démarrage', () => {
    const jeton = jetonDeTest(Math.floor(Date.now() / 1000) + 3600);
    localStorage.setItem('coworktn.session', JSON.stringify({ token: jeton, utilisateur: UTILISATEUR }));
    const { service } = creer();
    expect(service.estConnecte()).toBe(true);
    expect(service.utilisateur()?.nom).toBe('Sarra Ben Ali');
  });

  it('ignore une session dont le jeton est expiré', () => {
    const jeton = jetonDeTest(Math.floor(Date.now() / 1000) - 10);
    localStorage.setItem('coworktn.session', JSON.stringify({ token: jeton, utilisateur: UTILISATEUR }));
    const { service } = creer();
    expect(service.estConnecte()).toBe(false);
    expect(localStorage.getItem('coworktn.session')).toBeNull();
  });
});
