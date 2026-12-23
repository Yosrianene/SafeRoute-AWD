import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { RouteApi } from '../../routes/route-api';
import { RouteStats } from '../../routes/route.model';
import { Icon } from '../../shared/icon';

// Résumé des trajets de l'utilisateur connecté (MS3).
@Component({
  selector: 'app-trajet-overview',
  imports: [DecimalPipe, RouterLink, Icon],
  template: `
    @if (error()) {
      <div class="alert alert-error" role="alert">
        {{ error() }}
        <button type="button" class="btn btn-outline btn-sm" (click)="load()">Réessayer</button>
      </div>
    }
    <section class="card-grid" aria-label="Mes trajets">
      <a class="card info-card" routerLink="/app/itineraires">
        <span class="icon-tile"><app-icon name="map" /></span>
        <div>
          <p class="label">Mes itinéraires</p>
          <p class="value">{{ stats()?.savedItinerariesCount ?? '—' }}</p>
          <p class="hint">Planifier un trajet</p>
        </div>
      </a>
      <a class="card info-card" routerLink="/app/favoris">
        <span class="icon-tile"><app-icon name="star" /></span>
        <div>
          <p class="label">Mes favoris</p>
          <p class="value">{{ favoris() ?? '—' }}</p>
          <p class="hint">Accès rapide</p>
        </div>
      </a>
      <a class="card info-card" routerLink="/app/historique">
        <span class="icon-tile"><app-icon name="clock" /></span>
        <div>
          <p class="label">Trajets effectués</p>
          <p class="value">{{ stats()?.totalTrips ?? '—' }}</p>
          <p class="hint">{{ stats()?.totalDistanceKm ?? 0 | number: '1.0-1' }} km au total</p>
        </div>
      </a>
    </section>
  `,
  styles: '.alert { margin-bottom: 20px; }',
})
export class TrajetOverview {
  private readonly api = inject(RouteApi);

  protected readonly stats = signal<RouteStats | null>(null);
  protected readonly favoris = signal<number | null>(null);
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected load(): void {
    this.error.set('');
    forkJoin([this.api.stats(), this.api.favorites()]).subscribe({
      next: ([stats, favoris]) => {
        this.stats.set(stats);
        this.favoris.set(favoris.length);
      },
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }
}
