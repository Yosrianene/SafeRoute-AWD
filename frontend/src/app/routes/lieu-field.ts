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
    <div class="champ" (focusout)="quitter($event)">
      <input
        autocomplete="off"
        [id]="champId()"
        [attr.aria-label]="label()"
        [placeholder]="exemple()"
        [value]="nom()"
        (input)="taper($any($event.target).value)"
        (keydown.escape)="suggestions.set([])"
        (keydown.enter)="valider($event)"
      />
      @if (nom()) {
        <button type="button" class="effacer" aria-label="Effacer" (click)="taper('')">✕</button>
      }
      @if (suggestions().length) {
        <ul>
          @for (l of suggestions(); track $index) {
            <li>
              <button type="button" (click)="choisir(l)">
                <span aria-hidden="true">📍</span> {{ l.nom }}
              </button>
            </li>
          }
        </ul>
      }
    </div>
  `,
  styles: `
    .champ {
      position: relative;
      display: flex;
    }
    input {
      flex: 1;
      min-width: 0;
      padding: 0;
      border: 0;
      outline: 0;
      background: none;
      color: var(--sr-text);
      font: inherit;
      font-weight: 600;
      text-overflow: ellipsis;
    }
    button {
      border: 0;
      background: none;
      color: inherit;
      font: inherit;
      cursor: pointer;
    }
    .effacer {
      color: var(--sr-muted);
      font-size: 12px;
    }
    ul {
      position: absolute;
      z-index: 50;
      top: calc(100% + 10px);
      left: 0;
      width: max(100%, 260px);
      max-height: 340px;
      margin: 0;
      padding: 6px;
      overflow-y: auto;
      list-style: none;
      border: 1px solid var(--sr-border);
      border-radius: 14px;
      background: var(--sr-surface);
      box-shadow: 0 14px 35px rgba(15, 23, 42, 0.14);
    }
    li button {
      width: 100%;
      padding: 10px;
      border-radius: 8px;
      font-weight: 600;
      text-align: left;
    }
    li button:hover,
    li button:focus-visible {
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

  /** Entrée choisit la première proposition. */
  protected valider(e: Event): void {
    const premier = this.suggestions()[0];
    if (!premier) return;
    e.preventDefault();
    this.choisir(premier);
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
