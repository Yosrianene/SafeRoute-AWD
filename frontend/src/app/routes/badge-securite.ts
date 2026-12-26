import { Component, computed, inject, input } from '@angular/core';
import { IncidentStore } from '../incidents/incident.store';
import { Itinerary } from './route.model';
import { incidentsProches } from './securite';

/** Incidents validés autour du départ et de l'arrivée d'un trajet enregistré. */
@Component({
  selector: 'app-badge-securite',
  template: `
    <span [class]="nombre() ? 'badge badge-warning' : 'badge badge-success'" [title]="aide">
      @if (store.error()) {
        Sécurité inconnue
      } @else if (nombre(); as n) {
        ⚠️ {{ n }} {{ n > 1 ? 'incidents proches' : 'incident proche' }}
      } @else {
        🛡️ Aucun incident
      }
    </span>
  `,
})
export class BadgeSecurite {
  protected readonly store = inject(IncidentStore);
  readonly trajet = input.required<Itinerary>();
  protected readonly nombre = computed(() =>
    incidentsProches(this.trajet(), this.store.incidents()),
  );
  protected readonly aide = 'Incidents validés à moins de 1 km du départ ou de l’arrivée';
}
