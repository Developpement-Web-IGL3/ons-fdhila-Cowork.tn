import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, Router, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { SalleService } from '../../../core/services/salle.service';
import { SalleFormComponent } from './salle-form.component';

describe('SalleFormComponent (administrateur : création et modification)', () => {
  let service: { create: ReturnType<typeof vi.fn>; update: ReturnType<typeof vi.fn>; getById: ReturnType<typeof vi.fn> };
  let router: Router;

  function creer(id: string | null) {
    service = {
      create: vi.fn((s) => of({ id: 51, ...s })),
      update: vi.fn((i, s) => of({ id: i, ...s })),
      getById: vi.fn(() => of({ id: 5, nom: 'Hannibal', type: 'bureau-prive', capacite: 2, tarifHoraire: 12, equipements: ['Bureau', 'Wi-Fi'], actif: true, image: '/images/salles/hannibal.svg' })),
    };
    TestBed.configureTestingModule({
      imports: [SalleFormComponent],
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { paramMap: convertToParamMap(id ? { id } : {}) } } },
        { provide: SalleService, useValue: service },
      ],
    });
    router = TestBed.inject(Router);
    vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(SalleFormComponent);
    fixture.detectChanges();
    return fixture.componentInstance;
  }

  it('création : un formulaire invalide (nom vide, capacité 0, tarif 0) n\'envoie rien', () => {
    const c = creer(null);
    expect(c.modeModification).toBe(false);
    c.form.patchValue({ nom: '', capacite: 0, tarifHoraire: 0 });
    c.enregistrer();
    expect(service.create).not.toHaveBeenCalled();
    expect(c.form.controls.nom.invalid).toBe(true);
    expect(c.form.controls.capacite.invalid).toBe(true);
    expect(c.form.controls.tarifHoraire.invalid).toBe(true);
  });

  it('création : envoie la salle (équipements découpés, nombres convertis) puis retourne à la liste', () => {
    const c = creer(null);
    c.form.patchValue({ nom: '  Nouvelle salle ', type: 'salle-reunion', capacite: 10, tarifHoraire: 28, equipements: 'Wi-Fi, Projecteur , ,Tableau blanc', actif: true });
    c.enregistrer();

    expect(service.create).toHaveBeenCalledWith({
      nom: 'Nouvelle salle', type: 'salle-reunion', capacite: 10, tarifHoraire: 28,
      equipements: ['Wi-Fi', 'Projecteur', 'Tableau blanc'], actif: true, image: '/images/salles/defaut.svg',
      tarifSource: 'estime',
    });
    expect(router.navigate).toHaveBeenCalledWith(['/admin/salles']);
  });

  it('localisation : les champs renseignés sont envoyés, les champs vides sont omis', () => {
    const c = creer(null);
    c.form.patchValue({ nom: 'Salle Sfax', type: 'open-space', capacite: 6, tarifHoraire: 2, region: 'Sfax', ville: ' Sfax ',
      description: 'Un lieu calme', latitude: 34.74, longitude: 10.76, tarifSource: 'reel' });
    c.enregistrer();
    const corps = service.create.mock.calls.at(-1)![0];
    expect(corps).toMatchObject({ region: 'Sfax', ville: 'Sfax', description: 'Un lieu calme', latitude: 34.74, longitude: 10.76, tarifSource: 'reel' });
    expect(corps.adresse).toBeUndefined();
  });

  it('localisation : latitude hors limites refusée', () => {
    const c = creer(null);
    c.form.patchValue({ latitude: 120 });
    expect(c.form.controls.latitude.valid).toBe(false);
  });

  it('modification : charge la salle existante dans le formulaire et envoie un PUT', () => {
    const c = creer('5');
    expect(c.modeModification).toBe(true);
    expect(service.getById).toHaveBeenCalledWith(5);
    expect(c.form.getRawValue().nom).toBe('Hannibal');
    expect(c.form.getRawValue().equipements).toBe('Bureau, Wi-Fi');

    c.form.patchValue({ tarifHoraire: 15 });
    c.enregistrer();
    expect(service.update).toHaveBeenCalledWith(5, expect.objectContaining({ nom: 'Hannibal', tarifHoraire: 15 }));
    expect(service.create).not.toHaveBeenCalled();
  });
});
