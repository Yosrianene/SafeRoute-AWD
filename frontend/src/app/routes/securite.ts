import { Incident } from '../incidents/incident.model';
import { distanceM, projeter } from './geometrie';
import { Itinerary, Point, RiskLevel, Trajet } from './route.model';

const RAYON_M = 200;
const RAYON_LIEU_M = 1000;
const MAX_CONTOURNES = 8; // limite du service de tracé

export interface Securite {
  incidents: Incident[];
  points: number; // somme des gravités : plus c'est haut, plus le trajet est risqué
  indice: number; // de 5 à 100 %, 100 = aucun incident connu
  niveau: RiskLevel;
}

/** Sécurité d'un trajet, d'après les incidents validés (MS2) à moins de 200 m du tracé. */
export function evaluerSecurite(trajet: Trajet, incidents: Incident[]): Securite {
  const proches = incidents.filter(
    (i) => i.status === 'VALIDE' && projeter(trajet.points, lieu(i)).ecartM <= RAYON_M,
  );
  const points = proches.reduce((total, i) => total + (i.gravite ?? 1), 0);
  return {
    incidents: proches,
    points,
    indice: Math.max(5, 100 - 8 * points),
    niveau: points === 0 ? 'LOW' : points <= 4 ? 'MEDIUM' : 'HIGH',
  };
}

/** Position du trajet le moins risqué ; à risque égal, le plus rapide. */
export function meilleurTrajet(trajets: Trajet[], incidents: Incident[]): number {
  const notes = trajets.map((t) => evaluerSecurite(t, incidents).points);
  return trajets.reduce(
    (m, t, i) =>
      notes[i] < notes[m] || (notes[i] === notes[m] && t.dureeMin < trajets[m].dureeMin) ? i : m,
    0,
  );
}

/** Incidents à contourner : sur un des trajets, mais pas au départ ni à l'arrivée. */
export function aContourner(trajets: Trajet[], incidents: Incident[], bouts: Point[]): Point[] {
  return incidents
    .filter((i) => trajets.some((t) => evaluerSecurite(t, [i]).points > 0))
    .filter((i) => bouts.every((b) => distanceM(b, lieu(i)) > 2 * RAYON_M))
    .sort((a, b) => (b.gravite ?? 1) - (a.gravite ?? 1))
    .slice(0, MAX_CONTOURNES)
    .map(lieu);
}

/** Nombre d'incidents validés à moins de 1 km du départ ou de l'arrivée d'un trajet enregistré. */
export function incidentsProches(t: Itinerary, incidents: Incident[]): number {
  const bouts = [
    { lat: t.startLat, lng: t.startLng },
    { lat: t.endLat, lng: t.endLng },
  ];
  return incidents.filter(
    (i) => i.status === 'VALIDE' && bouts.some((b) => distanceM(b, lieu(i)) <= RAYON_LIEU_M),
  ).length;
}

function lieu(i: Incident): Point {
  return { lat: i.latitude, lng: i.longitude };
}
