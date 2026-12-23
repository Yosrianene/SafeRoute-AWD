import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { RouteApi } from '../../routes/route-api';
import { RouteHistory, RouteStats } from '../../routes/route.model';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-historique',
  imports: [DatePipe, DecimalPipe, RouterLink, Icon],
  templateUrl: './historique.html',
})
export class Historique {
  private readonly api = inject(RouteApi);

  // null = pas encore chargé
  protected readonly trajets = signal<(RouteHistory & { nom: string })[] | null>(null);
  protected readonly stats = signal<RouteStats | null>(null);
  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected load(): void {
    forkJoin([this.api.history(), this.api.itineraries(), this.api.stats()]).subscribe({
      next: ([historique, itineraires, stats]) => {
        this.trajets.set(
          historique.map((h) => ({
            ...h,
            nom: itineraires.find((i) => i.id === h.itineraryId)?.name ?? '—',
          })),
        );
        this.stats.set(stats);
      },
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  protected supprimer(h: RouteHistory): void {
    this.run(this.api.deleteHistory(h.id));
  }

  protected toutEffacer(): void {
    if (confirm('Effacer définitivement tout votre historique ?')) {
      this.run(this.api.clearHistory());
    }
  }

  protected exporter(): void {
    this.error.set('');
    this.api.exportCsv().subscribe({
      next: (csv) => {
        const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        const lien = document.createElement('a');
        lien.href = url;
        lien.download = 'saferoute-historique.csv';
        lien.click();
        URL.revokeObjectURL(url);
      },
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  private run(action: Observable<unknown>): void {
    this.busy.set(true);
    this.error.set('');
    action.subscribe({
      next: () => {
        this.busy.set(false);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(httpErrorMessage(err));
      },
    });
  }
}
