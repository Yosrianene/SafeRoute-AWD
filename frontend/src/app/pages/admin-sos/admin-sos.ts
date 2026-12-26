import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { isAdmin } from '../../keycloak';
import { PageTitre } from '../../shared/page-titre';
import {
  SosAlert,
  isSosOpen,
  sosErrorMessage,
  sosStatutBadge,
  sosStatutLabel,
} from '../../sos/sos.model';
import { SosStore } from '../../sos/sos.store';
import { NIVEAUX_RISQUE, zoneAuPoint } from '../../zones/zone.model';
import { ZoneStore } from '../../zones/zone.store';

type FiltreSos = 'ACTIVES' | 'TOUTES' | 'RESOLUE' | 'ANNULEE';

@Component({
  selector: 'app-admin-sos',
  imports: [DatePipe, FormsModule, PageTitre],
  templateUrl: './admin-sos.html',
  styleUrl: './admin-sos.css',
})
export class AdminSos {
  protected readonly store = inject(SosStore);
  private readonly zoneStore = inject(ZoneStore);
  protected readonly admin = isAdmin();
  protected readonly niveauxZone = NIVEAUX_RISQUE;

  protected readonly sosStatutLabel = sosStatutLabel;
  protected readonly sosStatutBadge = sosStatutBadge;
  protected readonly isSosOpen = isSosOpen;

  protected readonly filtre = signal<FiltreSos>('ACTIVES');
  protected readonly recherche = signal('');
  protected readonly busyId = signal<number | null>(null);
  protected readonly success = signal('');
  protected readonly error = signal('');

  protected readonly filtres: { key: FiltreSos; label: string }[] = [
    { key: 'ACTIVES', label: 'Actives / En cours' },
    { key: 'TOUTES', label: 'Toutes' },
    { key: 'RESOLUE', label: 'Résolues' },
    { key: 'ANNULEE', label: 'Annulées' },
  ];

  protected readonly nbResolues = computed(
    () => this.store.toutesAlertes().filter((a) => a.statut === 'RESOLUE').length,
  );
  protected readonly nbAnnulees = computed(
    () => this.store.toutesAlertes().filter((a) => a.statut === 'ANNULEE').length,
  );

  protected readonly affiches = computed(() => {
    const f = this.filtre();
    const q = this.recherche().trim().toLowerCase();
    return this.store.toutesAlertes().filter((a) => {
      const okStatut =
        f === 'TOUTES' ? true : f === 'ACTIVES' ? isSosOpen(a.statut) : a.statut === f;
      if (!okStatut) return false;
      if (!q) return true;
      return (
        String(a.id).includes(q) ||
        (a.message || '').toLowerCase().includes(q) ||
        (a.keycloakId || '').toLowerCase().includes(q) ||
        String(a.userId).includes(q)
      );
    });
  });

  constructor() {
    if (this.admin) {
      this.store.loadAdmin();
      this.zoneStore.load();
    }
  }

  /** Zone à risque (MS5) où se trouve le citoyen, pour prévenir les secours. */
  protected zone(a: SosAlert) {
    return zoneAuPoint(this.zoneStore.zones(), { lat: a.latitude, lng: a.longitude });
  }

  protected compte(key: FiltreSos): number {
    const all = this.store.toutesAlertes();
    if (key === 'TOUTES') return all.length;
    if (key === 'ACTIVES') return all.filter((a) => isSosOpen(a.statut)).length;
    return all.filter((a) => a.statut === key).length;
  }

  protected resoudre(alerte: SosAlert): void {
    if (this.busyId() !== null) return;
    this.busyId.set(alerte.id);
    this.error.set('');
    this.success.set('');

    this.store.resolve(alerte.id).subscribe({
      next: () => {
        this.success.set(`Alerte SOS #${alerte.id} marquée comme RÉSOLUE.`);
        this.busyId.set(null);
      },
      error: (err) => {
        this.error.set(sosErrorMessage(err));
        this.busyId.set(null);
      },
    });
  }

  protected annuler(alerte: SosAlert): void {
    if (this.busyId() !== null) return;
    if (!confirm(`Annuler l’alerte SOS #${alerte.id} ?`)) return;
    this.busyId.set(alerte.id);
    this.error.set('');
    this.success.set('');

    this.store.cancel(alerte.id).subscribe({
      next: () => {
        this.success.set(`Alerte SOS #${alerte.id} annulée.`);
        this.busyId.set(null);
      },
      error: (err) => {
        this.error.set(sosErrorMessage(err));
        this.busyId.set(null);
      },
    });
  }
}
