import { Component, DestroyRef, inject, signal } from '@angular/core';
import { AuthButtons } from '../../shared/auth-buttons';
import { CityFallback } from './city-fallback';
import type { RouteKind } from './city-plan';
import { CityScene } from './city-scene';

// Haut de la page d'accueil : message + ville animée où l'on compare deux trajets
@Component({
  selector: 'app-hero',
  imports: [AuthButtons, CityScene, CityFallback],
  templateUrl: './hero.html',
  styleUrl: './hero.css',
})
export class Hero {
  protected readonly route = signal<RouteKind>('safe');
  protected readonly use3d = signal(false);
  protected readonly sceneReady = signal(false);
  protected readonly showFallback = signal(true);

  private fadeTimer = 0;

  constructor() {
    // 3D seulement sur grand écran et si l'utilisateur accepte les animations
    const query = matchMedia('(min-width: 1081px) and (prefers-reduced-motion: no-preference)');
    const update = () => {
      this.useFallback();
      this.use3d.set(query.matches && supports3d());
    };
    update();
    query.addEventListener('change', update);
    inject(DestroyRef).onDestroy(() => {
      query.removeEventListener('change', update);
      clearTimeout(this.fadeTimer);
    });
  }

  // Attend la fin de l'apparition de la 3D avant de retirer l'illustration
  protected onReady(): void {
    this.sceneReady.set(true);
    this.fadeTimer = window.setTimeout(() => this.showFallback.set(false), 1000);
  }

  protected onFailed(): void {
    this.useFallback();
    this.use3d.set(false);
  }

  private useFallback(): void {
    clearTimeout(this.fadeTimer);
    this.sceneReady.set(false);
    this.showFallback.set(true);
  }
}

function supports3d(): boolean {
  const connection = (navigator as { connection?: { saveData?: boolean } }).connection;
  const memory = (navigator as { deviceMemory?: number }).deviceMemory ?? 4;
  if (connection?.saveData || memory < 2) {
    return false;
  }
  const context = document.createElement('canvas').getContext('webgl2');
  context?.getExtension('WEBGL_lose_context')?.loseContext();
  return !!context;
}
