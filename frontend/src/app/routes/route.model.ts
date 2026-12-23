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

export interface RouteStats {
  totalTrips: number;
  savedItinerariesCount: number;
  totalDistanceKm: number;
  totalDurationMinutes: number;
  mostFrequentDestination: string;
}

// ----- Trajets calculés sur les vraies routes (voir trace-api.ts) -----

export type ModeTrajet = 'VOITURE' | 'VELO' | 'MARCHE';

export const MODES: { value: ModeTrajet; label: string }[] = [
  { value: 'VOITURE', label: '🚗 Voiture' },
  { value: 'VELO', label: '🚲 Vélo' },
  { value: 'MARCHE', label: '🚶 Marche' },
];

export interface Etape {
  texte: string; // affiché à l'écran
  voix: string; // lu à voix haute
  debutM: number; // distance entre le départ et cette étape
}

export interface Trajet {
  points: Point[];
  distanceKm: number;
  dureeMin: number;
  resume: string;
  etapes: Etape[];
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export const RISQUES: Record<RiskLevel, { label: string; badge: string }> = {
  LOW: { label: 'Risque faible', badge: 'badge badge-success' },
  MEDIUM: { label: 'Risque moyen', badge: 'badge badge-warning' },
  HIGH: { label: 'Risque élevé', badge: 'badge badge-danger' },
};
