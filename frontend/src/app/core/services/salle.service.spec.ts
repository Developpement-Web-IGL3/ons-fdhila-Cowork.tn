import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { API_URL } from '../config/api.config';
import { SalleService } from './salle.service';

describe('SalleService', () => {
  let service: SalleService;
  let http: HttpTestingController;
  let apiUrl: string;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    service = TestBed.inject(SalleService);
    http = TestBed.inject(HttpTestingController);
    apiUrl = TestBed.inject(API_URL);
  });
  afterEach(() => http.verify());

  it('getAll envoie les filtres type et capaciteMin, et ignore les filtres vides', () => {
    service.getAll({ type: 'salle-reunion', capaciteMin: 10 }).subscribe();
    const req = http.expectOne(r => r.url === `${apiUrl}/salles`);
    expect(req.request.params.get('type')).toBe('salle-reunion');
    expect(req.request.params.get('capaciteMin')).toBe('10');
    req.flush([]);

    service.getAll().subscribe();
    const sans = http.expectOne(r => r.url === `${apiUrl}/salles`);
    expect(sans.request.params.keys().length).toBe(0);
    sans.flush([]);
  });

  it('getById, getCreneaux et getDisponibilites appellent les bonnes adresses', () => {
    service.getById(3).subscribe();
    http.expectOne(`${apiUrl}/salles/3`).flush({});

    service.getCreneaux(3).subscribe();
    http.expectOne(`${apiUrl}/salles/3/creneaux`).flush([]);

    service.getDisponibilites(3, '2026-12-10').subscribe();
    const req = http.expectOne(r => r.url === `${apiUrl}/salles/3/disponibilites`);
    expect(req.request.params.get('date')).toBe('2026-12-10');
    req.flush({});
  });

  it('create (POST), update (PUT) et supprimer (DELETE) : CRUD complet', () => {
    const salle = { nom: 'Test', type: 'open-space' as const, capacite: 3, tarifHoraire: 9, equipements: [], actif: true };

    service.create(salle).subscribe();
    const post = http.expectOne(`${apiUrl}/salles`);
    expect(post.request.method).toBe('POST');
    expect(post.request.body).toEqual(salle);
    post.flush({ id: 51, ...salle });

    service.update(51, salle).subscribe();
    const put = http.expectOne(`${apiUrl}/salles/51`);
    expect(put.request.method).toBe('PUT');
    put.flush({ id: 51, ...salle });

    service.supprimer(51).subscribe();
    const del = http.expectOne(`${apiUrl}/salles/51`);
    expect(del.request.method).toBe('DELETE');
    del.flush(null, { status: 204, statusText: 'No Content' });
  });
});
