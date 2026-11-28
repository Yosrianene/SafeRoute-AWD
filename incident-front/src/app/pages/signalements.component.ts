import { Component, computed, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Incident, IncidentStatus, infoType, libelleStatut, niveauGravite } from '../incidents/incident.model';
import { IncidentService } from '../incidents/incident.service';
import { IncidentStore } from '../incidents/incident.store';

type Filtre = 'TOUS' | IncidentStatus;

@Component({
  selector: 'app-signalements',
  imports: [FormsModule, DatePipe, RouterLink],
  template: `
    <div class="page-head">
      <div>
        <h2 class="page-title">Signalements d'incidents</h2>
        <p class="subtitle">Consulte les incidents signalés par les citoyens et leur état de modération.</p>
      </div>
      <div class="head-actions">
        <button class="btn btn-outline" type="button" (click)="toutAfficher()">Actualiser</button>
        <a class="btn btn-green" routerLink="/signaler">Signaler un incident</a>
      </div>
    </div>

    <div class="toolbar">
      <input class="search" type="search" placeholder="Rechercher par description, type ou utilisateur…"
             [ngModel]="recherche()" (ngModelChange)="recherche.set($event)">
      <div class="chips">
        @for (f of filtres; track f.key) {
          <button type="button" class="chip-btn" [class.on]="filtre() === f.key" (click)="filtre.set(f.key)">
            {{ f.label }} <span>{{ compte(f.key) }}</span>
          </button>
        }
      </div>
    </div>

    <div class="card prox">
      <strong>Autour d'un point</strong>
      <label>Latitude <input type="number" step="any" [(ngModel)]="lat"></label>
      <label>Longitude <input type="number" step="any" [(ngModel)]="lng"></label>
      <label>Rayon (km) <input type="number" step="any" min="0" [(ngModel)]="rayon"></label>
      <button class="btn btn-primary" type="button" (click)="chercherProximite()">Rechercher</button>
      @if (proximite() !== null) {
        <button class="btn btn-outline" type="button" (click)="toutAfficher()">Tout afficher</button>
      }
    </div>
    @if (erreurProx()) { <div class="alert error">{{ erreurProx() }}</div> }
    @if (proximite() !== null) {
      <p class="hint">{{ proximite()!.length }} incident(s) trouvé(s) dans un rayon de {{ rayon }} km.</p>
    }
    @if (store.erreur()) { <div class="alert error">{{ store.erreur() }}</div> }

    <div class="card table-card">
      <table>
        <thead>
          <tr><th>ID</th><th>Type</th><th>Description</th><th>Position</th><th>Gravité</th><th>Statut</th><th>Date</th></tr>
        </thead>
        <tbody>
          @for (i of affiches(); track i.id) {
            <tr>
              <td class="id">#{{ i.id }}</td>
              <td><strong>{{ infoType(i.type).icone }} {{ infoType(i.type).label }}</strong></td>
              <td>{{ i.description }}</td>
              <td><span class="pill">{{ i.latitude }}, {{ i.longitude }}</span></td>
              <td><span [class]="'level ' + niveau(i.gravite).classe">{{ niveau(i.gravite).libelle }}</span></td>
              <td><span [class]="'badge ' + i.status">{{ statut(i.status) }}</span></td>
              <td>{{ i.date | date: 'dd/MM/yyyy HH:mm' }}</td>
            </tr>
          } @empty {
            <tr><td colspan="7" class="empty">
              @if (store.chargement()) { Chargement… } @else { Aucun incident ne correspond à ces critères. }
            </td></tr>
          }
        </tbody>
      </table>
    </div>
  `
})
export class SignalementsComponent {
  store = inject(IncidentStore);
  private api = inject(IncidentService);

  infoType = infoType;
  niveau = niveauGravite;
  statut = libelleStatut;

  filtres: { key: Filtre; label: string }[] = [
    { key: 'TOUS', label: 'Tous' },
    { key: 'EN_ATTENTE', label: 'En attente' },
    { key: 'VALIDE', label: 'Validés' },
    { key: 'REJETE', label: 'Rejetés' }
  ];

  recherche = signal('');
  filtre = signal<Filtre>('TOUS');
  proximite = signal<Incident[] | null>(null);
  erreurProx = signal('');

  lat = 34.7406;
  lng = 10.7603;
  rayon = 5;

  affiches = computed(() => {
    const base = this.proximite() ?? this.store.incidents();
    const q = this.recherche().trim().toLowerCase();
    const f = this.filtre();
    return base.filter(i =>
      (f === 'TOUS' || i.status === f) &&
      (!q ||
        (i.description ?? '').toLowerCase().includes(q) ||
        infoType(i.type).label.toLowerCase().includes(q) ||
        (i.userId ?? '').toLowerCase().includes(q))
    );
  });

  compte(f: Filtre): number {
    return f === 'TOUS' ? this.store.total() : this.store.incidents().filter(i => i.status === f).length;
  }

  chercherProximite() {
    this.erreurProx.set('');
    this.api.nearby(this.lat, this.lng, this.rayon).subscribe({
      next: data => this.proximite.set(data),
      error: () => this.erreurProx.set('Recherche impossible. Vérifie les valeurs saisies.')
    });
  }

  toutAfficher() {
    this.proximite.set(null);
    this.erreurProx.set('');
    this.store.charger();
  }
}
