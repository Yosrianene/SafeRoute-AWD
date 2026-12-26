import { DatePipe } from '@angular/common';
import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { httpErrorMessage } from '../../core/http-error';
import { isAdmin } from '../../keycloak';
import { Notification } from '../../notifications/notification.model';
import { NotificationStore } from '../../notifications/notification.store';
import { PageTitre } from '../../shared/page-titre';
import { ZoneApi } from '../../zones/zone-api';
import { ZoneMap } from '../../zones/zone-map';
import {
  NIVEAUX_RISQUE,
  NiveauRisque,
  PointChaleur,
  ScorePoint,
  Zone,
} from '../../zones/zone.model';
import { ZoneStore } from '../../zones/zone.store';

type Filtre = 'TOUTES' | NiveauRisque;

@Component({
  selector: 'app-zones',
  imports: [DatePipe, PageTitre, RouterLink, ZoneMap],
  templateUrl: './zones.html',
  styleUrl: './zones.css',
})
export class Zones {
  private readonly api = inject(ZoneApi);
  protected readonly store = inject(ZoneStore);
  protected readonly alertes = inject(NotificationStore);
  private readonly carte = viewChild.required(ZoneMap);
  private readonly blocCarte = viewChild.required<ElementRef<HTMLElement>>('blocCarte');

  protected readonly admin = isAdmin();
  protected readonly niveaux = NIVEAUX_RISQUE;
  protected readonly filtres: { key: Filtre; label: string }[] = [
    { key: 'TOUTES', label: 'Toutes' },
    { key: 'ELEVE', label: 'Risque élevé' },
    { key: 'MOYEN', label: 'Risque moyen' },
    { key: 'FAIBLE', label: 'Risque faible' },
  ];

  protected readonly filtre = signal<Filtre>('TOUTES');
  protected readonly affichees = computed(() =>
    this.store.zones().filter((z) => this.correspond(z, this.filtre())),
  );
  protected readonly incidents = computed(() =>
    this.store.zones().reduce((total, z) => total + z.incidentCount, 0),
  );

  protected readonly chaleurActive = signal(false);
  protected readonly chaleur = signal<PointChaleur[]>([]);
  protected readonly score = signal<ScorePoint | null>(null);

  protected readonly busy = signal(false);
  protected readonly error = signal('');
  protected readonly success = signal('');

  constructor() {
    this.store.load();
    this.alertes.load();
  }

  protected compte(filtre: Filtre): number {
    return this.store.zones().filter((z) => this.correspond(z, filtre)).length;
  }

  protected actualiser(): void {
    this.error.set('');
    this.success.set('');
    this.store.load();
    this.alertes.load();
    if (this.chaleurActive()) this.chargerChaleur();
  }

  protected basculerChaleur(): void {
    this.chaleurActive.update((active) => !active);
    if (this.chaleurActive()) this.chargerChaleur();
    else this.chaleur.set([]);
  }

  protected scorer({ lat, lng }: { lat: number; lng: number }): void {
    this.error.set('');
    this.api.score(lat, lng).subscribe({
      next: (score) => this.score.set(score),
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  protected voir(zone: Zone): void {
    this.blocCarte().nativeElement.scrollIntoView?.({ behavior: 'smooth', block: 'center' });
    this.carte().montrer(zone);
  }

  protected suivre(zone: Zone): void {
    this.error.set('');
    this.alertes.basculer(zone.id).subscribe({
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  protected lue(alerte: Notification): void {
    this.error.set('');
    this.alertes.lire(alerte.id).subscribe({
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  protected recalculer(): void {
    this.busy.set(true);
    this.error.set('');
    this.success.set('');
    this.store.recalculer().subscribe({
      next: (r) => {
        this.busy.set(false);
        this.success.set(
          `Recalcul terminé : ${r.zones} zone(s) à partir de ${r.incidentsUsed} incident(s)` +
            (r.ms2Synced ? '.' : ' (service des incidents injoignable, données locales).'),
        );
        if (this.chaleurActive()) this.chargerChaleur();
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(httpErrorMessage(err));
      },
    });
  }

  private chargerChaleur(): void {
    this.api.chaleur().subscribe({
      next: (points) => this.chaleur.set(this.chaleurActive() ? points : []),
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  private correspond(zone: Zone, filtre: Filtre): boolean {
    return filtre === 'TOUTES' || zone.level === filtre;
  }
}
