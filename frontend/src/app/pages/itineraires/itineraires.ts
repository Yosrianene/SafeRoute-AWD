import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable, concat } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { BadgeSecurite } from '../../routes/badge-securite';
import { normaliser } from '../../routes/lieux';
import { RouteApi } from '../../routes/route-api';
import { Itinerary, dureeTexte } from '../../routes/route.model';
import { TrajetStore } from '../../routes/trajet.store';
import { Icon } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';

@Component({
  selector: 'app-itineraires',
  imports: [BadgeSecurite, DecimalPipe, Icon, PageTitre, RouterLink],
  templateUrl: './itineraires.html',
})
export class Itineraires {
  private readonly api = inject(RouteApi);
  protected readonly store = inject(TrajetStore);
  protected readonly dureeTexte = dureeTexte;

  protected readonly filtre = signal('');
  protected readonly visibles = computed(() => {
    const cherche = normaliser(this.filtre());
    return this.store
      .itineraires()
      ?.filter((i) =>
        normaliser(`${i.name} ${i.startLocation} ${i.endLocation}`).includes(cherche),
      );
  });

  // Même départ et même arrivée : on garde le favori s'il y en a un, sinon le plus récent
  private readonly doublons = computed(() => {
    const favoris = new Set(this.store.favoris()?.map((f) => f.itineraryId));
    const vus = new Set<string>();
    return [...(this.store.itineraires() ?? [])]
      .sort((a, b) => Number(favoris.has(b.id)) - Number(favoris.has(a.id)) || b.id - a.id)
      .filter((i) => {
        const cle = normaliser(`${i.startLocation}|${i.endLocation}`);
        const doublon = vus.has(cle) && !favoris.has(i.id);
        vus.add(cle);
        return doublon;
      });
  });

  protected readonly busy = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal('');

  protected nettoyer(): void {
    const doublons = this.doublons();
    if (!doublons.length) {
      this.error.set('');
      this.success.set('Aucun doublon dans vos itinéraires.');
    } else if (
      confirm(`Supprimer ${doublons.length} itinéraire(s) en double, avec leur historique ?`)
    ) {
      this.run(
        concat(...doublons.map((i) => this.api.deleteItinerary(i.id))),
        'Doublons supprimés.',
      );
    }
  }

  protected ajouterFavori(i: Itinerary): void {
    this.run(this.api.addFavorite(i.id), 'Ajouté à vos favoris.');
  }

  protected supprimer(i: Itinerary): void {
    if (confirm(`Supprimer « ${i.name} », avec son favori et son historique ?`)) {
      this.run(this.api.deleteItinerary(i.id), 'Itinéraire supprimé.');
    }
  }

  private run(action: Observable<unknown>, message: string): void {
    this.busy.set(true);
    this.success.set('');
    this.error.set('');
    action.subscribe({
      complete: () => {
        this.busy.set(false);
        this.success.set(message);
        this.store.load();
      },
      error: (err) => {
        this.busy.set(false);
        const dejaFavori = err instanceof HttpErrorResponse && err.status === 409;
        this.error.set(dejaFavori ? 'Ce trajet est déjà dans vos favoris.' : httpErrorMessage(err));
        this.store.load();
      },
    });
  }
}
