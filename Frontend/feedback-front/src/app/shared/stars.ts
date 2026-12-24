import { Component, input } from '@angular/core';

/** Affiche une note de 1 à 5 sous forme d'étoiles. */
@Component({
  selector: 'app-stars',
  template: `<span class="stars">@for (i of [1,2,3,4,5]; track i) {<span [class.off]="i > note()">★</span>}</span>`,
})
export class Stars {
  readonly note = input.required<number>();
}
