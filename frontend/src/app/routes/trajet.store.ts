import { Injectable, inject, signal } from '@angular/core';
import { forkJoin } from 'rxjs';
import { httpErrorMessage } from '../core/http-error';
import { RouteApi } from './route-api';
import { Favorite, Itinerary, RouteHistory } from './route.model';

/** Trajets de l'utilisateur connecté (MS3), partagés par le menu et les pages. */
@Injectable({ providedIn: 'root' })
export class TrajetStore {
  private readonly api = inject(RouteApi);

  // null = pas encore chargé
  readonly itineraires = signal<Itinerary[] | null>(null);
  readonly favoris = signal<Favorite[] | null>(null);
  readonly historique = signal<RouteHistory[] | null>(null);
  readonly error = signal('');

  load(): void {
    forkJoin([this.api.itineraries(), this.api.favorites(), this.api.history()]).subscribe({
      next: ([itineraires, favoris, historique]) => {
        this.itineraires.set([...itineraires].sort((a, b) => b.id - a.id));
        this.favoris.set(favoris);
        this.historique.set(historique);
        this.error.set('');
      },
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  itineraire(id: number): Itinerary | undefined {
    return this.itineraires()?.find((i) => i.id === id);
  }
}
