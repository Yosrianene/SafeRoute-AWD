import { booleanAttribute, Component, input } from '@angular/core';
import { scrollToSection } from '../../shared/sections';

// Transition entre deux sections : bouton "Prochain arrêt" et pointillés qui descendent
// jusqu'à la pastille "Arrêt n" de la section suivante.
@Component({
  selector: 'app-next-stop',
  template: `
    <button type="button" class="go" (click)="go(target())">
      Prochain arrêt : {{ label() }}
      <svg
        width="16"
        height="16"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M6 13l6 6 6-6" />
      </svg>
    </button>
    <span class="link" aria-hidden="true"></span>
  `,
  styleUrl: './next-stop.css',
  host: { '[class.light]': 'light()' },
})
export class NextStop {
  // id de la section suivante et son nom affiché
  readonly target = input.required<string>();
  readonly label = input.required<string>();
  // Sur une feuille claire : pointillés plus foncés pour rester visibles
  readonly light = input(false, { transform: booleanAttribute });
  protected readonly go = scrollToSection;
}
