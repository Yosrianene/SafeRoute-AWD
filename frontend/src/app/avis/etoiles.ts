import { Component, input } from '@angular/core';

/** Note de 1 à 5 affichée en étoiles : <app-etoiles [note]="4" /> */
@Component({
  selector: 'app-etoiles',
  template: `
    <span class="etoiles" role="img" [attr.aria-label]="note() + ' sur 5'">
      @for (i of [1, 2, 3, 4, 5]; track i) {
        <span aria-hidden="true" [class.eteinte]="i > note()">★</span>
      }
    </span>
  `,
  styles: `
    .etoiles {
      color: #f59e0b;
      letter-spacing: 1px;
      white-space: nowrap;
    }
    .eteinte {
      color: var(--sr-border);
    }
  `,
})
export class Etoiles {
  readonly note = input.required<number>();
}
