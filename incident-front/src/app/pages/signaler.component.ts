import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IncidentType, TYPES_INCIDENT, niveauGravite } from '../incidents/incident.model';
import { IncidentMapComponent, Position } from '../incidents/incident-map.component';
import { IncidentStore } from '../incidents/incident.store';

// Compte de démonstration : l'identifiant viendra du JWT Keycloak plus tard.
const UTILISATEUR_COURANT = 'user-mahdi';

@Component({
  selector: 'app-signaler',
  imports: [FormsModule, RouterLink, IncidentMapComponent],
  template: `
    <h2 class="page-title">Signaler un incident</h2>
    <p class="subtitle">Décris ce que tu as vu et place l'incident sur la carte. Un administrateur le validera avant sa publication.</p>

    <div class="form-grid">
      <form #f="ngForm" class="card form" (ngSubmit)="envoyer()">
        <span class="field-label">Type d'incident</span>
        <div class="type-tiles">
          @for (t of types; track t.key) {
            <button type="button" class="tile" [class.on]="model.type === t.key" (click)="model.type = t.key">
              <span class="tile-ic">{{ t.icone }}</span>{{ t.label }}
            </button>
          }
        </div>

        <label>Description
          <textarea name="description" rows="3" required minlength="5" maxlength="255"
                    placeholder="Ex. : lampadaire éteint depuis plusieurs jours sur l'avenue…"
                    [(ngModel)]="model.description"></textarea>
        </label>

        <label>Gravité : <strong>{{ niveau(model.gravite).libelle }}</strong> ({{ model.gravite }}/5)
          <input type="range" name="gravite" min="1" max="5" step="1" [(ngModel)]="model.gravite">
        </label>

        <div class="row">
          <label>Latitude
            <input type="number" step="any" name="latitude" required min="-90" max="90"
                   [ngModel]="position().lat" (ngModelChange)="majLat($event)">
          </label>
          <label>Longitude
            <input type="number" step="any" name="longitude" required min="-180" max="180"
                   [ngModel]="position().lng" (ngModelChange)="majLng($event)">
          </label>
          <button type="button" class="btn btn-outline" (click)="maPosition()">Ma position</button>
        </div>
        <p class="hint">Clique sur la carte pour placer l'incident, ou utilise « Ma position ».</p>

        <button type="submit" class="btn btn-green" [disabled]="f.invalid || envoi()">Envoyer le signalement</button>

        @if (succes()) {
          <div class="alert ok">{{ succes() }} <a routerLink="/signalements">Voir les signalements</a></div>
        }
        @if (erreur()) { <div class="alert error">{{ erreur() }}</div> }
        <p class="hint">Signalé en tant que Mahdi (compte de démonstration).</p>
      </form>

      <div class="card map-card">
        <div class="map-box tall">
          <app-incident-map [selectable]="true" [picked]="position()" [incidents]="store.incidents()"
                            (positionChoisie)="position.set($event)" />
        </div>
      </div>
    </div>
  `
})
export class SignalerComponent {
  store = inject(IncidentStore);
  types = TYPES_INCIDENT;
  niveau = niveauGravite;

  model = { type: 'ACCIDENT' as IncidentType, description: '', gravite: 3 };
  position = signal<Position>({ lat: 34.7406, lng: 10.7603 });

  envoi = signal(false);
  succes = signal('');
  erreur = signal('');

  majLat(v: number | null) {
    if (v !== null) this.position.update(p => ({ ...p, lat: v }));
  }

  majLng(v: number | null) {
    if (v !== null) this.position.update(p => ({ ...p, lng: v }));
  }

  maPosition() {
    if (!navigator.geolocation) {
      this.erreur.set('La géolocalisation n\u2019est pas disponible sur ce navigateur.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      pos => this.position.set({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
      () => this.erreur.set('Position refusée ou indisponible. Place l\u2019incident sur la carte.')
    );
  }

  envoyer() {
    const p = this.position();
    this.envoi.set(true);
    this.succes.set('');
    this.erreur.set('');
    this.store.creer({
      type: this.model.type,
      description: this.model.description.trim(),
      latitude: p.lat,
      longitude: p.lng,
      gravite: this.model.gravite,
      userId: UTILISATEUR_COURANT
    }).subscribe({
      next: cree => {
        this.succes.set(`Incident #${cree.id} enregistré (en attente de validation).`);
        this.model.description = '';
        this.envoi.set(false);
      },
      error: () => {
        this.erreur.set('Envoi impossible. Vérifie les champs et que le service est démarré.');
        this.envoi.set(false);
      }
    });
  }
}
