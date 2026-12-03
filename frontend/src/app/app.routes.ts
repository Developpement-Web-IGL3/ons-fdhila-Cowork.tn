import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  { path: '', redirectTo: 'salles', pathMatch: 'full' },

  // ---- Membre ----
  { path: 'salles', title: 'Salles · CoWorkTN',
    loadComponent: () => import('./features/salles/salle-list/salle-list.component').then(m => m.SalleListComponent) },
  { path: 'salles/:id', title: 'Détail de la salle · CoWorkTN',
    loadComponent: () => import('./features/salles/salle-detail/salle-detail.component').then(m => m.SalleDetailComponent) },
  { path: 'salles/:id/reserver', title: 'Réserver une salle · CoWorkTN', canActivate: [authGuard],
    loadComponent: () => import('./features/reservations/reservation-form/reservation-form.component').then(m => m.ReservationFormComponent) },

  { path: 'mes-reservations', title: 'Mes réservations · CoWorkTN', canActivate: [authGuard],
    loadComponent: () => import('./features/reservations/mes-reservations/mes-reservations.component').then(m => m.MesReservationsComponent) },
  // Modification : même formulaire, adapté à l'étape 6 (le paramètre est l'id de la RÉSERVATION)
  { path: 'mes-reservations/:reservationId/modifier', title: 'Modifier ma réservation · CoWorkTN', canActivate: [authGuard],
    loadComponent: () => import('./features/reservations/reservation-form/reservation-form.component').then(m => m.ReservationFormComponent) },

  { path: 'abonnements', title: 'Abonnements · CoWorkTN',
    loadComponent: () => import('./features/abonnements/abonnements-page/abonnements-page.component').then(m => m.AbonnementsPageComponent) },

  // ---- Authentification (bonus) ----
  { path: 'connexion', title: 'Connexion · CoWorkTN',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent) },

  { path: 'inscription', title: 'Créer un compte · CoWorkTN',
    loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent) },

  // ---- Administrateur ----
  { path: 'admin',
    canActivate: [roleGuard],
    data: { role: 'admin' },   // lu par roleGuard : seuls les administrateurs entrent
    loadChildren: () => import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES) },

  // ---- Page introuvable ----
  { path: '**', title: 'Page introuvable · CoWorkTN',
    loadComponent: () => import('./shared/components/not-found/not-found.component').then(m => m.NotFoundComponent) },
];