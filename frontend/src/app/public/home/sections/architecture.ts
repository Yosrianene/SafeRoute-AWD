import { Component, computed, signal } from '@angular/core';
import { PubIcon, PubIconName } from '../../shared/pub-icon';
import { Reveal } from '../../shared/reveal';

interface Service {
  name: string;
  icon: PubIconName;
  role: string;
}

const SERVICES: Service[] = [
  { name: 'User', icon: 'user', role: 'Comptes, profils, préférences et contacts d’urgence.' },
  { name: 'Incident', icon: 'flag', role: 'Signalement et suivi des incidents.' },
  { name: 'Route', icon: 'route', role: 'Recherche et comparaison des itinéraires.' },
  { name: 'SOS', icon: 'sos', role: 'Alertes envoyées aux contacts d’urgence.' },
  { name: 'Risk Zone', icon: 'radar', role: 'Repérage des zones à risque.' },
  { name: 'Feedback', icon: 'message', role: 'Avis des citoyens sur les trajets.' },
  { name: 'Notification', icon: 'bell', role: 'Alertes en temps réel.' },
];

// Les 7 microservices disposés autour de l'API Gateway
@Component({
  selector: 'app-architecture',
  imports: [PubIcon, Reveal],
  templateUrl: './architecture.html',
  styleUrl: './architecture.css',
})
export class Architecture {
  protected readonly selected = signal(0);
  protected readonly current = computed(() => this.nodes[this.selected()]);

  // Position en pourcentage sur un cercle, en partant du haut
  protected readonly nodes = SERVICES.map((service, index) => {
    const angle = (index / SERVICES.length) * 2 * Math.PI - Math.PI / 2;
    return {
      ...service,
      x: Math.round((50 + Math.cos(angle) * 39) * 100) / 100,
      y: Math.round((50 + Math.sin(angle) * 39) * 100) / 100,
    };
  });
}
