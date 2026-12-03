import { AbstractControl, ValidationErrors, Validators } from '@angular/forms';

/**
 * Comme Validators.email, mais ignore les espaces au début et à la fin
 * (fréquents avec la saisie automatique des téléphones). Le composant retire ensuite ces espaces à l'envoi.
 */
export function emailTolerant(control: AbstractControl): ValidationErrors | null {
  return Validators.email({ value: String(control.value ?? '').trim() } as AbstractControl);
}
