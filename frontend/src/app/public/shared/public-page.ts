import { Component, ElementRef, viewChild, ViewEncapsulation } from '@angular/core';
import { PublicFooter } from './public-footer';
import { PublicNav } from './public-nav';

// Cadre commun des pages publiques : thème sombre, barre de navigation, pied de page.
// Tout le thème est limité à .pub : l'application (/app) garde son apparence claire et verte.
@Component({
  selector: 'app-public-page',
  imports: [PublicNav, PublicFooter],
  template: `
    <a class="pub-skip" href="#contenu" (click)="skip($event)">Aller au contenu</a>
    <app-public-nav />
    <main #main id="contenu" tabindex="-1"><ng-content /></main>
    <app-public-footer />
  `,
  styleUrl: './public-page.css',
  encapsulation: ViewEncapsulation.None,
  host: { class: 'pub' },
})
export class PublicPage {
  private readonly main = viewChild.required<ElementRef<HTMLElement>>('main');

  protected skip(event: Event): void {
    event.preventDefault();
    this.main().nativeElement.focus();
  }
}
