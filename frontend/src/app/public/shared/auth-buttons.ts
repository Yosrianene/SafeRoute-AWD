import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isLoggedIn, login, register } from './public-auth';

// Boutons d'authentification. Déjà connecté : un seul bouton vers le tableau de bord.
@Component({
  selector: 'app-auth-buttons',
  imports: [RouterLink],
  template: `
    @if (loggedIn) {
      <a class="pub-btn pub-btn-primary" routerLink="/app/dashboard">Ouvrir mon espace</a>
    } @else {
      <button type="button" class="pub-btn pub-btn-primary" (click)="register()">
        {{ registerLabel() }}
      </button>
      <button type="button" class="pub-btn pub-btn-ghost" (click)="login()">Se connecter</button>
    }
  `,
  styles: ':host { display: flex; flex-wrap: wrap; gap: 12px; }',
})
export class AuthButtons {
  readonly registerLabel = input('Créer un compte');
  protected readonly loggedIn = isLoggedIn();
  protected readonly login = login;
  protected readonly register = register;
}
