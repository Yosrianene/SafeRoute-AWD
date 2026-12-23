import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { IncidentMap } from '../../incidents/incident-map';
import { STATUTS, TYPES_INCIDENT, typeLabel } from '../../incidents/incident.model';
import { IncidentStore } from '../../incidents/incident.store';
import { isAdmin } from '../../keycloak';
import { Icon, IconName } from '../../shared/icon';

// Vue d'ensemble des incidents (MS2) : compteurs, carte, incidents récents, répartition par type.
// Identique pour le citoyen et l'administrateur, qui a en plus le lien vers la modération.
@Component({
  selector: 'app-incident-overview',
  imports: [DatePipe, RouterLink, Icon, IncidentMap],
  templateUrl: './incident-overview.html',
  styleUrl: './incident-overview.css',
})
export class IncidentOverview {
  protected readonly store = inject(IncidentStore);
  protected readonly admin = isAdmin();
  protected readonly statuts = STATUTS;
  protected readonly typeLabel = typeLabel;

  protected readonly compteurs = computed<{ label: string; icon: IconName; valeur: number }[]>(
    () => {
      const incidents = this.store.incidents();
      const parStatut = (status: string) => incidents.filter((i) => i.status === status).length;
      return [
        { label: 'Signalements', icon: 'flag', valeur: incidents.length },
        { label: 'En attente', icon: 'clock', valeur: parStatut('EN_ATTENTE') },
        { label: 'Validés', icon: 'shield', valeur: parStatut('VALIDE') },
        { label: 'Rejetés', icon: 'alert', valeur: parStatut('REJETE') },
      ];
    },
  );

  protected readonly recents = computed(() =>
    [...this.store.incidents()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 5),
  );

  protected readonly parType = computed(() => {
    const incidents = this.store.incidents();
    return TYPES_INCIDENT.map((type) => {
      const nombre = incidents.filter((i) => i.type === type.key).length;
      const pourcent = incidents.length ? Math.round((nombre * 100) / incidents.length) : 0;
      return { ...type, nombre, pourcent };
    });
  });

  constructor() {
    this.store.load();
  }
}
