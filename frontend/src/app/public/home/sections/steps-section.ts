import { afterNextRender, Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NextStop } from './next-stop';

// Arrêt 3 : feuille claire avec une ligne de transport en 3D.
// Le véhicule avance seul toutes les 3,8 s, et s'arrête dès qu'on clique sur une station.
@Component({
  selector: 'app-steps-section',
  imports: [NextStop],
  templateUrl: './steps-section.html',
  styleUrl: './steps-section.css',
})
export class StepsSection {
  protected readonly stations = [
    { left: 12, label: 'Étape 1 : rechercher un trajet' },
    { left: 50, label: 'Étape 2 : analyser les risques' },
    { left: 88, label: 'Étape 3 : choisir le plus sûr' },
  ];
  protected readonly step = signal(0);
  protected readonly carLeft = computed(() => this.stations[this.step()].left);

  private timer = 0;

  constructor() {
    afterNextRender(() => {
      // Pas de défilement automatique si l'utilisateur a demandé moins d'animations
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        this.timer = window.setInterval(() => this.step.update((s) => (s + 1) % 3), 3800);
      }
    });
    inject(DestroyRef).onDestroy(() => clearInterval(this.timer));
  }

  protected go(index: number): void {
    clearInterval(this.timer);
    this.step.set(index);
  }
}
