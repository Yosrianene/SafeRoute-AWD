// Types échangés avec MS3 (route-service) et types des trajets calculés.

export interface Point {
  lat: number;
  lng: number;
}

export interface Lieu extends Point {
  nom: string;
}

export interface Itinerary {
  id: number;
  userId: string;
  name: string;
  startLocation: string;
  endLocation: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  distance: number | null;
  duration: number | null;
  createdAt: string;
}

export interface ItineraryRequest {
  name: string;
  startLocation: string;
  endLocation: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  distance: number;
  duration: number;
}

export interface Favorite {
  id: number;
  itineraryId: number;
  name: string;
  createdAt: string;
}

export interface RouteHistory {
  id: number;
  itineraryId: number;
  traveledAt: string;
  durationMinutes: number | null;
}

// ----- Trajets calculés sur les vraies routes (voir trace-api.ts) -----

export type ModeTrajet = 'VOITURE' | 'MOTO' | 'TRANSPORT' | 'MARCHE' | 'VELO';

export const MODES: { value: ModeTrajet; label: string; icone: string }[] = [
  { value: 'VOITURE', label: 'Voiture', icone: '🚗' },
  { value: 'MOTO', label: 'Moto', icone: '🛵' },
  { value: 'TRANSPORT', label: 'Bus (par la route, sans horaires)', icone: '🚌' },
  { value: 'MARCHE', label: 'À pied', icone: '🚶' },
  { value: 'VELO', label: 'Vélo', icone: '🚲' },
];

export interface Etape {
  icone: string;
  texte: string; // affiché à l'écran
  voix: string; // lu à voix haute
  debutM: number; // distance entre le départ et cette étape
}

export interface Trajet {
  points: Point[];
  distanceKm: number;
  dureeMin: number;
  resume: string;
  peage: boolean;
  autoroute: boolean;
  etapes: Etape[];
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export const RISQUES: Record<RiskLevel, { label: string; badge: string }> = {
  LOW: { label: 'Risque faible', badge: 'badge badge-success' },
  MEDIUM: { label: 'Risque moyen', badge: 'badge badge-warning' },
  HIGH: { label: 'Risque élevé', badge: 'badge badge-danger' },
};

/** 1088 → « 1,1 km » */
export function distanceTexte(metres: number): string {
  if (metres < 1000) return `${Math.round(metres)} m`;
  return `${(metres / 1000).toFixed(1).replace('.', ',')} km`;
}

/** 63 → « 1 h 03 » */
export function dureeTexte(minutes: number | null): string {
  if (minutes === null) return '—';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${`${minutes % 60}`.padStart(2, '0')}`;
}
