import { IconName } from '../shared/icon';

// Section "Autres services" du menu : pages gérées par d'autres microservices.
// Toutes mènent à /app/soon?service=<slug>, ce qui permet de surligner le bon item.
export interface OtherService {
  slug: string;
  label: string;
  icon: IconName;
}

export const OTHER_SERVICES: OtherService[] = [
  { slug: 'itineraires', label: 'Itinéraires', icon: 'map' },
  { slug: 'favoris', label: 'Favoris', icon: 'star' },
  { slug: 'historique', label: 'Historique', icon: 'clock' },
  { slug: 'signalements', label: 'Signalements', icon: 'flag' },
  { slug: 'sos', label: 'SOS & Urgences', icon: 'alert' },
];

export function findOtherService(slug: string | null): OtherService | undefined {
  return OTHER_SERVICES.find((service) => service.slug === slug);
}
