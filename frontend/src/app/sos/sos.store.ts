import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, tap } from 'rxjs';
import { isAdmin } from '../keycloak';
import { SosApi } from './sos-api';
import {
  CreateSosRequest,
  SosAlert,
  SosEmergencyContact,
  UpdateLocationRequest,
  isSosOpen,
  sosErrorMessage,
} from './sos.model';

/** État partagé des alertes SOS (MS4) : citoyen + supervision admin. */
@Injectable({ providedIn: 'root' })
export class SosStore {
  private readonly api = inject(SosApi);

  readonly mesAlertes = signal<SosAlert[]>([]);
  readonly toutesAlertes = signal<SosAlert[]>([]);
  readonly contacts = signal<SosEmergencyContact[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly charge = signal(false);

  readonly mesAlertesActives = computed(() =>
    this.mesAlertes().filter((a) => isSosOpen(a.statut)),
  );

  readonly alertesActivesAdmin = computed(() =>
    this.toutesAlertes().filter((a) => isSosOpen(a.statut)),
  );

  load(): void {
    this.loading.set(true);
    this.api.myAlerts().subscribe({
      next: (list) => {
        this.mesAlertes.set(list);
        this.error.set('');
        this.charge.set(true);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(sosErrorMessage(err));
        this.loading.set(false);
      },
    });

    this.api.emergencyContacts().subscribe({
      next: (list) => this.contacts.set(list),
      error: () => {
        // Non bloquant : l'alerte SOS fonctionne même si la liste de contacts n'est pas encore chargée
      },
    });

    if (isAdmin()) {
      this.loadAdmin();
    }
  }

  loadAdmin(): void {
    this.api.allAlertsAdmin().subscribe({
      next: (list) => {
        this.toutesAlertes.set(list);
        this.charge.set(true);
      },
      error: () => {
        // Repli sur /active si /admin/all n'est pas autorisé
        this.api.activeAlerts().subscribe({
          next: (list) => this.toutesAlertes.set(list),
          error: () => {},
        });
      },
    });
  }

  trigger(body: CreateSosRequest): Observable<SosAlert> {
    return this.api.trigger(body).pipe(tap(() => this.load()));
  }

  updateLocation(id: number, body: UpdateLocationRequest): Observable<SosAlert> {
    return this.api.updateLocation(id, body).pipe(tap(() => this.load()));
  }

  cancel(id: number): Observable<SosAlert> {
    return this.api.cancel(id).pipe(tap(() => this.load()));
  }

  resolve(id: number): Observable<SosAlert> {
    return this.api.resolve(id).pipe(tap(() => this.load()));
  }
}
