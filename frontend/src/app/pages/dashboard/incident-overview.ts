import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  TYPES_INCIDENT,
  graviteBadge,
  graviteLabel,
  typeLabel,
} from '../../incidents/incident.model';
import { IncidentStore } from '../../incidents/incident.store';
import { isAdmin } from '../../keycloak';

const COULEURS = ['#ef4444', '#f59e0b', '#3b82f6', '#10b981']; // même ordre que TYPES_INCIDENT
const SEMAINE_MS = 7 * 24 * 3600 * 1000;

// Incidents récents et activité communautaire (MS2), sous la carte du tableau de bord.
@Component({
  selector: 'app-incident-overview',
  imports: [DatePipe, RouterLink],
  templateUrl: './incident-overview.html',
  styleUrl: './incident-overview.css',
})
export class IncidentOverview {
  protected readonly store = inject(IncidentStore);
  protected readonly admin = isAdmin();
  protected readonly typeLabel = typeLabel;
  protected readonly graviteLabel = graviteLabel;
  protected readonly graviteBadge = graviteBadge;

  protected readonly semaine = signal(false);
  // Un signalement rejeté n'est pas un incident
  private readonly reels = computed(() =>
    this.store.incidents().filter((i) => i.status !== 'REJETE'),
  );

  protected readonly recents = computed(() =>
    [...this.reels()].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 4),
  );

  protected readonly periode = computed(() =>
    this.semaine()
      ? this.reels().filter((i) => Date.now() - Date.parse(i.date) < SEMAINE_MS)
      : this.reels(),
  );

  protected readonly parts = computed(() => {
    const total = this.periode().length;
    let debut = 0;
    return TYPES_INCIDENT.map((type, rang) => {
      const nombre = this.periode().filter((i) => i.type === type.key).length;
      const pourcent = total ? (nombre * 100) / total : 0;
      const part = { ...type, nombre, pourcent, debut, couleur: COULEURS[rang] };
      debut += pourcent;
      return part;
    });
  });

  constructor() {
    this.store.load();
  }
}
