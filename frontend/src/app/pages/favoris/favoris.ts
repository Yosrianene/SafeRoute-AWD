import { DecimalPipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, forkJoin } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { RouteApi } from '../../routes/route-api';
import { Favorite, Itinerary } from '../../routes/route.model';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-favoris',
  imports: [DecimalPipe, RouterLink, Icon],
  templateUrl: './favoris.html',
  styleUrl: './favoris.css',
})
export class Favoris {
  private readonly api = inject(RouteApi);

  // null = liste pas encore chargée
  protected readonly favoris = signal<(Favorite & { trajet?: Itinerary })[] | null>(null);
  protected readonly busy = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected load(): void {
    forkJoin([this.api.favorites(), this.api.itineraries()]).subscribe({
      next: ([favoris, itineraires]) =>
        this.favoris.set(
          favoris.map((f) => ({ ...f, trajet: itineraires.find((i) => i.id === f.itineraryId) })),
        ),
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  protected renommer(f: Favorite): void {
    const nom = prompt('Nouveau nom du favori', f.name)?.trim();
    if (nom && nom !== f.name) {
      this.run(this.api.renameFavorite(f.id, nom), 'Favori renommé.');
    }
  }

  protected trajetEffectue(f: Favorite): void {
    this.run(this.api.recordTrip(f.itineraryId), 'Trajet ajouté à votre historique.');
  }

  protected retirer(f: Favorite): void {
    this.run(this.api.deleteFavorite(f.id), 'Favori retiré.');
  }

  private run(action: Observable<unknown>, message: string): void {
    this.busy.set(true);
    this.success.set('');
    this.error.set('');
    action.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
        this.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(httpErrorMessage(err));
      },
    });
  }
}
