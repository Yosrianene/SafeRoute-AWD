import { Component, computed, signal } from '@angular/core';

// Arrêt 2 : carte avant/après avec une poignée à glisser, puis 3 rangées problème → solution
@Component({
  selector: 'app-compare-section',
  templateUrl: './compare-section.html',
  styleUrl: './compare-section.css',
})
export class CompareSection {
  // Position de la poignée, en % de la largeur de la carte (à gauche : sans SafeRoute)
  protected readonly cmp = signal(45);
  protected readonly clip = computed(() => `inset(0 0 0 ${this.cmp()}%)`);
  protected readonly valueText = computed(
    () => `${this.cmp()} % sans SafeRoute, ${100 - this.cmp()} % avec SafeRoute`,
  );

  protected readonly rows = [
    {
      n: '01',
      badIcon: 'M12 3l10 18H2zM12 10v5M12 18h.01',
      bad: 'On choisit sa route sans savoir ce qui s’y passe.',
      goodIcon: 'M6 19h10a4 4 0 0 0 0-8H8a4 4 0 0 1 0-8h10',
      good: 'Chaque trajet est comparé selon son niveau de risque, pas seulement sa durée.',
    },
    {
      n: '02',
      badIcon:
        'M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-3 3.6M6.6 6.6C4 8.3 3 12 3 12s4 6 9 6a9 9 0 0 0 4.4-1.1',
      bad: 'Un incident reste invisible pour ceux qui arrivent après.',
      goodIcon:
        'M12 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M3 20a6 6 0 0 1 12 0M16 4a3 3 0 0 1 0 6M21 20a6 6 0 0 0-4-5.6',
      good: 'Les citoyens signalent, et la carte prévient les autres usagers.',
    },
    {
      n: '03',
      badIcon:
        'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
      bad: 'En cas de danger, chercher un numéro fait perdre du temps.',
      goodIcon: 'M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4',
      good: 'L’alerte SOS s’appuie sur les contacts d’urgence déjà enregistrés.',
    },
  ];

  protected onSlide(event: Event): void {
    this.cmp.set(Number((event.target as HTMLInputElement).value));
  }
}
