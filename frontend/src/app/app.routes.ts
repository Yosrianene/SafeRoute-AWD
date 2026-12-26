import { ResolveFn, Routes } from '@angular/router';
import { authGuard } from './auth-guard';
import { findOtherService } from './core/other-services';
import { AdminUsers } from './pages/admin-users/admin-users';
import { Contacts } from './pages/contacts/contacts';
import { Login } from './pages/login/login';
import { Placeholder } from './pages/placeholder/placeholder';
import { Profile } from './pages/profile/profile';
import { Shell } from './pages/shell/shell';

// Titre de /app/soon : le nom du service choisi dans le menu
const soonTitle: ResolveFn<string> = (route) =>
  findOtherService(route.queryParamMap.get('service'))?.label ?? 'Bientôt disponible';

// "title" est le titre de l'onglet du navigateur
export const routes: Routes = [
  // Pages publiques (thème sombre), chargées à la demande
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./public/home/home').then((m) => m.Home),
    title: 'SafeRoute - Voyagez en sécurité',
  },
  {
    path: 'contact',
    loadComponent: () => import('./public/contact/contact').then((m) => m.ContactPage),
    title: 'Contact - SafeRoute',
  },
  { path: 'login', component: Login, title: 'SafeRoute' },
  {
    path: 'app',
    component: Shell,
    canActivate: [authGuard],
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'dashboard' },
      // Chargé à la demande à cause de la carte Leaflet
      {
        path: 'dashboard',
        loadComponent: () => import('./pages/dashboard/dashboard').then((m) => m.Dashboard),
        title: 'Tableau de bord',
      },
      { path: 'profile', component: Profile, title: 'Mon profil' },
      { path: 'contacts', component: Contacts, title: 'Mes contacts d’urgence' },
      { path: 'users', component: AdminUsers, title: 'Gestion des utilisateurs' },
      // Incidents (MS2), chargés à la demande à cause de la carte Leaflet
      {
        path: 'incidents',
        loadComponent: () => import('./pages/incidents/incidents').then((m) => m.Incidents),
        title: 'Signalements',
      },
      {
        path: 'signaler',
        loadComponent: () => import('./pages/signaler/signaler').then((m) => m.Signaler),
        title: 'Signaler un incident',
      },
      {
        path: 'moderation',
        loadComponent: () => import('./pages/moderation/moderation').then((m) => m.Moderation),
        title: 'Modération des signalements',
      },
      // Zones à risque (MS5)
      {
        path: 'zones',
        loadComponent: () => import('./pages/zones/zones').then((m) => m.Zones),
        title: 'Zones à risque',
      },
      // Notifications (MS7)
      {
        path: 'notifications',
        loadComponent: () =>
          import('./pages/notifications/notifications').then((m) => m.Notifications),
        title: 'Notifications',
      },
      // Itinéraires (MS3)
      {
        path: 'itineraires',
        loadComponent: () => import('./pages/itineraires/itineraires').then((m) => m.Itineraires),
        title: 'Itinéraires',
      },
      {
        path: 'favoris',
        loadComponent: () => import('./pages/favoris/favoris').then((m) => m.Favoris),
        title: 'Mes favoris',
      },
      {
        path: 'historique',
        loadComponent: () => import('./pages/historique/historique').then((m) => m.Historique),
        title: 'Historique des trajets',
      },
      {
        path: 'itineraires-citoyens',
        loadComponent: () =>
          import('./pages/admin-itineraires/admin-itineraires').then((m) => m.AdminItineraires),
        title: 'Itinéraires des citoyens',
      },
      // Avis citoyens (MS6)
      {
        path: 'avis',
        loadComponent: () => import('./pages/avis/avis').then((m) => m.AvisListe),
        title: 'Avis citoyens',
      },
      {
        path: 'avis/statistiques',
        loadComponent: () =>
          import('./pages/avis-stats/avis-stats').then((m) => m.AvisStatistiques),
        title: 'Statistiques des avis',
      },
      {
        path: 'avis/:id/modifier',
        loadComponent: () => import('./pages/avis-form/avis-form').then((m) => m.AvisFormulaire),
        title: 'Modifier un avis',
      },
      {
        path: 'donner-un-avis',
        loadComponent: () => import('./pages/avis-form/avis-form').then((m) => m.AvisFormulaire),
        title: 'Donner un avis',
      },
      // SOS & Urgences (MS4)
      {
        path: 'sos',
        loadComponent: () => import('./pages/sos/sos').then((m) => m.SosPage),
        title: 'SOS & Urgences',
      },
      {
        path: 'admin-sos',
        loadComponent: () => import('./pages/admin-sos/admin-sos').then((m) => m.AdminSos),
        title: 'Supervision SOS',
      },
      {
        path: 'soon',
        component: Placeholder,
        title: soonTitle,
        // recalcule le titre quand seul ?service= change
        runGuardsAndResolvers: 'paramsOrQueryParamsChange',
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
