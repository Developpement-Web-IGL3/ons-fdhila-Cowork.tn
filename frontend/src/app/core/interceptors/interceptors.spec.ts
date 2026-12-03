import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { API_URL } from '../config/api.config';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';
import { jetonDeTest } from '../testing/jwt';
import { authInterceptor } from './auth.interceptor';
import { errorInterceptor } from './error.interceptor';

const UTILISATEUR = { id: 1, nom: 'Sarra', email: 's@x.tn', telephone: '', abonnementId: null, dateDebutAbonnement: null, role: 'membre' as const };

describe('interceptors HTTP', () => {
  let http: HttpClient;
  let controller: HttpTestingController;
  let auth: AuthService;
  let notifications: NotificationService;
  let router: Router;
  let apiUrl: string;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor, errorInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    controller = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    notifications = TestBed.inject(NotificationService);
    router = TestBed.inject(Router);
    apiUrl = TestBed.inject(API_URL);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
  });

  afterEach(() => controller.verify());

  function connecter() {
    auth.login('s@x.tn', 'x').subscribe();
    controller.expectOne(`${apiUrl}/auth/login`).flush({
      token: jetonDeTest(Math.floor(Date.now() / 1000) + 3600),
      utilisateur: UTILISATEUR,
    });
  }

  it("authInterceptor n'ajoute rien quand personne n'est connecté", () => {
    http.get(`${apiUrl}/salles`).subscribe();
    const req = controller.expectOne(`${apiUrl}/salles`);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush([]);
  });

  it("authInterceptor ajoute le jeton Bearer aux requêtes vers l'API", () => {
    connecter();
    http.get(`${apiUrl}/reservations`).subscribe();
    const req = controller.expectOne(`${apiUrl}/reservations`);
    expect(req.request.headers.get('Authorization')).toBe(`Bearer ${auth.token()}`);
    req.flush([]);
  });

  it("authInterceptor n'envoie pas le jeton à un autre site", () => {
    connecter();
    http.get('https://exemple.com/donnees').subscribe();
    const req = controller.expectOne('https://exemple.com/donnees');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('errorInterceptor : un 401 déconnecte et renvoie vers /connexion', () => {
    connecter();
    let statut = 0;
    http.get(`${apiUrl}/reservations`).subscribe({ error: e => (statut = e.status) });
    controller.expectOne(`${apiUrl}/reservations`).flush({ message: 'expirée' }, { status: 401, statusText: 'Unauthorized' });

    expect(statut).toBe(401);                       // l'erreur reste transmise à l'appelant
    expect(auth.estConnecte()).toBe(false);
    expect(router.navigate).toHaveBeenCalledWith(['/connexion'], expect.anything());
    expect(notifications.notifications().some(n => n.type === 'erreur')).toBe(true);
  });

  it("errorInterceptor : un 401 sur la connexion elle-même ne déclenche pas de redirection", () => {
    auth.login('s@x.tn', 'faux').subscribe({ error: () => undefined });
    controller.expectOne(`${apiUrl}/auth/login`).flush({ message: 'Email ou mot de passe incorrect' }, { status: 401, statusText: 'Unauthorized' });
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('errorInterceptor : un 403 affiche le message du serveur', () => {
    http.get(`${apiUrl}/membres`).subscribe({ error: () => undefined });
    controller.expectOne(`${apiUrl}/membres`).flush({ message: 'Accès réservé aux administrateurs' }, { status: 403, statusText: 'Forbidden' });
    expect(notifications.notifications()[0].texte).toBe('Accès réservé aux administrateurs');
  });

  it('errorInterceptor : une erreur 409 est laissée au composant (aucun toast)', () => {
    http.post(`${apiUrl}/reservations`, {}).subscribe({ error: () => undefined });
    controller.expectOne(`${apiUrl}/reservations`).flush({ message: 'Créneau indisponible' }, { status: 409, statusText: 'Conflict' });
    expect(notifications.notifications().length).toBe(0);
  });
});
