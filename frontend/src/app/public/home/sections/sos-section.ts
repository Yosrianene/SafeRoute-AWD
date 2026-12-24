import { Component, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { isLoggedIn } from '../../shared/public-auth';
import { scrollToSection } from '../../shared/sections';

// Arrêt 5 : téléphone 3D avec un bouton SOS de DÉMONSTRATION.
// Le bouton change seulement l'affichage : aucun appel au vrai service SOS.
@Component({
  selector: 'app-sos-section',
  imports: [RouterLink],
  templateUrl: './sos-section.html',
  styleUrl: './sos-section.css',
})
export class SosSection {
  protected readonly alerted = signal(false);
  protected readonly loggedIn = isLoggedIn();
  protected readonly go = scrollToSection;
  protected readonly contacts = ['Contact 1', 'Contact 2'];

  protected toggle(): void {
    this.alerted.update((value) => !value);
  }
}
