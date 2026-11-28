import { Routes } from '@angular/router';
import { DashboardComponent } from './pages/dashboard.component';
import { SignalementsComponent } from './pages/signalements.component';
import { SignalerComponent } from './pages/signaler.component';
import { ModerationComponent } from './pages/moderation.component';

export const routes: Routes = [
  { path: '', redirectTo: 'tableau-de-bord', pathMatch: 'full' },
  { path: 'tableau-de-bord', component: DashboardComponent },
  { path: 'signalements', component: SignalementsComponent },
  { path: 'signaler', component: SignalerComponent },
  { path: 'moderation', component: ModerationComponent },
  { path: '**', redirectTo: 'tableau-de-bord' }
];
