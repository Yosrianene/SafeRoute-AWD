import { Component, input } from '@angular/core';

/** En-tête commun des pages : titre, phrase d'explication et boutons à droite. */
@Component({
  selector: 'app-page-titre',
  template: `
    <header class="page-titre">
      <div>
        <h1>
          <span aria-hidden="true">{{ icone() }}</span> {{ titre() }}
        </h1>
        <p>{{ texte() }}</p>
      </div>
      <div class="page-actions"><ng-content /></div>
    </header>
  `,
})
export class PageTitre {
  readonly icone = input.required<string>();
  readonly titre = input.required<string>();
  readonly texte = input.required<string>();
}
