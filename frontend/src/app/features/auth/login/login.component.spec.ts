import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let auth: AuthService;
  let router: Router;

  function creer() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [LoginComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(LoginComponent);
    fixture.detectChanges();
    return fixture;
  }

  it('refuse un formulaire vide ou un email invalide (aucun appel à l\'API)', () => {
    const fixture = creer();
    const login = vi.spyOn(auth, 'login');
    fixture.componentInstance.form.setValue({ email: 'pas-un-email', motDePasse: '' });
    fixture.componentInstance.connexion();
    expect(login).not.toHaveBeenCalled();
    expect(fixture.componentInstance.form.invalid).toBe(true);
  });

  it('redirige un membre vers /salles après une connexion réussie', () => {
    const fixture = creer();
    vi.spyOn(auth, 'login').mockReturnValue(of({ id: 1, nom: 'Sarra', email: 's@x.tn', telephone: '', abonnementId: 2, dateDebutAbonnement: null, role: 'membre' }));
    fixture.componentInstance.remplir('sarra@example.tn', 'Membre123!');
    fixture.componentInstance.connexion();
    expect(auth.login).toHaveBeenCalledWith('sarra@example.tn', 'Membre123!');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/salles');
  });

  it("tolère les espaces autour de l'email et les retire à l'envoi", () => {
    const fixture = creer();
    vi.spyOn(auth, 'login').mockReturnValue(of({ id: 1, nom: 'S', email: 's@x.tn', telephone: '', abonnementId: null, dateDebutAbonnement: null, role: 'membre' }));
    fixture.componentInstance.remplir('  sarra@example.tn ', 'Membre123!');
    expect(fixture.componentInstance.form.valid).toBe(true);
    fixture.componentInstance.connexion();
    expect(auth.login).toHaveBeenCalledWith('sarra@example.tn', 'Membre123!');
  });

  it('redirige un administrateur vers /admin', () => {
    const fixture = creer();
    vi.spyOn(auth, 'login').mockReturnValue(of({ id: 3, nom: 'Admin', email: 'a@x.tn', telephone: '', abonnementId: null, dateDebutAbonnement: null, role: 'admin' }));
    fixture.componentInstance.remplir('admin@coworktn.tn', 'Admin123!');
    fixture.componentInstance.connexion();
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin');
  });

  it('affiche une erreur quand les identifiants sont incorrects', async () => {
    const fixture = creer();
    const { HttpErrorResponse } = await import('@angular/common/http');
    vi.spyOn(auth, 'login').mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401, error: { message: 'Email ou mot de passe incorrect' } }))
    );
    fixture.componentInstance.remplir('sarra@example.tn', 'faux');
    fixture.componentInstance.connexion();
    expect(fixture.componentInstance.erreur()).toBe('Email ou mot de passe incorrect');
    expect(fixture.componentInstance.envoiEnCours()).toBe(false);
  });
});
