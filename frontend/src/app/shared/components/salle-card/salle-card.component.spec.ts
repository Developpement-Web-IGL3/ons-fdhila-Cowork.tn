import { TestBed } from '@angular/core/testing';
import { SalleCardComponent } from './salle-card.component';
import { Salle } from '../../models';

const SALLE: Salle = {
  id: 1, nom: 'Atlas', type: 'salle-reunion', capacite: 8, tarifHoraire: 25,
  equipements: ['Projecteur', 'Wi-Fi'], actif: true,
};

describe('SalleCardComponent', () => {
  function creer() {
    const fixture = TestBed.createComponent(SalleCardComponent);
    fixture.componentRef.setInput('salle', SALLE);   // @Input obligatoire
    fixture.detectChanges();
    return fixture;
  }

  it('affiche le nom, le tarif formaté (pipe tnd) et les équipements', () => {
    const html = (creer().nativeElement as HTMLElement).textContent ?? '';
    expect(html).toContain('Atlas');
    expect(html).toContain('25,00 TND');
    expect(html).toContain('Projecteur');
    expect(html).toContain('Wi-Fi');
  });

  it("émet l'identifiant de la salle avec @Output (Détails et Réserver)", () => {
    const fixture = creer();
    const voir = vi.fn();
    const reserver = vi.fn();
    fixture.componentInstance.voir.subscribe(voir);
    fixture.componentInstance.reserver.subscribe(reserver);

    const boutons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    (Array.from(boutons).find(b => b.textContent?.includes('Détails')) as HTMLButtonElement).click();
    (Array.from(boutons).find(b => b.textContent?.includes('Réserver')) as HTMLButtonElement).click();

    expect(voir).toHaveBeenCalledWith(1);
    expect(reserver).toHaveBeenCalledWith(1);
  });
});
