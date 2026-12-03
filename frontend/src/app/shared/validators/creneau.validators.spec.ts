import { FormControl, FormGroup } from '@angular/forms';
import { creneauLibre, dateNonPassee, dureeMinimale, finApresDebut } from './creneau.validators';

const creneau = (heureDebut: string, heureFin: string) =>
  new FormGroup({ heureDebut: new FormControl(heureDebut), heureFin: new FormControl(heureFin) });

describe('validateurs de créneau', () => {
  it("finApresDebut refuse une fin antérieure ou égale au début", () => {
    expect(finApresDebut()(creneau('11:00', '09:00'))).toEqual({ finAvantDebut: true });
    expect(finApresDebut()(creneau('09:00', '09:00'))).toEqual({ finAvantDebut: true });
    expect(finApresDebut()(creneau('09:00', '11:00'))).toBeNull();
  });

  it('dureeMinimale refuse moins d\'une heure et accepte 1 h pile', () => {
    expect(dureeMinimale(60)(creneau('09:00', '09:30'))).toEqual({ dureeMinimale: { requis: 60, actuel: 30 } });
    expect(dureeMinimale(60)(creneau('09:00', '10:00'))).toBeNull();
  });

  it("dureeMinimale ne s'applique pas quand les heures sont incomplètes", () => {
    expect(dureeMinimale(60)(creneau('', '10:00'))).toBeNull();
  });

  it('creneauLibre détecte un chevauchement avec un créneau occupé', () => {
    const occupes = () => [{ reservationId: 1, heureDebut: '09:00', heureFin: '11:30' }];
    expect(creneauLibre(occupes)(creneau('10:00', '12:00'))).toEqual({ creneauOccupe: { debut: '09:00', fin: '11:30' } });
    expect(creneauLibre(occupes)(creneau('11:30', '13:00'))).toBeNull();   // bout à bout : autorisé
    expect(creneauLibre(occupes)(creneau('07:00', '09:00'))).toBeNull();
  });

  it('dateNonPassee refuse une date passée et accepte une date future', () => {
    expect(dateNonPassee()(new FormControl('2020-01-01'))).toEqual({ datePassee: true });
    expect(dateNonPassee()(new FormControl('2099-01-01'))).toBeNull();
    expect(dateNonPassee()(new FormControl(''))).toBeNull();
  });
});
