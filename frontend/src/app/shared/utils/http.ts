import { HttpParams } from '@angular/common/http';

/** Construit des HttpParams en ignorant les valeurs vides (undefined, null, ''). */
export function versParams(obj: Record<string, string | number | null | undefined>): HttpParams {
  let params = new HttpParams();
  for (const [cle, valeur] of Object.entries(obj)) {
    if (valeur !== undefined && valeur !== null && valeur !== '') {
      params = params.set(cle, String(valeur));
    }
  }
  return params;
}