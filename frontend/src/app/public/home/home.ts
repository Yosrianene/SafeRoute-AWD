import { afterNextRender, Component, inject, ViewEncapsulation } from '@angular/core';
import { Location } from '@angular/common';
import { PublicPage } from '../shared/public-page';
import { scrollToSection } from '../shared/sections';
import { Hero } from './hero/hero';

// Page d'accueil publique (route '') : le hero 3D, puis les sections de la landing.
// landing.css contient les animations communes (global, limité à .pub).
@Component({
  selector: 'app-home',
  imports: [PublicPage, Hero],
  template: `
    <app-public-page>
      <div class="ld">
        <app-hero />
      </div>
    </app-public-page>
  `,
  styleUrl: './landing.css',
  encapsulation: ViewEncapsulation.None,
})
export class Home {
  constructor() {
    // Arrivée depuis un lien de la page Contact : on va directement à la section demandée
    const state = inject(Location).getState() as { section?: string } | null;
    afterNextRender(() => {
      if (state?.section) {
        scrollToSection(state.section);
      } else {
        scrollTo(0, 0);
      }
    });
  }
}
