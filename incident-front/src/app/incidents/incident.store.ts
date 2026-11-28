import { Injectable, computed, inject, signal } from '@angular/core';
import { tap } from 'rxjs';
import { Incident, TYPES_INCIDENT } from './incident.model';
import { IncidentService } from './incident.service';

/** État partagé par toutes les pages : une seule source de données. */
@Injectable({ providedIn: 'root' })
export class IncidentStore {
  private api = inject(IncidentService);

  incidents = signal<Incident[]>([]);
  chargement = signal(false);
  erreur = signal('');
  enLigne = signal<boolean | null>(null);

  total = computed(() => this.incidents().length);
  enAttente = computed(() => this.incidents().filter(i => i.status === 'EN_ATTENTE'));
  valides = computed(() => this.incidents().filter(i => i.status === 'VALIDE'));
  rejetes = computed(() => this.incidents().filter(i => i.status === 'REJETE'));
  moderes = computed(() => this.incidents().filter(i => i.status !== 'EN_ATTENTE'));

  recents = computed(() =>
    [...this.incidents()]
      .sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''))
      .slice(0, 5)
  );

  parType = computed(() => {
    const total = this.total();
    return TYPES_INCIDENT.map(t => {
      const count = this.incidents().filter(i => i.type === t.key).length;
      return { ...t, count, pct: total ? Math.round((count * 100) / total) : 0 };
    });
  });

  charger() {
    this.chargement.set(true);
    this.api.getAll().subscribe({
      next: data => {
        this.incidents.set(data);
        this.erreur.set('');
        this.enLigne.set(true);
        this.chargement.set(false);
      },
      error: () => {
        this.erreur.set('Service injoignable. Vérifie que la Gateway et incident-service sont démarrés.');
        this.enLigne.set(false);
        this.chargement.set(false);
      }
    });
  }

  creer(incident: Incident) {
    return this.api.create(incident).pipe(tap(() => this.charger()));
  }

  valider(id: number) {
    return this.api.validate(id).pipe(tap(() => this.charger()));
  }

  rejeter(id: number) {
    return this.api.reject(id).pipe(tap(() => this.charger()));
  }

  supprimer(id: number) {
    return this.api.delete(id).pipe(tap(() => this.charger()));
  }
}
