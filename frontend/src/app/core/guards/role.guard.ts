import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { NotificationService } from '../services/notification.service';

/**
 * Protège les routes selon le rôle (data: { role: 'admin' } dans app.routes.ts).
 * Non connecté → /connexion ; connecté sans le bon rôle → /salles avec un message.
 */
export const roleGuard: CanActivateFn = (route, state) => {
  const auth = inject(AuthService);
  const router = inject(Router);
  const notifications = inject(NotificationService);

  if (!auth.estConnecte()) {
    return router.createUrlTree(['/connexion'], { queryParams: { redirect: state.url } });
  }
  const roleRequis = route.data['role'] as string | undefined;
  if (roleRequis && auth.utilisateur()?.role !== roleRequis) {
    notifications.erreur('Cette page est réservée aux administrateurs.');
    return router.createUrlTree(['/salles']);
  }
  return true;
};
