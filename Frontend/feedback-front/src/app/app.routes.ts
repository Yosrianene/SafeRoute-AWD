import { Routes } from '@angular/router';
import { authGuard } from './core/auth.guard';
import { Layout } from './layout/layout';
import { Login } from './pages/login/login';
import { Dashboard } from './pages/dashboard/dashboard';
import { FeedbackList } from './pages/feedbacks/feedback-list';
import { FeedbackForm } from './pages/feedback-form/feedback-form';
import { StatsPage } from './pages/stats/stats';

export const routes: Routes = [
  { path: 'login', component: Login },
  {
    path: '', component: Layout, canActivate: [authGuard],
    children: [
      { path: '', component: Dashboard },
      { path: 'avis', component: FeedbackList },
      { path: 'avis/nouveau', component: FeedbackForm },
      { path: 'avis/:id/modifier', component: FeedbackForm },
      { path: 'statistiques', component: StatsPage },
    ],
  },
  { path: '**', redirectTo: '' },
];
