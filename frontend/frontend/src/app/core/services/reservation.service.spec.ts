import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../config/api.config';
import { ReservationService } from './reservation.service';

describe('ReservationService', () => {
  let service: ReservationService;
  let http: HttpTestingController;
  let apiUrl: string;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(ReservationService);
    http = TestBed.inject(HttpTestingController);
    apiUrl = TestBed.inject(API_URL);
  });

  afterEach(() => http.verify());   // aucune requête non attendue

  it('getAll envoie les filtres en paramètres de requête (GET /reservations?membreId=1)', () => {
    service.getAll({ membreId: 1 }).subscribe(liste => expect(liste.length).toBe(1));

    const req = http.expectOne(r => r.url === `${apiUrl}/reservations`);
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('membreId')).toBe('1');
    req.flush([{ id: 1 }]);
  });

  it('create envoie le corps en POST et retourne la réservation créée', () => {
    const input = { salleId: 1, membreId: 1, date: '2026-12-10', heureDebut: '09:00', heureFin: '11:30' };
    service.create(input).subscribe(r => expect(r.prixTotal).toBe(43.75));

    const req = http.expectOne(`${apiUrl}/reservations`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(input);
    req.flush({ id: 5, ...input, prixTotal: 43.75, statut: 'confirmee' }, { status: 201, statusText: 'Created' });
  });

  it('annuler appelle PATCH /reservations/:id/annuler', () => {
    service.annuler(3).subscribe(r => expect(r.statut).toBe('annulee'));

    const req = http.expectOne(`${apiUrl}/reservations/3/annuler`);
    expect(req.request.method).toBe('PATCH');
    req.flush({ id: 3, statut: 'annulee' });
  });

  it('propage une erreur 409 (créneau déjà réservé)', () => {
    let statut = 0;
    service.create({ salleId: 1, membreId: 1, date: '2026-12-10', heureDebut: '09:00', heureFin: '11:00' })
      .subscribe({ error: e => (statut = e.status) });

    http.expectOne(`${apiUrl}/reservations`).flush({ message: 'Créneau indisponible' }, { status: 409, statusText: 'Conflict' });
    expect(statut).toBe(409);
  });
});
