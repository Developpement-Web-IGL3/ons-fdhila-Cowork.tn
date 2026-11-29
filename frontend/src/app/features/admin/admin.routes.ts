import { Routes } from '@angular/router';
import { AdminLayoutComponent } from './admin-layout/admin-layout.component';

export const ADMIN_ROUTES: Routes = [
  {
    path: '',
    component: AdminLayoutComponent,
    children: [
      { path: '', redirectTo: 'salles', pathMatch: 'full' },

      // Salles
      { path: 'salles', title: 'Admin · Salles · CoWorkTN',
        loadComponent: () => import('./admin-salles/admin-salles.component').then(m => m.AdminSallesComponent) },
      { path: 'salles/nouveau', title: 'Nouvelle salle · CoWorkTN',
        loadComponent: () => import('./salle-form/salle-form.component').then(m => m.SalleFormComponent) },
      { path: 'salles/:id/modifier', title: 'Modifier une salle · CoWorkTN',
        loadComponent: () => import('./salle-form/salle-form.component').then(m => m.SalleFormComponent) },

      // Abonnements
      { path: 'abonnements', title: 'Admin · Abonnements · CoWorkTN',
        loadComponent: () => import('./admin-abonnements/admin-abonnements.component').then(m => m.AdminAbonnementsComponent) },
      { path: 'abonnements/nouveau', title: 'Nouvelle formule · CoWorkTN',
        loadComponent: () => import('./abonnement-form/abonnement-form.component').then(m => m.AbonnementFormComponent) },
      { path: 'abonnements/:id/modifier', title: 'Modifier une formule · CoWorkTN',
        loadComponent: () => import('./abonnement-form/abonnement-form.component').then(m => m.AbonnementFormComponent) },

      // Réservations
      { path: 'reservations', title: 'Admin · Réservations · CoWorkTN',
        loadComponent: () => import('./admin-reservations/admin-reservations.component').then(m => m.AdminReservationsComponent) },
    ],
  },
];