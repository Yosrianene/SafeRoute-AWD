import { afterNextRender, Component, DestroyRef, inject, signal } from '@angular/core';
import { scrollToSection } from '../../shared/sections';

// Stations du rail : chaque id est celui d'une section de la page.
// Les ids "accueil", "fonctionnement" et "fonctionnalites" sont aussi utilisés par la navbar.
const STATIONS = [
  { id: 'accueil', label: 'Départ' },
  { id: 'constat', label: 'Le constat' },
  { id: 'fonctionnement', label: 'Comment ça marche' },
  { id: 'fonctionnalites', label: 'Fonctionnalités' },
  { id: 'sos', label: 'SOS' },
  { id: 'signup', label: 'Arrivée' },
] as const;

// Rail vertical à gauche : la station de la section visible s'allume, un clic y fait défiler.
@Component({
  selector: 'app-route-rail',
  templateUrl: './route-rail.html',
  styleUrl: './route-rail.css',
})
export class RouteRail {
  protected readonly stations = STATIONS;
  protected readonly active = signal<string>(STATIONS[0].id);
  protected readonly go = scrollToSection;

  constructor() {
    const destroyRef = inject(DestroyRef);

    afterNextRender(() => {
      if (!('IntersectionObserver' in window)) {
        return;
      }
      // Une section est "vue" quand elle occupe le haut de l'écran (45 % supérieurs).
      // La station active est la dernière section vue, dans l'ordre de la page.
      const seen = new Set<string>();
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              seen.add(entry.target.id);
            } else {
              seen.delete(entry.target.id);
            }
          }
          const last = STATIONS.filter((station) => seen.has(station.id)).at(-1);
          if (last) {
            this.active.set(last.id);
          }
        },
        { rootMargin: '0px 0px -55% 0px' },
      );
      for (const station of STATIONS) {
        const section = document.getElementById(station.id);
        if (section) {
          observer.observe(section);
        }
      }
      destroyRef.onDestroy(() => observer.disconnect());
    });
  }
}
