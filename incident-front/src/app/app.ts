import { Component, OnInit, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { IncidentStore } from './incidents/incident.store';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div class="brand">
          <div class="logo">🛡️</div>
          <div>
            <div class="brand-name">SafeRoute <span class="pro">PRO</span></div>
            <div class="brand-sub">Signalements &amp; Sécurité</div>
          </div>
        </div>

        <nav class="nav">
          <a class="nav-item" routerLink="/tableau-de-bord" routerLinkActive="active">
            <span class="ic">📊</span> Tableau de bord
          </a>
          <a class="nav-item" routerLink="/signalements" routerLinkActive="active">
            <span class="ic">📍</span> Signalements
            <span class="count blue">{{ store.total() }}</span>
          </a>
          <a class="nav-item" routerLink="/signaler" routerLinkActive="active">
            <span class="ic">➕</span> Signaler un incident
          </a>
          <a class="nav-item" routerLink="/moderation" routerLinkActive="active">
            <span class="ic">✅</span> Modération
            <span class="count orange">{{ store.enAttente().length }}</span>
          </a>
        </nav>

        <div class="nav-title">Autres services</div>
        <div class="nav-item disabled"><span class="ic">🧭</span> Itinéraires</div>
        <div class="nav-item disabled"><span class="ic">🆘</span> SOS &amp; Urgences</div>

        <div class="spacer"></div>

        <div class="status-box">
          <div class="status-row">
            <span class="dot" [class.off]="store.enLigne() === false"></span>
            Incident Service
            <em>{{ etat() }}</em>
          </div>
          <div class="status-hint">Appel via l'API Gateway</div>
        </div>

        <div class="user">
          <div class="avatar">M</div>
          <div><strong>Mahdi</strong><small>Citoyen</small></div>
        </div>
      </aside>

      <div class="content">
        <header class="topbar">
          <span class="chip" [class.off]="store.enLigne() === false">
            <span class="dot" [class.off]="store.enLigne() === false"></span>
            SafeRoute · {{ etat() }}
          </span>
          <a class="btn btn-primary" routerLink="/signaler">➕ Signaler un incident</a>
          <div class="user-chip">
            <div class="avatar sm">M</div>
            <div><strong>Mahdi</strong><small>Citoyen</small></div>
          </div>
        </header>
        <main class="page">
          <router-outlet />
        </main>
      </div>
    </div>
  `
})
export class App implements OnInit {
  store = inject(IncidentStore);

  etat = computed(() => {
    const e = this.store.enLigne();
    return e === null ? 'Vérification…' : e ? 'En ligne' : 'Hors ligne';
  });

  ngOnInit() {
    this.store.charger();
  }
}
