import { afterNextRender, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NextStop } from './next-stop';

const FEATURES = [
  {
    t: 'Itinéraires sûrs',
    g: 'Avant le trajet',
    d: 'Comparez plusieurs trajets et partez sur celui qui évite les zones sensibles.',
    c: '#22D3EE',
    ic: 'M6 19h10a4 4 0 0 0 0-8H8a4 4 0 0 1 0-8h10',
  },
  {
    t: 'Zones à risque',
    g: 'Avant le trajet',
    d: 'Repérez les secteurs à éviter avant même de partir.',
    c: '#F87171',
    ic: 'M12 3a9 9 0 1 0 .01 0M12 8a4 4 0 1 0 .01 0',
  },
  {
    t: 'Carte interactive',
    g: 'Avant le trajet',
    d: 'Trajets, incidents et zones à risque réunis sur une seule carte.',
    c: '#22D3EE',
    ic: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15',
  },
  {
    t: 'Notifications',
    g: 'Pendant le trajet',
    d: 'Soyez averti quand la situation change sur votre trajet.',
    c: '#22D3EE',
    ic: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
  },
  {
    t: 'Signalements',
    g: 'Pendant le trajet',
    d: 'Accident, route bloquée, éclairage en panne : signalez en quelques gestes.',
    c: '#FBBF24',
    ic: 'M4 22V4M4 4h13l-2 4 2 4H4',
  },
  {
    t: 'SOS d’urgence',
    g: 'En cas de problème',
    d: 'Alertez vos proches enregistrés comme contacts d’urgence.',
    c: '#F87171',
    ic: 'M12 3l10 18H2zM12 10v5M12 18h.01',
  },
  {
    t: 'Avis citoyens',
    g: 'Avec la communauté',
    d: 'Lisez et partagez des retours d’expérience sur les trajets.',
    c: '#22D3EE',
    ic: 'M4 5h16v11H8l-4 4z',
  },
];
const N = FEATURES.length;
const STEP = 360 / N;

// Arrêt 4 : carrousel 3D en anneau (rotateY + translateZ) des 7 fonctionnalités.
// Il tourne seul toutes les 3,8 s, et s'arrête dès que l'utilisateur interagit.
@Component({
  selector: 'app-features-carousel',
  imports: [NextStop],
  templateUrl: './features-carousel.html',
  styleUrl: './features-carousel.css',
})
export class FeaturesCarousel {
  // Nombre de crans tournés depuis le début (peut être négatif ou dépasser 7)
  protected readonly rot = signal(0);
  protected readonly auto = signal(true);
  protected readonly current = computed(() => ((this.rot() % N) + N) % N);
  protected readonly orbitTransform = computed(
    () => `translateZ(calc(var(--r) * -1)) rotateY(${(-this.rot() * STEP).toFixed(2)}deg)`,
  );

  protected readonly cards = computed(() => {
    const angle = -this.rot() * STEP;
    const current = this.current();
    return FEATURES.map((feature, i) => {
      // Angle de la carte par rapport à l'avant (entre -180 et 180) : plus elle est loin, plus elle s'efface
      let rel = (i * STEP + angle) % 360;
      if (rel > 180) rel -= 360;
      if (rel < -180) rel += 360;
      return {
        ...feature,
        n: '0' + (i + 1),
        on: i === current,
        opacity: Math.max(0.22, 1 - Math.abs(rel) / 190).toFixed(2),
        transform: `rotateY(${(i * STEP).toFixed(2)}deg) translateZ(var(--r))`,
      };
    });
  });

  private timer = 0;

  constructor() {
    afterNextRender(() => {
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.auto.set(false);
      } else {
        this.timer = window.setInterval(() => this.rot.update((r) => r + 1), 3800);
      }
    });
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  protected prev(): void {
    this.stop();
    this.rot.update((r) => r - 1);
  }

  protected next(): void {
    this.stop();
    this.rot.update((r) => r + 1);
  }

  // Tourne par le chemin le plus court jusqu'à la carte demandée
  protected goTo(index: number): void {
    this.stop();
    let delta = (((index - this.current()) % N) + N) % N;
    if (delta > N / 2) delta -= N;
    this.rot.update((r) => r + delta);
  }

  protected stop(): void {
    clearInterval(this.timer);
    this.auto.set(false);
  }
}
