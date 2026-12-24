import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isLoggedIn, login, register } from './public-auth';
import { scrollToSection } from './sections';

// Pied de page des pages publiques (accueil et Contact).
// Liens de section : depuis Contact, le routerLink ouvre l'accueil qui défile lui-même.
@Component({
  selector: 'app-public-footer',
  imports: [RouterLink],
  templateUrl: './public-footer.html',
  styleUrl: './public-footer.css',
})
export class PublicFooter {
  protected readonly discover = [
    { id: 'fonctionnement', label: 'Comment ça marche' },
    { id: 'fonctionnalites', label: 'Fonctionnalités' },
    { id: 'sos', label: 'SOS' },
  ];
  protected readonly year = new Date().getFullYear();
  protected readonly loggedIn = isLoggedIn();
  protected readonly go = scrollToSection;
  protected readonly login = login;
  protected readonly register = register;
}
