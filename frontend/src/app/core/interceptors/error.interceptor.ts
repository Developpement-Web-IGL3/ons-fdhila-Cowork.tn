import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { ApiErreur } from '../../shared/models';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

/**
 * Gestion centralisée des erreurs HTTP :
 *  - 401 (hors connexion) : session expirée → déconnexion et retour à la page de connexion ;
 *  - 403 : accès refusé ; 5xx : erreur serveur → message à l'écran (toast).
 * Les erreurs 400, 404 et 409 sont laissées aux composants (messages précis dans les formulaires).
 * L'erreur est toujours renvoyée pour que l'appelant puisse réagir.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notifications = inject(NotificationService);

  return next(req).pipe(
    catchError((e: HttpErrorResponse) => {
      const estConnexion = req.url.endsWith('/auth/login');

      if (e.status === 401 && !estConnexion) {
        auth.logout();
        notifications.erreur('Votre session a expiré. Veuillez vous reconnecter.');
        router.navigate(['/connexion'], { queryParams: { redirect: router.url } });
      } else if (e.status === 403) {
        notifications.erreur((e.error as ApiErreur | null)?.message ?? 'Accès refusé.');
      } else if (e.status >= 500) {
        notifications.erreur('Erreur du serveur. Veuillez réessayer dans un instant.');
      }
      return throwError(() => e);
    })
  );
};
