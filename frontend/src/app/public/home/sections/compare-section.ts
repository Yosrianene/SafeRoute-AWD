import { afterNextRender, Component, DestroyRef, ElementRef, inject, signal } from '@angular/core';
import { NextStop } from './next-stop';

// Durées de la lecture automatique : vue "sans" puis vue "avec" pour chaque constat
const SANS_MS = 1400;
const AVEC_MS = 3200;

// Arrêt 2 : 3 constats reliés à une carte. Pour chacun, la carte passe de "sans SafeRoute"
// à "avec SafeRoute" (balayage). Lecture automatique quand la carte est visible,
// arrêtée dès que l'utilisateur choisit une vue ou un constat.
@Component({
  selector: 'app-compare-section',
  imports: [NextStop],
  templateUrl: './compare-section.html',
  styleUrl: './compare-section.css',
})
export class CompareSection {
  protected readonly items = [
    {
      n: '01',
      title: 'Choisir son trajet',
      tag: 'risques et détour',
      badIcon: 'M12 3l10 18H2zM12 10v5M12 18h.01',
      bad: 'On choisit sa route sans savoir ce qui s’y passe.',
      goodIcon: 'M6 19h10a4 4 0 0 0 0-8H8a4 4 0 0 1 0-8h10',
      good: 'Chaque trajet est comparé selon son niveau de risque, pas seulement sa durée.',
    },
    {
      n: '02',
      title: 'Voir les incidents',
      tag: 'incidents signalés',
      badIcon:
        'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3 3.6M6.6 6.6C4 8.3 3 12 3 12s4 6 9 6a9 9 0 0 0 4.4-1.1',
      bad: 'Un incident reste invisible pour ceux qui arrivent après.',
      goodIcon:
        'M12 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M3 20a6 6 0 0 1 12 0M16 4a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6',
      good: 'Les citoyens signalent, et la carte prévient les autres usagers.',
    },
    {
      n: '03',
      title: 'Alerter ses proches',
      tag: 'proches alertés',
      badIcon:
        'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
      bad: 'En cas de danger, chercher un numéro fait perdre du temps.',
      goodIcon: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
      good: 'L’alerte SOS s’appuie sur les contacts d’urgence déjà enregistrés.',
    },
  ];

  protected readonly card = signal(0);
  protected readonly avec = signal(false);
  protected readonly auto = signal(true);
  // Vrai pendant que la lecture automatique tourne (carte visible) : affiche la barre de progression
  protected readonly playing = signal(false);
  protected readonly cycleMs = SANS_MS + AVEC_MS;

  private timer = 0;

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.stop();
        this.avec.set(true);
        return;
      }
      const map = host.querySelector('.map');
      if (!map || !('IntersectionObserver' in window)) {
        return;
      }
      // Lecture seulement quand la carte est à l'écran : en pause sinon
      const observer = new IntersectionObserver(
        ([entry]) => {
          if (!this.auto()) {
            observer.disconnect();
          } else if (entry.isIntersecting) {
            // On reprend le constat en cours depuis le début, pour rester en phase avec sa barre
            this.avec.set(false);
            this.playing.set(true);
            this.schedule();
          } else {
            this.playing.set(false);
            clearTimeout(this.timer);
          }
        },
        { threshold: 0.35 },
      );
      observer.observe(map);
      destroyRef.onDestroy(() => observer.disconnect());
    });
    destroyRef.onDestroy(() => clearTimeout(this.timer));
  }

  protected setView(avec: boolean): void {
    this.stop();
    this.avec.set(avec);
  }

  protected pick(index: number): void {
    this.stop();
    this.card.set(index);
    this.avec.set(true);
  }

  private schedule(): void {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.next(), this.avec() ? AVEC_MS : SANS_MS);
  }

  // Étape suivante : "sans" → "avec", puis constat suivant en vue "sans"
  private next(): void {
    if (this.avec()) {
      this.card.update((c) => (c + 1) % this.items.length);
      this.avec.set(false);
    } else {
      this.avec.set(true);
    }
    this.schedule();
  }

  private stop(): void {
    clearTimeout(this.timer);
    this.auto.set(false);
    this.playing.set(false);
  }
}
