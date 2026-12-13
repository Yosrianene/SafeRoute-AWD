import { afterNextRender, Component, inject, ViewEncapsulation } from '@angular/core';
import { Location } from '@angular/common';
import { PublicPage } from '../shared/public-page';
import { scrollToSection } from '../shared/sections';
import { Hero } from './hero/hero';
import { CompareSection } from './sections/compare-section';
import { CtaBanner } from './sections/cta-banner';
import { FeaturesCarousel } from './sections/features-carousel';
import { NextStop } from './sections/next-stop';
import { RouteRail } from './sections/route-rail';
import { SosSection } from './sections/sos-section';
import { StepsSection } from './sections/steps-section';
import { TapeBanner } from './sections/tape-banner';
import { TrustStrip } from './sections/trust-strip';
import { UnderTheHood } from './sections/under-the-hood';

// Page d'accueil publique (route '') : le hero 3D, puis les sections de la landing.
// landing.css contient les animations communes (global, limité à .pub).
@Component({
  selector: 'app-home',
  imports: [
    PublicPage,
    Hero,
    RouteRail,
    TapeBanner,
    CompareSection,
    StepsSection,
    FeaturesCarousel,
    SosSection,
    TrustStrip,
    NextStop,
    CtaBanner,
    UnderTheHood,
  ],
  template: `
    <app-public-page>
      <div class="ld">
        <div class="ld-progress px" aria-hidden="true"></div>
        <app-route-rail />
        <app-hero />
        <app-tape-banner />
        <app-compare-section />
        <app-steps-section />
        <app-features-carousel />
        <app-sos-section />
        <app-trust-strip />
        <app-next-stop target="signup" label="Arrivée" />
        <app-cta-banner />
        <app-under-the-hood />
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
