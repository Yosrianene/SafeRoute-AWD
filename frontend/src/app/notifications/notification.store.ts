import { Injectable, computed, inject, signal } from '@angular/core';
import { Observable, forkJoin, map, tap } from 'rxjs';
import { httpErrorMessage } from '../core/http-error';
import { NotificationApi } from './notification-api';
import { Abonnement, Notification } from './notification.model';

/** Notifications et zones suivies (MS7), partagées par le menu et les pages. */
@Injectable({ providedIn: 'root' })
export class NotificationStore {
  private readonly api = inject(NotificationApi);

  readonly notifications = signal<Notification[]>([]);
  readonly abonnements = signal<Abonnement[]>([]);
  readonly error = signal('');
  // true dès la première réponse de MS7 (état du service dans le menu)
  readonly charge = signal(false);

  readonly nonLues = computed(() => this.notifications().filter((n) => n.status === 'UNREAD'));
  /** Alertes non lues des zones suivies : niveau changé ou nouvel incident. */
  readonly alertesZones = computed(() =>
    this.nonLues().filter((n) => ['RISK_ZONE', 'INCIDENT_NEARBY'].includes(n.type)),
  );

  load(): void {
    forkJoin([this.api.list(), this.api.mesAbonnements()]).subscribe({
      next: ([notifications, abonnements]) => {
        this.notifications.set(notifications);
        this.abonnements.set(abonnements);
        this.error.set('');
        this.charge.set(true);
      },
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  lire(id: string): Observable<Notification> {
    return this.api.lire(id).pipe(tap((n) => this.remplacer(n)));
  }

  toutLire(): Observable<number> {
    return this.api.toutLire().pipe(tap(() => this.load()));
  }

  archiver(id: string): Observable<Notification> {
    return this.api.archiver(id).pipe(tap((n) => this.remplacer(n)));
  }

  supprimer(id: string): Observable<void> {
    return this.api
      .supprimer(id)
      .pipe(tap(() => this.notifications.update((l) => l.filter((n) => n.id !== id))));
  }

  suivie(zoneId: string): boolean {
    return this.abonnements().some((a) => a.zone === zoneId);
  }

  /** Suit la zone, ou arrête de la suivre. */
  basculer(zoneId: string): Observable<void> {
    const actuel = this.abonnements().find((a) => a.zone === zoneId);
    if (actuel) {
      return this.api
        .nePlusSuivre(actuel.id)
        .pipe(tap(() => this.abonnements.update((l) => l.filter((a) => a.id !== actuel.id))));
    }
    return this.api.suivre(zoneId).pipe(
      tap((nouveau) => this.abonnements.update((l) => [...l, nouveau])),
      map(() => undefined),
    );
  }

  private remplacer(n: Notification): void {
    this.notifications.update((l) => l.map((x) => (x.id === n.id ? n : x)));
  }
}
