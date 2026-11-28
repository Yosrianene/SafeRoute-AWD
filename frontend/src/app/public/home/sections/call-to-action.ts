import { Component } from '@angular/core';
import { AuthButtons } from '../../shared/auth-buttons';
import { Reveal } from '../../shared/reveal';

// Dernier appel à l'action avant le pied de page
@Component({
  selector: 'app-call-to-action',
  imports: [AuthButtons, Reveal],
  template: `
    <section class="pub-section">
      <div class="box" appReveal>
        <div>
          <h2 class="pub-title">Prêt à choisir un trajet plus sûr&nbsp;?</h2>
          <p class="pub-lead">Créez votre compte et ajoutez vos contacts d’urgence.</p>
        </div>
        <app-auth-buttons />
      </div>
    </section>
  `,
  styles: `
    .box {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 28px;
      padding: clamp(32px, 5vw, 64px);
      border: 1px solid rgba(58, 215, 255, 0.35);
      border-radius: 24px;
      background:
        radial-gradient(70% 140% at 100% 0%, rgba(58, 215, 255, 0.3), transparent 60%),
        linear-gradient(120deg, #0d2a78, #0a1a44);
    }

    .box .pub-lead {
      margin-top: 12px;
      color: #c9d8f5;
    }
  `,
})
export class CallToAction {}
