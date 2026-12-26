import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { IncidentMap, Position } from '../../incidents/incident-map';
import { LieuField } from '../../routes/lieu-field';
import { Lieu } from '../../routes/route.model';
import { PageTitre } from '../../shared/page-titre';
import {
  SosAlert,
  URGENCE_PRESETS,
  isSosOpen,
  sosErrorMessage,
  sosStatutBadge,
  sosStatutLabel,
} from '../../sos/sos.model';
import { SosStore } from '../../sos/sos.store';

@Component({
  selector: 'app-sos',
  imports: [DatePipe, FormsModule, IncidentMap, LieuField, PageTitre, RouterLink],
  templateUrl: './sos.html',
  styleUrl: './sos.css',
})
export class SosPage {
  protected readonly store = inject(SosStore);

  protected readonly presets = URGENCE_PRESETS;
  protected readonly sosStatutLabel = sosStatutLabel;
  protected readonly sosStatutBadge = sosStatutBadge;
  protected readonly isSosOpen = isSosOpen;

  protected readonly presetActif = signal(URGENCE_PRESETS[0].key);
  protected readonly position = signal<Position>({ lat: 36.8065, lng: 10.1815 });
  protected readonly lieuNom = signal('');
  protected message = URGENCE_PRESETS[0].message;

  protected readonly sending = signal(false);
  protected readonly busyId = signal<number | null>(null);
  protected readonly success = signal('');
  protected readonly error = signal('');
  protected readonly derniereAlerte = signal<SosAlert | null>(null);

  protected readonly alerteOuverte = computed(() => this.store.mesAlertesActives()[0] ?? null);
  protected readonly nbResolues = computed(
    () => this.store.mesAlertes().filter((a) => a.statut === 'RESOLUE').length,
  );

  constructor() {
    this.store.load();
  }

  protected choisirPreset(key: string): void {
    this.presetActif.set(key);
    const found = this.presets.find((p) => p.key === key);
    if (found) {
      this.message = found.message;
    }
  }

  protected choisirLieu(lieu: Lieu): void {
    this.lieuNom.set(lieu.nom);
    this.position.set({ lat: lieu.lat, lng: lieu.lng });
  }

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
      ({ coords }) => {
        this.position.set({
          lat: Number(coords.latitude.toFixed(6)),
          lng: Number(coords.longitude.toFixed(6)),
        });
      },
      () => this.error.set('Position refusée ou indisponible. Cliquez directement sur la carte.'),
    );
  }

  protected declencher(): void {
    if (this.sending()) return;
    const { lat, lng } = this.position();
    this.sending.set(true);
    this.success.set('');
    this.error.set('');

    this.store
      .trigger({
        latitude: lat,
        longitude: lng,
        message: this.message.trim() || 'Alerte SOS d’urgence déclenchée !',
      })
      .subscribe({
        next: (created) => {
          this.derniereAlerte.set(created);
          const nbContacts = created.notifiedContacts?.length ?? this.store.contacts().length;
          const source =
            created.contactsSource === 'MS1_USER_SERVICE'
              ? 'MS1 (User Service)'
              : 'cache local de secours';
          this.success.set(
            `Alerte SOS #${created.id} déclenchée ! ${nbContacts} contact(s) d’urgence prévenu(s) via ${source}.`,
          );
          this.sending.set(false);
        },
        error: (err) => {
          this.error.set(sosErrorMessage(err));
          this.sending.set(false);
        },
      });
  }

  protected mettreAJourPosition(alerte: SosAlert): void {
    if (this.busyId() !== null) return;
    const { lat, lng } = this.position();
    this.busyId.set(alerte.id);
    this.error.set('');
    this.success.set('');

    this.store.updateLocation(alerte.id, { latitude: lat, longitude: lng }).subscribe({
      next: () => {
        this.success.set(
          `Position GPS de l’alerte #${alerte.id} mise à jour (${lat.toFixed(4)}, ${lng.toFixed(4)}).`,
        );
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
