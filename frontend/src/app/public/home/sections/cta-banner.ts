import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isLoggedIn, login, register } from '../../shared/public-auth';

// Arrivée : panneau bleu d'inscription avec un plateau de ville en 3D.
// Les boutons gardent les actions Keycloak existantes (register / login).
@Component({
  selector: 'app-cta-banner',
  imports: [RouterLink],
  templateUrl: './cta-banner.html',
  styleUrl: './cta-banner.css',
})
export class CtaBanner {
  protected readonly loggedIn = isLoggedIn();
  protected readonly login = login;
  protected readonly register = register;
}
