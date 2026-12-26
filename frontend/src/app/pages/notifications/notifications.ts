import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import {
  Notification,
  PRIORITES,
  StatutNotification,
  typeNotification,
} from '../../notifications/notification.model';
import { NotificationStore } from '../../notifications/notification.store';
import { Icon } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';
import { NIVEAUX_RISQUE, zoneTexte } from '../../zones/zone.model';
import { ZoneStore } from '../../zones/zone.store';

type Filtre = 'TOUTES' | StatutNotification;

/** Notifications de l'utilisateur et zones suivies (MS7). */
@Component({
  selector: 'app-notifications',
  imports: [DatePipe, FormsModule, Icon, PageTitre],
  templateUrl: './notifications.html',
  styleUrl: './notifications.css',
})
export class Notifications {
  protected readonly store = inject(NotificationStore);
  protected readonly zoneStore = inject(ZoneStore);

  protected readonly type = typeNotification;
  protected readonly priorites = PRIORITES;
  protected readonly niveaux = NIVEAUX_RISQUE;
  protected readonly zoneTexte = zoneTexte;
  protected readonly filtres: { key: Filtre; label: string }[] = [
    { key: 'TOUTES', label: 'Toutes' },
    { key: 'UNREAD', label: 'Non lues' },
    { key: 'READ', label: 'Lues' },
    { key: 'ARCHIVED', label: 'Archivées' },
  ];

  protected readonly filtre = signal<Filtre>('TOUTES');
  protected readonly affichees = computed(() => this.liste(this.filtre()));

  // zone est absente si elle n'a plus aucun incident validé
  protected readonly suivies = computed(() =>
    this.store.abonnements().map((abonnement) => ({
      abonnement,
      zone: this.zoneStore.zones().find((z) => z.id === abonnement.zone),
    })),
  );
  protected readonly aSuivre = computed(() =>
    this.zoneStore.zones().filter((z) => !this.store.suivie(z.id)),
  );
  protected zoneChoisie = '';

  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.actualiser();
  }

  protected actualiser(): void {
    this.error.set('');
    this.store.load();
    this.zoneStore.load();
  }

  protected compte(filtre: Filtre): number {
    return this.liste(filtre).length;
  }

  protected suivre(): void {
    this.executer(this.store.basculer(this.zoneChoisie));
    this.zoneChoisie = '';
  }

  protected supprimer(n: Notification): void {
    if (confirm(`Supprimer la notification « ${n.title} » ?`)) {
      this.executer(this.store.supprimer(n.id));
    }
  }

  protected executer(action: Observable<unknown>): void {
    this.busy.set(true);
    this.error.set('');
    action.subscribe({
      next: () => this.busy.set(false),
      error: (err) => {
        this.busy.set(false);
        this.error.set(httpErrorMessage(err));
      },
    });
  }

  private liste(filtre: Filtre): Notification[] {
    return this.store.notifications().filter((n) => filtre === 'TOUTES' || n.status === filtre);
  }
}
