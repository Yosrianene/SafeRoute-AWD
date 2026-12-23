import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { httpErrorMessage } from '../core/http-error';
import { IncidentApi } from './incident-api';
import { Incident, IncidentRequest } from './incident.model';

/** État partagé par les pages d'incidents : une seule source de données. */
@Injectable({ providedIn: 'root' })
export class IncidentStore {
  private readonly api = inject(IncidentApi);

  readonly incidents = signal<Incident[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  readonly enAttente = computed(() => this.incidents().filter((i) => i.status === 'EN_ATTENTE'));
  readonly moderes = computed(() => this.incidents().filter((i) => i.status !== 'EN_ATTENTE'));

  load(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (incidents) => {
        this.incidents.set(incidents);
        this.error.set('');
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(httpErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  create(body: IncidentRequest): Observable<Incident> {
    return this.api.create(body).pipe(tap(() => this.load()));
  }

  validate(id: number): Observable<Incident> {
    return this.api.validate(id).pipe(tap(() => this.load()));
  }

  reject(id: number): Observable<Incident> {
    return this.api.reject(id).pipe(tap(() => this.load()));
  }

  delete(id: number): Observable<void> {
    return this.api.delete(id).pipe(tap(() => this.load()));
  }
}
