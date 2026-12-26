import { Incident } from '../incidents/incident.model';
import { Zone } from '../zones/zone.model';
import { distanceM, projeter } from './geometrie';
import { Itinerary, Point, RiskLevel, Trajet } from './route.model';

const RAYON_M = 200;
const RAYON_LIEU_M = 1000;
const MAX_CONTOURNES = 8; // limite du service de tracé

export interface Securite {
  incidents: Incident[];
  zones: Zone[]; // zones de MS5 traversées, la plus dangereuse d'abord
  points: number; // somme des gravités des incidents proches
  risque: number; // score MS5 de la pire zone traversée, de 0 à 100
  indice: number; // 100 - risque, comme dans MS3
  niveau: RiskLevel;
}

const NIVEAUX: Record<Zone['level'], RiskLevel> = { FAIBLE: 'LOW', MOYEN: 'MEDIUM', ELEVE: 'HIGH' };

/** Sécurité d'un trajet : zones à risque traversées (MS5) et incidents validés à moins de 200 m (MS2). */
export function evaluerSecurite(trajet: Trajet, incidents: Incident[], zones: Zone[]): Securite {
  const proches = incidents.filter(
    (i) => i.status === 'VALIDE' && projeter(trajet.points, lieu(i)).ecartM <= RAYON_M,
  );
  const traversees = zones
    .filter((z) => projeter(trajet.points, lieu(z)).ecartM <= z.radiusMeters)
    .sort((a, b) => b.riskScore - a.riskScore);
  const pire = traversees.at(0);
  const risque = pire?.riskScore ?? 0;
  return {
    incidents: proches,
    zones: traversees,
    points: proches.reduce((total, i) => total + (i.gravite ?? 1), 0),
    risque,
    indice: 100 - risque,
    niveau: pire ? NIVEAUX[pire.level] : 'LOW',
  };
}

/** Position du trajet le moins risqué (zones, puis incidents) ; à risque égal, le plus rapide. */
export function meilleurTrajet(trajets: Trajet[], incidents: Incident[], zones: Zone[]): number {
  const notes = trajets.map((t) => {
    const { risque, points } = evaluerSecurite(t, incidents, zones);
    return [risque, points, t.dureeMin];
  });
  return notes.reduce((m, note, i) => {
    const difference = note.map((v, k) => v - notes[m][k]).find((d) => d !== 0) ?? 0;
    return difference < 0 ? i : m;
  }, 0);
}

/** Incidents à contourner : sur un des trajets, mais pas au départ ni à l'arrivée. */
export function aContourner(trajets: Trajet[], incidents: Incident[], bouts: Point[]): Point[] {
  return incidents
    .filter((i) => trajets.some((t) => evaluerSecurite(t, [i], []).points > 0))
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

function lieu(i: Incident | Zone): Point {
  return { lat: i.latitude, lng: i.longitude };
}
