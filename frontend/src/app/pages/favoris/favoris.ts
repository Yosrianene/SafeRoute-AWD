import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { BadgeSecurite } from '../../routes/badge-securite';
import { normaliser } from '../../routes/lieux';
import { RouteApi } from '../../routes/route-api';
import { Favorite, dureeTexte } from '../../routes/route.model';
import { TrajetStore } from '../../routes/trajet.store';
import { Icon } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';

// Photo et catégorie d'une carte, d'après la destination (choix de Yosri) ; la 1re qui convient
const ROUTE = 'photo-1465447142348-e9952c393450';
const VILLE = 'photo-1486406146926-c627a92ad1ab';
const THEMES: { mots: string[]; categorie: string; photo: string }[] = [
  {
    mots: ['marsa', 'sidi bou', 'carthage', 'corniche', 'plage', 'kantaoui', 'djerba'],
    categorie: '🌊 Route côtière',
    photo: 'photo-1507525428034-b723cf961d3e',
  },
  {
    mots: ['esprit', 'insat', 'universit', 'campus', 'ecole'],
    categorie: '🎓 Trajet études',
    photo: 'photo-1506521781263-d8422e82f27a',
  },
  { mots: ['lac'], categorie: '💧 Berges du Lac', photo: 'photo-1476514525535-07fb3b4ae5f1' },
  { mots: ['mall', 'commercial'], categorie: '🛍️ Zone commerciale', photo: VILLE },
  { mots: ['bourguiba', 'centre', 'medina'], categorie: '🏛️ Centre-ville', photo: VILLE },
  { mots: [''], categorie: '🛡️ Trajet urbain', photo: ROUTE },
];

@Component({
  selector: 'app-favoris',
  imports: [BadgeSecurite, DecimalPipe, Icon, PageTitre, RouterLink],
  templateUrl: './favoris.html',
  styleUrl: './favoris.css',
})
export class Favoris {
  private readonly api = inject(RouteApi);
  protected readonly store = inject(TrajetStore);
  protected readonly dureeTexte = dureeTexte;

  protected readonly favoris = computed(() =>
    this.store.favoris()?.map((f) => {
      const trajet = this.store.itineraire(f.itineraryId);
      const mots = normaliser(trajet?.endLocation ?? f.name)
        .split(/[^a-z0-9]+/)
        .join(' ');
      const theme = THEMES.find((t) => t.mots.some((m) => ` ${mots}`.includes(m && ` ${m}`)))!;
      return {
        ...f,
        trajet,
        categorie: theme.categorie,
        photo: `https://images.unsplash.com/${theme.photo}?w=600&auto=format&fit=crop&q=80`,
      };
    }),
  );

  protected readonly busy = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal('');

  protected renommer(f: Favorite): void {
    const nom = prompt('Nouveau nom du favori', f.name)?.trim();
    if (nom && nom !== f.name) {
      this.run(this.api.renameFavorite(f.id, nom), 'Favori renommé.');
    }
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
        this.store.load();
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(httpErrorMessage(err));
      },
    });
  }
}
