import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from '../../shared/logo';
import { scrollToSection, SECTIONS } from './sections';

// Pied de page des pages publiques (coordonnées d'exemple)
@Component({
  selector: 'app-public-footer',
  imports: [RouterLink, Logo],
  templateUrl: './public-footer.html',
  styleUrl: './public-footer.css',
})
export class PublicFooter {
  protected readonly sections = SECTIONS;
  protected readonly year = new Date().getFullYear();
  protected readonly go = scrollToSection;
}
