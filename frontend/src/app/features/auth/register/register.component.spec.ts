import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { RegisterComponent } from './register.component';

describe('RegisterComponent (création de compte)', () => {
  let auth: AuthService;
  let router: Router;

  function creer() {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    auth = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
    const fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  const valeurs = { nom: 'Ons Fdhila', email: 'ons@example.tn', telephone: '', motDePasse: 'MotDePasse1', confirmation: 'MotDePasse1' };

  it('refuse un mot de passe trop court, un email invalide et des mots de passe différents', () => {
    const c = creer();
    const register = vi.spyOn(auth, 'register');

    c.form.setValue({ ...valeurs, email: 'pas-un-email', motDePasse: 'court', confirmation: 'autre' });
    expect(c.form.controls.email.invalid).toBe(true);
    expect(c.form.controls.motDePasse.invalid).toBe(true);
    c.inscription();
    expect(register).not.toHaveBeenCalled();

    c.form.setValue({ ...valeurs, confirmation: 'Different123' });
    expect(c.form.errors?.['motsDePasseDifferents']).toBe(true);
  });

  it("crée le compte avec les valeurs nettoyées puis redirige vers /salles", () => {
    const c = creer();
    vi.spyOn(auth, 'register').mockReturnValue(of({ id: 4, nom: 'Ons Fdhila', email: 'ons@example.tn', telephone: '', abonnementId: null, dateDebutAbonnement: null, role: 'membre' }));
    c.form.setValue({ ...valeurs, nom: ' Ons Fdhila ', email: ' ons@example.tn ' });
    expect(c.form.valid).toBe(true);
    c.inscription();

    expect(auth.register).toHaveBeenCalledWith({ nom: 'Ons Fdhila', email: 'ons@example.tn', motDePasse: 'MotDePasse1', telephone: undefined });
    expect(router.navigateByUrl).toHaveBeenCalledWith('/salles');
  });
});
