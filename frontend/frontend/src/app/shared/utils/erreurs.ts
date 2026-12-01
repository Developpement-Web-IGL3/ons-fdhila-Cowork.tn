import { HttpErrorResponse } from '@angular/common/http';
import { ApiErreur } from '../models';

/**
 * Transforme une erreur HTTP en message lisible.
 *  - status 0 : l'API est injoignable (serveur arrêté, mauvais port ou blocage CORS)
 *  - sinon    : message renvoyé par l'API (400, 404, 409...)
 */
export function messageErreur(e: unknown, apiUrl = ''): string {
  if (e instanceof HttpErrorResponse) {
    if (e.status === 0) {
      return `Impossible de joindre l'API${apiUrl ? ' (' + apiUrl + ')' : ''}. Vérifiez que le backend est démarré (npm run dev dans le dossier backend).`;
    }
    const api = e.error as ApiErreur | null;
    if (api?.erreurs?.length) return api.erreurs.join(' · ');
    if (api?.message) return api.message;
    return `Erreur ${e.status} : ${e.statusText}`;
  }
  return 'Une erreur inattendue est survenue.';
}
