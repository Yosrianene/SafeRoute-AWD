import { Incident } from '../incidents/incident.model';
import { projeter } from './geometrie';
import { RiskLevel, Trajet } from './route.model';

const RAYON_M = 200;

export interface Securite {
  incidents: Incident[];
  points: number; // somme des gravités : plus c'est haut, plus le trajet est risqué
  niveau: RiskLevel;
}

/** Sécurité d'un trajet, d'après les incidents validés (MS2) à moins de 200 m du tracé. */
export function evaluerSecurite(trajet: Trajet, incidents: Incident[]): Securite {
  const proches = incidents.filter(
    (i) =>
      i.status === 'VALIDE' &&
      projeter(trajet.points, { lat: i.latitude, lng: i.longitude }).ecartM <= RAYON_M,
  );
  const points = proches.reduce((total, i) => total + (i.gravite ?? 1), 0);
  return {
    incidents: proches,
    points,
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
