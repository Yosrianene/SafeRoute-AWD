import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { httpErrorMessage } from '../core/http-error';
import { ZoneApi } from './zone-api';
import { Recalcul, Zone } from './zone.model';

/** Zones à risque partagées par le menu et la page : une seule source de données. */
@Injectable({ providedIn: 'root' })
export class ZoneStore {
  private readonly api = inject(ZoneApi);

  /** Triées par MS5, de la plus dangereuse à la plus sûre. */
  readonly zones = signal<Zone[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  // true dès la première réponse de MS5 (état du service dans le menu)
  readonly charge = signal(false);

  readonly elevees = computed(() => this.zones().filter((z) => z.level === 'ELEVE'));

  load(): void {
    this.loading.set(true);
    this.api.list().subscribe({
      next: (zones) => {
        this.zones.set(zones);
        this.error.set('');
        this.charge.set(true);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(httpErrorMessage(err));
        this.loading.set(false);
      },
    });
  }

  recalculer(): Observable<Recalcul> {
    return this.api.recalculer().pipe(tap(() => this.load()));
  }
}
