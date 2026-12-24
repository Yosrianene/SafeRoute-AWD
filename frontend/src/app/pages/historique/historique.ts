import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { BadgeSecurite } from '../../routes/badge-securite';
import { RouteApi } from '../../routes/route-api';
import { RouteHistory, dureeTexte } from '../../routes/route.model';
import { TrajetStore } from '../../routes/trajet.store';
import { Icon } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';

@Component({
  selector: 'app-historique',
  imports: [BadgeSecurite, DatePipe, DecimalPipe, Icon, PageTitre, RouterLink],
  templateUrl: './historique.html',
  styleUrl: './historique.css',
})
export class Historique {
  private readonly api = inject(RouteApi);
  protected readonly store = inject(TrajetStore);
  protected readonly dureeTexte = dureeTexte;

  protected readonly trajets = computed(() =>
    this.store.historique()?.map((h) => ({ ...h, trajet: this.store.itineraire(h.itineraryId) })),
  );
  protected readonly totalKm = computed(
    () => this.trajets()?.reduce((total, h) => total + (h.trajet?.distance ?? 0), 0) ?? 0,
  );
  protected readonly totalMin = computed(
    () => this.trajets()?.reduce((total, h) => total + (h.durationMinutes ?? 0), 0) ?? 0,
  );

  protected readonly busy = signal(false);
  protected readonly error = signal('');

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
        this.store.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(httpErrorMessage(err));
      },
    });
  }
}
