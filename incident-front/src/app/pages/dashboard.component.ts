import { Component, computed, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { IncidentStore } from '../incidents/incident.store';
import { IncidentMapComponent } from '../incidents/incident-map.component';
import { infoType, niveauGravite } from '../incidents/incident.model';

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, DatePipe, IncidentMapComponent],
  template: `
    <h2 class="page-title">Bonjour, Mahdi ! 👋</h2>
    <p class="subtitle">Voici un aperçu des signalements d'incidents sur la plateforme aujourd'hui.</p>

    @if (store.erreur()) { <div class="alert error">{{ store.erreur() }}</div> }

    <section class="kpis">
      <div class="kpi">
        <div class="kpi-ic blue">📋</div>
        <div><span class="kpi-label">Signalements</span><strong class="kpi-value">{{ store.total() }}</strong><span class="kpi-sub green">Tous statuts confondus</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-ic orange">⏳</div>
        <div><span class="kpi-label">En attente</span><strong class="kpi-value">{{ store.enAttente().length }}</strong><span class="kpi-sub orange">À modérer</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-ic green">✅</div>
        <div><span class="kpi-label">Validés</span><strong class="kpi-value">{{ store.valides().length }}</strong><span class="kpi-sub green">Utilisés pour les zones à risque</span></div>
      </div>
      <div class="kpi">
        <div class="kpi-ic red">🚫</div>
        <div><span class="kpi-label">Rejetés</span><strong class="kpi-value">{{ store.rejetes().length }}</strong><span class="kpi-sub red">Écartés par l'administrateur</span></div>
      </div>
    </section>

    <section class="grid-main">
      <div class="card map-card">
        <div class="card-head">
          <h3>Carte des incidents</h3>
          <div class="legend-inline">
            <span><i class="dot" style="background:#f59e0b"></i>En attente</span>
            <span><i class="dot" style="background:#10b981"></i>Validé</span>
            <span><i class="dot" style="background:#ef4444"></i>Rejeté</span>
          </div>
        </div>
        <div class="map-box"><app-incident-map [incidents]="store.incidents()" /></div>
      </div>

      <aside class="card side">
        <h3>Actions rapides</h3>
        <a class="btn btn-green block" routerLink="/signaler">Signaler un incident →</a>
        <a class="btn btn-outline block" routerLink="/moderation">Modérer ({{ store.enAttente().length }} en attente)</a>
        <a class="btn btn-outline block" routerLink="/signalements">Voir tous les signalements</a>
        <p class="hint">Un signalement reste « En attente » jusqu'à sa validation par un administrateur. Seuls les incidents validés alimentent le calcul des zones à risque.</p>
      </aside>
    </section>

    <section class="grid-bottom">
      <div class="card">
        <div class="card-head"><h3>Incidents récents</h3><a routerLink="/signalements" class="link">Voir tout ›</a></div>
        @for (i of store.recents(); track i.id) {
          <div class="row-item">
            <div class="row-ic" [style.background]="infoType(i.type).couleur + '22'">{{ infoType(i.type).icone }}</div>
            <div class="row-main"><strong>{{ infoType(i.type).label }}</strong><small>{{ i.description }}</small></div>
            <div class="row-end">
              <span [class]="'level ' + niveau(i.gravite).classe">{{ niveau(i.gravite).libelle }}</span>
              <small>{{ i.date | date: 'dd/MM HH:mm' }}</small>
            </div>
          </div>
        } @empty {
          <p class="empty">Aucun signalement pour le moment. Signale le premier incident.</p>
        }
      </div>

      <div class="card">
        <div class="card-head"><h3>Activité communautaire</h3></div>
        <div class="donut-wrap">
          <div class="donut" [style.background]="donut()">
            <div class="donut-hole"><strong>{{ store.total() }}</strong><small>Signalements</small></div>
          </div>
          <div class="legend">
            @for (t of store.parType(); track t.key) {
              <div class="legend-row"><i class="dot" [style.background]="t.couleur"></i>{{ t.label }}<strong>{{ t.pct }}%</strong></div>
            }
          </div>
        </div>
      </div>
    </section>
  `
})
export class DashboardComponent {
  store = inject(IncidentStore);
  infoType = infoType;
  niveau = niveauGravite;

  donut = computed(() => {
    const total = this.store.total();
    if (!total) return 'conic-gradient(#e5e7eb 0% 100%)';
    let cumul = 0;
    const parts = this.store.parType().map(t => {
      const debut = cumul;
      cumul += (t.count / total) * 100;
      return `${t.couleur} ${debut}% ${cumul}%`;
    });
    return `conic-gradient(${parts.join(', ')})`;
  });
}
