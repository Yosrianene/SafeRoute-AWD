import { Component } from '@angular/core';
import { Reveal } from '../../shared/reveal';

// Problème / solution : chaque difficulté est reliée à sa réponse
@Component({
  selector: 'app-problem',
  imports: [Reveal],
  template: `
    <section id="a-propos" class="pub-section">
      <h2 class="pub-title" appReveal>Le trajet le plus court n’est pas toujours le plus sûr</h2>
      <p class="pub-lead" appReveal>
        En ville, le danger change d’une rue à l’autre. Un itinéraire classique ne regarde que la
        distance. SafeRoute ajoute ce qui manque&nbsp;: le risque.
      </p>

      <ul class="pairs">
        @for (pair of pairs; track pair.problem) {
          <li appReveal>
            <p class="problem">{{ pair.problem }}</p>
            <span class="link" aria-hidden="true"></span>
            <p class="answer">{{ pair.answer }}</p>
          </li>
        }
      </ul>
    </section>
  `,
  styles: `
    .pairs {
      display: grid;
      gap: 18px;
      margin: 52px 0 0;
      padding: 0;
      list-style: none;
    }

    li {
      display: grid;
      grid-template-columns: 1fr 120px 1.15fr;
      align-items: center;
    }

    p {
      margin: 0;
    }

    .pub-lead {
      margin-top: 16px;
    }

    .problem,
    .answer {
      padding: 24px 26px;
      border: 1px solid;
      border-radius: 16px;
      font-size: clamp(16px, 1.45vw, 19px);
    }

    .problem {
      border-color: rgba(255, 80, 100, 0.3);
      background: rgba(255, 80, 100, 0.07);
      color: #ffd3d8;
    }

    .answer {
      border-color: rgba(58, 215, 255, 0.32);
      background: linear-gradient(100deg, rgba(37, 99, 255, 0.2), rgba(58, 215, 255, 0.08));
    }

    .link {
      position: relative;
      height: 2px;
      background: linear-gradient(90deg, var(--pub-red), var(--pub-cyan));
      transform-origin: left;
    }

    .link::after {
      content: '';
      position: absolute;
      top: -4px;
      right: -1px;
      width: 10px;
      height: 10px;
      border-radius: 50%;
      background: var(--pub-cyan);
      box-shadow: 0 0 14px var(--pub-cyan);
    }

    @media (max-width: 820px) {
      li {
        grid-template-columns: 1fr;
      }

      .link {
        justify-self: start;
        width: 2px;
        height: 26px;
        margin-left: 40px;
        background: linear-gradient(180deg, var(--pub-red), var(--pub-cyan));
      }

      .link::after {
        display: none;
      }
    }
  `,
})
export class Problem {
  protected readonly pairs = [
    {
      problem: 'On choisit sa route sans savoir ce qui s’y passe.',
      answer: 'Chaque trajet est comparé selon son niveau de risque, pas seulement sa durée.',
    },
    {
      problem: 'Un incident reste invisible pour ceux qui arrivent après.',
      answer: 'Les citoyens le signalent, et la carte prévient les autres usagers.',
    },
    {
      problem: 'En cas de danger, chercher un numéro fait perdre du temps.',
      answer: 'L’alerte SOS s’appuie sur les contacts d’urgence déjà enregistrés.',
    },
  ];
}
