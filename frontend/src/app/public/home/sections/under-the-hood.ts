import { Component } from '@angular/core';

// À propos : l'architecture en pile 3D (clients → API Gateway + Keycloak → microservices).
// La pile s'ouvre au survol. L'id "a-propos" est celui du lien "À propos" de la navbar.
@Component({
  selector: 'app-under-the-hood',
  templateUrl: './under-the-hood.html',
  styleUrl: './under-the-hood.css',
})
export class UnderTheHood {
  protected readonly services = [
    'User',
    'Route',
    'Incident',
    'Risk Zone',
    'SOS',
    'Notification',
    'Feedback',
  ];
  // 7 cases dans la couche du bas : 6 services + 1 en rouge (SOS)
  protected readonly cells = [0, 1, 2, 3, 4, 5];
}
