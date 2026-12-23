import { Component, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime, map, of, switchMap } from 'rxjs';
import { chercherLieux } from './lieux';
import { Lieu } from './route.model';
import { TraceApi } from './trace-api';

/** Champ de recherche d'un lieu : lieux connus tout de suite, puis adresses d'OpenStreetMap. */
@Component({
  selector: 'app-lieu-field',
  template: `
    <div class="field" (focusout)="quitter($event)">
      <label [for]="champId()">{{ label() }}</label>
      <input
        class="input"
        autocomplete="off"
        [id]="champId()"
        [placeholder]="exemple()"
        [value]="nom()"
        (input)="taper($any($event.target).value)"
        (keydown.escape)="suggestions.set([])"
      />
      @if (suggestions().length) {
        <ul class="suggestions">
          @for (l of suggestions(); track $index) {
            <li>
              <button type="button" (click)="choisir(l)">{{ l.nom }}</button>
            </li>
          }
        </ul>
      }
      @if (nom() && !valide() && !suggestions().length) {
        <p class="field-error">Choisissez un lieu proposé ou un point sur la carte.</p>
      }
    </div>
  `,
  styles: `
    .field {
      position: relative;
    }
    .suggestions {
      position: absolute;
      z-index: 5;
      top: 100%;
      right: 0;
      left: 0;
      margin: 4px 0 0;
      padding: 4px;
      list-style: none;
      border: 1px solid var(--sr-border);
      border-radius: var(--sr-radius-sm);
      background: var(--sr-surface);
      box-shadow: var(--sr-shadow);
    }
    button {
      width: 100%;
      padding: 10px;
      border: 0;
      border-radius: 6px;
      background: none;
      color: inherit;
      font: inherit;
      text-align: left;
      cursor: pointer;
    }
    button:hover,
    button:focus-visible {
      background: var(--sr-primary-light);
    }
  `,
})
export class LieuField {
  private readonly api = inject(TraceApi);

  readonly champId = input.required<string>();
  readonly label = input.required<string>();
  readonly exemple = input('');
  readonly nom = input('');
  readonly valide = input(false);
  readonly texte = output<string>();
  readonly lieu = output<Lieu>();

  protected readonly suggestions = signal<Lieu[]>([]);
  private readonly saisie = new Subject<string>();

  constructor() {
    this.saisie
      .pipe(
        debounceTime(300),
        switchMap((texte) => {
          const connus = chercherLieux(texte);
          if (texte.trim().length < 3) return of(null);
          return this.api.lieux(texte.trim()).pipe(map((adresses) => [...connus, ...adresses]));
        }),
        takeUntilDestroyed(),
      )
      .subscribe((liste) => {
        if (!liste) return;
        const uniques = liste.filter((l, i) => liste.findIndex((x) => x.nom === l.nom) === i);
        this.suggestions.set(uniques.slice(0, 8));
      });
  }

  protected taper(texte: string): void {
    this.texte.emit(texte);
    this.suggestions.set(texte.trim() ? chercherLieux(texte) : []);
    this.saisie.next(texte);
  }

  protected choisir(lieu: Lieu): void {
    this.fermer();
    this.lieu.emit(lieu);
  }

  protected quitter(e: FocusEvent): void {
    if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) this.fermer();
  }

  private fermer(): void {
    this.suggestions.set([]);
    this.saisie.next(''); // annule la recherche en cours
  }
}
