import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';
import { MembreCourantService } from '../../../core/services/membre-courant.service';
import { ReservationService } from '../../../core/services/reservation.service';
import { SalleService } from '../../../core/services/salle.service';
import { Salle } from '../../../shared/models';
import { ReservationFormComponent } from './reservation-form.component';

const ATLAS: Salle = { id: 1, nom: 'Atlas', type: 'salle-reunion', capacite: 8, tarifHoraire: 25, equipements: ['Wi-Fi'], actif: true };
const dans = (jours: number) => new Date(Date.now() + jours * 86400000).toLocaleDateString('en-CA');

describe('ReservationFormComponent (formulaire réactif, validateurs, prix en direct)', () => {
  let reservationService: { create: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn>; getById: ReturnType<typeof vi.fn> };
  let occupes: { reservationId: number; heureDebut: string; heureFin: string }[];
  let router: Router;

  function creer(reductionPourcent = 30) {
    occupes = [];
    reservationService = { create: vi.fn(() => of({ id: 5 })), update: vi.fn(), getById: vi.fn() };
    TestBed.configureTestingModule({
      imports: [ReservationFormComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap({ id: '1' }) } } },
        { provide: SalleService, useValue: {
            getById: () => of(ATLAS),
            getDisponibilites: (id: number, date: string) => of({ salleId: id, date, creneauxOccupes: occupes }),
        } },
        { provide: ReservationService, useValue: reservationService },
        { provide: MembreCourantService, useValue: {
            membreId: signal(1),
            abonnement: signal(reductionPourcent ? { id: 2, nom: 'Pro', prixMensuel: 129, heuresIncluses: 20, reductionPourcent } : null),
            reductionPourcent: signal(reductionPourcent),
            charger: () => of({}),
        } },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ReservationFormComponent);
    fixture.detectChanges();
    return fixture;
  }

  const remplir = (c: ReservationFormComponent, date: string, debut: string, fin: string) =>
    c.form.setValue({ date, heureDebut: debut, heureFin: fin });

  it('charge la salle et affiche son nom', () => {
    const fixture = creer();
    expect((fixture.nativeElement as HTMLElement).textContent).toContain('Atlas');
    expect(fixture.componentInstance.chargement()).toBe(false);
  });

  it("calcule le prix en direct : Atlas 2h30, membre Pro → 62,50 − 18,75 = 43,75 TND", () => {
    const fixture = creer(30);
    remplir(fixture.componentInstance, dans(10), '09:00', '11:30');
    fixture.detectChanges();

    expect(fixture.componentInstance.dureeMinutes()).toBe(150);
    expect(fixture.componentInstance.prix()).toEqual({ prixBrut: 62.5, reduction: 18.75, prixTotal: 43.75 });
    const texte = (fixture.nativeElement as HTMLElement).textContent ?? '';
    expect(texte).toContain('43,75 TND');
    expect(texte).toContain('2h30');
  });

  it('sans abonnement : plein tarif et aucune ligne de réduction', () => {
    const fixture = creer(0);
    remplir(fixture.componentInstance, dans(10), '09:00', '11:30');
    fixture.detectChanges();
    expect(fixture.componentInstance.prix().prixTotal).toBe(62.5);
    expect((fixture.nativeElement as HTMLElement).textContent).not.toContain('Réduction');
  });

  it("le prix se met à jour quand l'heure de fin change", () => {
    const fixture = creer(30);
    remplir(fixture.componentInstance, dans(10), '09:00', '10:00');
    expect(fixture.componentInstance.prix().prixTotal).toBe(17.5);
    fixture.componentInstance.form.patchValue({ heureFin: '12:00' });
    expect(fixture.componentInstance.prix().prixTotal).toBe(52.5);
  });

  it('refuse une date passée, une fin avant le début, une durée de moins d\'une heure', () => {
    const c = creer().componentInstance;

    remplir(c, '2020-01-01', '09:00', '11:00');
    expect(c.form.controls.date.errors?.['datePassee']).toBe(true);
    expect(c.form.invalid).toBe(true);

    remplir(c, dans(5), '11:00', '09:00');
    expect(c.form.errors?.['finAvantDebut']).toBe(true);

    remplir(c, dans(5), '09:00', '09:30');
    expect(c.form.errors?.['dureeMinimale']).toBeTruthy();

    remplir(c, dans(5), '09:00', '10:00');
    expect(c.form.valid).toBe(true);
  });

  it('champs obligatoires : formulaire vide invalide, aucune requête envoyée', () => {
    const c = creer().componentInstance;
    expect(c.form.invalid).toBe(true);
    c.soumettre();
    expect(reservationService.create).not.toHaveBeenCalled();
    expect(c.form.touched).toBe(true);
  });

  it('validateur de créneau : refuse un chevauchement avec un créneau déjà occupé', () => {
    const c = creer().componentInstance;
    occupes = [{ reservationId: 9, heureDebut: '09:00', heureFin: '11:30' }];
    c.form.patchValue({ date: dans(7) });                 // recharge les créneaux occupés de cette date
    c.form.patchValue({ heureDebut: '10:00', heureFin: '12:00' });
    expect(c.form.errors?.['creneauOccupe']).toEqual({ debut: '09:00', fin: '11:30' });

    c.form.patchValue({ heureDebut: '11:30', heureFin: '13:00' });   // bout à bout : autorisé
    expect(c.form.valid).toBe(true);
  });

  it("envoie la réservation (sans prix : il est calculé par l'API) puis redirige vers « Mes réservations »", () => {
    const c = creer().componentInstance;
    const date = dans(12);
    remplir(c, date, '09:00', '11:30');
    c.soumettre();

    expect(reservationService.create).toHaveBeenCalledWith({ salleId: 1, membreId: 1, date, heureDebut: '09:00', heureFin: '11:30' });
    expect(router.navigate).toHaveBeenCalledWith(['/mes-reservations']);
  });

  it('affiche le message du serveur en cas de conflit (409)', () => {
    const c = creer().componentInstance;
    reservationService.create.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { message: 'Créneau indisponible : la salle est déjà réservée' } }))
    );
    remplir(c, dans(12), '09:00', '11:30');
    c.soumettre();

    expect(c.erreursServeur()[0]).toContain('Créneau indisponible');
    expect(c.envoiEnCours()).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();
  });
});
