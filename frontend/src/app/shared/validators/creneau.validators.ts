import { AbstractControl, ValidatorFn } from '@angular/forms';
import { CreneauOccupe } from '../models';
import { aujourdhui, enMinutes } from '../utils/time';

const RE_HEURE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** Lit heureDebut / heureFin d'un FormGroup. Retourne null si l'un des deux est vide ou invalide. */
function lireCreneau(group: AbstractControl): { debut: number; fin: number } | null {
  const debut = group.get('heureDebut')?.value as string;
  const fin = group.get('heureFin')?.value as string;
  if (!RE_HEURE.test(debut ?? '') || !RE_HEURE.test(fin ?? '')) return null;
  return { debut: enMinutes(debut), fin: enMinutes(fin) };
}

/** Contrôle (champ) : la date ne doit pas être dans le passé. */
export function dateNonPassee(): ValidatorFn {
  return control => {
    const valeur = control.value as string;
    if (!valeur) return null;                 // `required` s'en charge
    return valeur < aujourdhui() ? { datePassee: true } : null;
  };
}

/** Groupe : l'heure de fin doit être postérieure à l'heure de début. */
export function finApresDebut(): ValidatorFn {
  return group => {
    const c = lireCreneau(group);
    if (!c) return null;
    return c.fin > c.debut ? null : { finAvantDebut: true };
  };
}

/** Groupe : durée minimale (60 min par défaut). Ne s'applique que si fin > début. */
export function dureeMinimale(minMinutes = 60): ValidatorFn {
  return group => {
    const c = lireCreneau(group);
    if (!c || c.fin <= c.debut) return null;
    const duree = c.fin - c.debut;
    return duree >= minMinutes ? null : { dureeMinimale: { requis: minMinutes, actuel: duree } };
  };
}

/**
 * Groupe : le créneau ne doit pas chevaucher un créneau déjà occupé.
 * `occupes` est une fonction qui retourne la liste courante (elle lit un Signal),
 * ce qui permet au validateur de toujours voir les données à jour.
 * Chevauchement : début < fin_existante ET fin > début_existant.
 */
export function creneauLibre(occupes: () => CreneauOccupe[]): ValidatorFn {
  return group => {
    const c = lireCreneau(group);
    if (!c || c.fin <= c.debut) return null;
    const conflit = occupes().find(
      o => c.debut < enMinutes(o.heureFin) && c.fin > enMinutes(o.heureDebut)
    );
    return conflit ? { creneauOccupe: { debut: conflit.heureDebut, fin: conflit.heureFin } } : null;
  };
}