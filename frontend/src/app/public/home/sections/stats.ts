import { Component, DestroyRef, inject, signal } from '@angular/core';
import { Reveal } from '../../shared/reveal';

// Compteurs : uniquement des chiffres vérifiables sur le projet, aucune statistique d'usage inventée
@Component({
  selector: 'app-stats',
  imports: [Reveal],
  template: `
    <section class="pub-section">
      <div class="band pub-glass" appReveal (revealed)="count()">
        <dl>
          @for (item of items; track item.label; let i = $index) {
            <div>
              <dt>{{ item.label }}</dt>
              <dd>{{ values()[i] }}</dd>
            </div>
          }
        </dl>
        <p>Ces chiffres décrivent le projet SafeRoute, pas son utilisation.</p>
      </div>
    </section>
  `,
  styles: `
    .band {
      padding: 40px clamp(22px, 4vw, 52px) 26px;
    }

    dl {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 28px;
      margin: 0;
    }

    dl > div {
      display: flex;
      flex-direction: column-reverse;
      justify-content: flex-end;
    }

    dt {
      color: var(--pub-muted);
    }

    dd {
      margin: 0;
      font-family: var(--pub-display);
      font-size: clamp(44px, 5.4vw, 70px);
      font-variant-numeric: tabular-nums;
      font-weight: 600;
      line-height: 1.05;
    }

    p {
      margin-top: 28px;
      padding-top: 18px;
      border-top: 1px solid var(--pub-line);
      color: var(--pub-muted);
      font-size: 14px;
    }

    @media (max-width: 760px) {
      dl {
        grid-template-columns: 1fr 1fr;
      }
    }
  `,
})
export class Stats {
  protected readonly items = [
    { value: 7, label: 'microservices' },
    { value: 7, label: 'fonctionnalités' },
    { value: 3, label: 'étapes avant de partir' },
    { value: 1, label: 'compte pour tout' },
  ];
  protected readonly values = signal(this.items.map((item) => item.value));

  private frame = 0;

  constructor() {
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.frame));
  }

  // Compte de 0 à la valeur finale quand le bloc apparaît
  protected count(): void {
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }
    const start = performance.now();
    const step = (now: number) => {
      const progress = Math.min(1, Math.max(0, (now - start) / 1100));
      this.values.set(this.items.map((item) => Math.round(item.value * progress)));
      if (progress < 1) {
        this.frame = requestAnimationFrame(step);
      }
    };
    this.frame = requestAnimationFrame(step);
  }
}
