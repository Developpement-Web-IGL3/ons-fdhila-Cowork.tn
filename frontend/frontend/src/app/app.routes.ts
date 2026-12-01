import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'salles', pathMatch: 'full' },

  // ---- Membre ----
  { path: 'salles', title: 'Salles · CoWorkTN',
    loadComponent: () => import('./features/salles/salle-list/salle-list.component').then(m => m.SalleListComponent) },
  { path: 'salles/:id', title: 'Détail de la salle · CoWorkTN',
    loadComponent: () => import('./features/salles/salle-detail/salle-detail.component').then(m => m.SalleDetailComponent) },
  { path: 'salles/:id/reserver', title: 'Réserver une salle · CoWorkTN',
    loadComponent: () => import('./features/reservations/reservation-form/reservation-form.component').then(m => m.ReservationFormComponent) },

  { path: 'mes-reservations', title: 'Mes réservations · CoWorkTN',
    loadComponent: () => import('./features/reservations/mes-reservations/mes-reservations.component').then(m => m.MesReservationsComponent) },
  // Modification : même formulaire, adapté à l'étape 6 (le paramètre est l'id de la RÉSERVATION)
  { path: 'mes-reservations/:reservationId/modifier', title: 'Modifier ma réservation · CoWorkTN',
    loadComponent: () => import('./features/reservations/reservation-form/reservation-form.component').then(m => m.ReservationFormComponent) },

  { path: 'abonnements', title: 'Abonnements · CoWorkTN',
    loadComponent: () => import('./features/abonnements/abonnements-page/abonnements-page.component').then(m => m.AbonnementsPageComponent) },

  // ---- Authentification (bonus) ----
  { path: 'connexion', title: 'Connexion · CoWorkTN',
    loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent) },

  // ---- Administrateur ----
  { path: 'admin',
    data: { role: 'admin' },   // lu par le guard de rôle à l'étape 11 : canActivate: [roleGuard]
    loadChildren: () => import('./features/admin/admin.routes').then(m => m.ADMIN_ROUTES) },

  // ---- Page introuvable ----
  { path: '**', title: 'Page introuvable · CoWorkTN',
    loadComponent: () => import('./shared/components/not-found/not-found.component').then(m => m.NotFoundComponent) },
];