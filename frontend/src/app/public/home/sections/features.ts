import { Component } from '@angular/core';
import { PubIcon, PubIconName } from '../../shared/pub-icon';
import { Reveal } from '../../shared/reveal';

interface Feature {
  icon: PubIconName;
  title: string;
  text: string;
  kind: 'wide' | 'third' | 'half';
  danger?: boolean;
  visual?: 'route' | 'map';
}

@Component({
  selector: 'app-features',
  imports: [PubIcon, Reveal],
  templateUrl: './features.html',
  styleUrl: './features.css',
})
export class Features {
  protected readonly features: Feature[] = [
    {
      icon: 'route',
      title: 'Itinéraires sûrs',
      text: 'Comparez plusieurs trajets et partez sur celui qui évite les zones sensibles.',
      kind: 'wide',
      visual: 'route',
    },
    {
      icon: 'map',
      title: 'Carte interactive',
      text: 'Trajets, incidents et zones à risque réunis sur une seule carte.',
      kind: 'wide',
      visual: 'map',
    },
    {
      icon: 'flag',
      title: 'Signalement d’incidents',
      text: 'Accident, route bloquée, éclairage en panne : signalez en quelques gestes.',
      kind: 'third',
    },
    {
      icon: 'radar',
      title: 'Zones à risque',
      text: 'Repérez les secteurs à éviter avant même de partir.',
      kind: 'third',
      danger: true,
    },
    {
      icon: 'sos',
      title: 'SOS d’urgence',
      text: 'Alertez vos proches enregistrés comme contacts d’urgence.',
      kind: 'third',
      danger: true,
    },
    {
      icon: 'bell',
      title: 'Notifications temps réel',
      text: 'Soyez averti quand la situation change sur votre trajet.',
      kind: 'half',
    },
    {
      icon: 'message',
      title: 'Avis citoyens',
      text: 'Lisez et partagez des retours d’expérience sur les trajets.',
      kind: 'half',
    },
  ];
}
