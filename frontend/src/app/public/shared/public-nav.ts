import { Component, signal } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Logo } from '../../shared/logo';
import { AuthButtons } from './auth-buttons';
import { PubIcon } from './pub-icon';
import { scrollToSection, SECTIONS } from './sections';

// Barre de navigation des pages publiques
@Component({
  selector: 'app-public-nav',
  imports: [RouterLink, RouterLinkActive, Logo, AuthButtons, PubIcon],
  templateUrl: './public-nav.html',
  styleUrl: './public-nav.css',
  host: { '(document:keydown.escape)': 'open.set(false)' },
})
export class PublicNav {
  protected readonly sections = SECTIONS;
  protected readonly open = signal(false);

  // Sur l'accueil : on défile. Depuis Contact : le routerLink ouvre l'accueil, qui défile lui-même.
  protected go(id: string): void {
    this.open.set(false);
    scrollToSection(id);
  }
}
