import { Component } from '@angular/core';

// Bandeau cyan incliné qui défile en boucle sous le hero (décoratif).
// Le contenu est répété 2 fois : la boucle recommence à -50 % sans saut.
@Component({
  selector: 'app-tape-banner',
  templateUrl: './tape-banner.html',
  styleUrl: './tape-banner.css',
  host: { 'aria-hidden': 'true' },
})
export class TapeBanner {
  protected readonly copies = [0, 1];
  protected readonly items = [
    {
      label: 'Itinéraires sûrs',
      icon: 'M6 19h10a4 4 0 0 0 0-8H8a4 4 0 0 1 0-8h10M8 19a2 2 0 1 1-4 0 2 2 0 1 1 4 0M20 3a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
    },
    { label: 'Carte interactive', icon: 'M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15M15 6v15' },
    {
      label: 'Notifications temps réel',
      icon: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
    },
    { label: 'SOS d’urgence', icon: 'M12 3l10 18H2zM12 10v5M12 18h.01' },
    { label: 'Avis citoyens', icon: 'M4 5h16v11H8l-4 4zM8 10h8M8 13h5' },
  ];
}
