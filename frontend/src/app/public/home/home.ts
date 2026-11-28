import { afterNextRender, Component, inject } from '@angular/core';
import { Location } from '@angular/common';
import { PublicPage } from '../shared/public-page';
import { scrollToSection } from '../shared/sections';
import { Hero } from './hero/hero';
import { Architecture } from './sections/architecture';
import { CallToAction } from './sections/call-to-action';
import { Features } from './sections/features';
import { Problem } from './sections/problem';
import { Stats } from './sections/stats';
import { Steps } from './sections/steps';

// Page d'accueil publique (route '')
@Component({
  selector: 'app-home',
  imports: [PublicPage, Hero, Problem, Features, Steps, Architecture, Stats, CallToAction],
  template: `
    <app-public-page>
      <app-hero />
      <app-problem />
      <app-features />
      <app-steps />
      <app-architecture />
      <app-stats />
      <app-call-to-action />
    </app-public-page>
  `,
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
