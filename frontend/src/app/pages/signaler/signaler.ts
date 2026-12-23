import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { httpErrorMessage } from '../../core/http-error';
import { IncidentMap, Position } from '../../incidents/incident-map';
import { IncidentType, TYPES_INCIDENT, graviteLabel } from '../../incidents/incident.model';
import { IncidentStore } from '../../incidents/incident.store';
import { keycloak } from '../../keycloak';

@Component({
  selector: 'app-signaler',
  imports: [FormsModule, RouterLink, IncidentMap],
  templateUrl: './signaler.html',
  styleUrl: './signaler.css',
})
export class Signaler {
  private readonly store = inject(IncidentStore);

  protected readonly types = TYPES_INCIDENT;
  protected readonly graviteLabel = graviteLabel;

  protected readonly type = signal<IncidentType>('ACCIDENT');
  protected readonly position = signal<Position>({ lat: 34.7406, lng: 10.7603 });
  protected description = '';
  protected gravite = 3;

  protected readonly saving = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal('');

  // Champ vidé : on garde la dernière position connue, le formulaire reste invalide
  protected setPosition(change: { lat?: number | null; lng?: number | null }): void {
    this.position.update((p) => ({ lat: change.lat ?? p.lat, lng: change.lng ?? p.lng }));
  }

  protected maPosition(): void {
    this.error.set('');
    if (!navigator.geolocation) {
      this.error.set('La géolocalisation n’est pas disponible sur ce navigateur.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => this.position.set({ lat: coords.latitude, lng: coords.longitude }),
      () => this.error.set('Position refusée ou indisponible. Placez l’incident sur la carte.'),
    );
  }

  protected envoyer(): void {
    const { lat, lng } = this.position();
    this.saving.set(true);
    this.success.set('');
    this.error.set('');
    this.store
      .create({
        type: this.type(),
        description: this.description.trim(),
        latitude: lat,
        longitude: lng,
        gravite: this.gravite,
        userId: keycloak.subject ?? null,
      })
      .subscribe({
        next: () => {
          this.success.set('Signalement enregistré, en attente de validation.');
          this.description = '';
          this.saving.set(false);
        },
        error: (err) => {
          this.error.set(httpErrorMessage(err));
          this.saving.set(false);
        },
      });
  }
}
