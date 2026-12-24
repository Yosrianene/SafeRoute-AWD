import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { httpErrorMessage } from '../../core/http-error';
import { IncidentApi } from '../../incidents/incident-api';
import { IncidentMap } from '../../incidents/incident-map';
import {
  Incident,
  IncidentStatus,
  STATUTS,
  graviteBadge,
  graviteLabel,
  typeLabel,
} from '../../incidents/incident.model';
import { IncidentStore } from '../../incidents/incident.store';
import { Icon } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';

type Filtre = 'TOUS' | IncidentStatus;

@Component({
  selector: 'app-incidents',
  imports: [DatePipe, FormsModule, Icon, IncidentMap, PageTitre, RouterLink],
  templateUrl: './incidents.html',
  styleUrl: './incidents.css',
})
export class Incidents {
  private readonly api = inject(IncidentApi);
  protected readonly store = inject(IncidentStore);

  protected readonly statuts = STATUTS;
  protected readonly typeLabel = typeLabel;
  protected readonly graviteLabel = graviteLabel;
  protected readonly graviteBadge = graviteBadge;

  protected readonly filtres: { key: Filtre; label: string }[] = [
    { key: 'TOUS', label: 'Tous' },
    { key: 'EN_ATTENTE', label: 'En attente' },
    { key: 'VALIDE', label: 'Validés' },
    { key: 'REJETE', label: 'Rejetés' },
  ];

  protected readonly filtre = signal<Filtre>('TOUS');
  protected readonly recherche = signal('');
  // null = pas de recherche par proximité en cours
  protected readonly proximite = signal<Incident[] | null>(null);
  protected readonly error = signal('');

  protected lat = 34.7406;
  protected lng = 10.7603;
  protected rayon = 5;

  private readonly base = computed(() => this.proximite() ?? this.store.incidents());

  protected readonly affiches = computed(() => {
    const texte = this.recherche().trim().toLowerCase();
    const filtre = this.filtre();
    return this.base().filter(
      (i) =>
        (filtre === 'TOUS' || i.status === filtre) &&
        `${typeLabel(i.type)} ${i.description ?? ''}`.toLowerCase().includes(texte),
    );
  });

  constructor() {
    this.store.load();
  }

  protected compte(filtre: Filtre): number {
    return this.base().filter((i) => filtre === 'TOUS' || i.status === filtre).length;
  }

  protected chercherProximite(): void {
    this.error.set('');
    this.api.nearby(this.lat, this.lng, this.rayon).subscribe({
      next: (incidents) => this.proximite.set(incidents),
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  protected toutAfficher(): void {
    this.proximite.set(null);
    this.error.set('');
    this.store.load();
  }
}
