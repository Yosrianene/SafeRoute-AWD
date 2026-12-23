// Types échangés avec MS3 (route-service).

export interface Point {
  lat: number;
  lng: number;
}

export type RiskLevel = 'LOW' | 'MEDIUM' | 'HIGH';

export interface Itinerary {
  id: number;
  name: string;
  startLocation: string;
  endLocation: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
  distance: number | null;
  duration: number | null;
}

export interface SearchRequest {
  startLocation: string;
  endLocation: string;
  startLat: number;
  startLng: number;
  endLat: number;
  endLng: number;
}

export interface RouteOption {
  label: string;
  distanceKm: number;
  durationMinutes: number;
  safetyScore: number;
  riskLevel: RiskLevel;
  recommended: boolean;
}

export interface SearchResponse {
  itinerary: Itinerary;
  options: RouteOption[];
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
  totalDistanceKm: number;
  totalDurationMinutes: number;
  mostFrequentDestination: string;
}

export const RISQUES: Record<RiskLevel, { label: string; badge: string }> = {
  LOW: { label: 'Risque faible', badge: 'badge badge-success' },
  MEDIUM: { label: 'Risque moyen', badge: 'badge badge-warning' },
  HIGH: { label: 'Risque élevé', badge: 'badge badge-danger' },
};
