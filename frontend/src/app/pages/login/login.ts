import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { APP_URL } from '../../config';
import { keycloak } from '../../keycloak';
import { Icon } from '../../shared/icon';
import { Logo } from '../../shared/logo';

// Page d'accueil publique : envoie vers Keycloak pour se connecter ou créer un compte
@Component({
  selector: 'app-login',
  imports: [Icon, Logo],
  templateUrl: './login.html',
})
export class Login {
  private readonly redirectUri = APP_URL + '/app/dashboard';

  constructor() {
    // Déjà connecté (session Keycloak active) : on va directement au tableau de bord
    if (keycloak.authenticated) {
      inject(Router).navigateByUrl('/app/dashboard');
    }
  }

  protected login(): void {
    keycloak.login({ redirectUri: this.redirectUri });
  }

  protected register(): void {
    keycloak.register({ redirectUri: this.redirectUri });
  }
}
