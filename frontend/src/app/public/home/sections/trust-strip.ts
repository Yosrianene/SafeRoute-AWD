import { Component } from '@angular/core';

// Bandeau "données et sécurité" : 3 engagements
// TODO : vérifier que ces affirmations correspondent à notre implémentation
@Component({
  selector: 'app-trust-strip',
  templateUrl: './trust-strip.html',
  styleUrl: './trust-strip.css',
})
export class TrustStrip {
  protected readonly items = [
    {
      title: 'Position partagée en alerte',
      text: 'Elle n’est envoyée à vos proches que lorsque vous déclenchez un SOS.',
      icon: 'M7 11h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2zM8 11V7a4 4 0 0 1 8 0v4',
    },
    {
      title: 'Connexion sécurisée',
      text: 'Comptes protégés par une authentification centralisée.',
      icon: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z',
    },
    {
      title: 'Vous choisissez vos contacts',
      text: 'Ajoutez, modifiez ou retirez-les à tout moment.',
      icon: 'M12 8a3 3 0 1 1-6 0 3 3 0 1 1 6 0M3 20a6 6 0 0 1 12 0',
    },
  ];
}
