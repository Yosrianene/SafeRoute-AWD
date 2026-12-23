import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, timeout } from 'rxjs';
import { Etape, Lieu, ModeTrajet, Point, Trajet } from './route.model';

// Services publics d'OpenStreetMap : aucun compte ni clé. Seules les coordonnées ou le texte
// cherché leur sont envoyés ; auth-interceptor.ts n'ajoute le token que sur nos URL /api.
const OSRM = 'https://routing.openstreetmap.de';
const PHOTON = 'https://photon.komoot.io';
const PROFILS: Record<ModeTrajet, string> = {
  VOITURE: 'routed-car',
  VELO: 'routed-bike',
  MARCHE: 'routed-foot',
};

export interface OsrmStep {
  name: string;
  ref?: string;
  distance: number;
  maneuver: { type: string; modifier?: string; exit?: number };
}

export interface OsrmReponse {
  routes: {
    distance: number;
    duration: number;
    geometry: { coordinates: [number, number][] };
    legs: { summary: string; steps: OsrmStep[] }[];
  }[];
}

interface PhotonReponse {
  features: {
    geometry: { coordinates: [number, number] };
    properties: Record<string, string | undefined>;
  }[];
}

@Injectable({ providedIn: 'root' })
export class TraceApi {
  private readonly http = inject(HttpClient);

  /** Trajets réels entre deux points : le meilleur d'abord, puis les alternatives s'il y en a. */
  trajets(depart: Point, arrivee: Point, mode: ModeTrajet): Observable<Trajet[]> {
    const url =
      `${OSRM}/${PROFILS[mode]}/route/v1/driving/` +
      `${depart.lng},${depart.lat};${arrivee.lng},${arrivee.lat}` +
      '?overview=full&geometries=geojson&alternatives=true&steps=true';
    return this.http.get<OsrmReponse>(url).pipe(
      timeout(15_000),
      map((r) => lireTrajets(r)),
    );
  }

  /** Adresses de Tunisie ; liste vide si le service ne répond pas. */
  lieux(texte: string): Observable<Lieu[]> {
    const params = { q: texte, limit: 6, lang: 'fr', bbox: '7.5,30.2,11.6,37.6' };
    return this.http.get<PhotonReponse>(`${PHOTON}/api/`, { params }).pipe(
      timeout(5_000),
      map((r) => r.features.filter((f) => f.properties['countrycode'] === 'TN').map(lireLieu)),
      catchError(() => of([])),
    );
  }

  /** Nom du lieu le plus proche ; les coordonnées si on ne le trouve pas. */
  nomDuPoint(p: Point): Observable<string> {
    const params = { lat: p.lat, lon: p.lng, lang: 'fr' };
    return this.http.get<PhotonReponse>(`${PHOTON}/reverse`, { params }).pipe(
      timeout(5_000),
      map((r) => (r.features.length ? lireLieu(r.features[0]).nom : coordonnees(p))),
      catchError(() => of(coordonnees(p))),
    );
  }
}

export function coordonnees(p: Point): string {
  return `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
}

function lireLieu(f: PhotonReponse['features'][number]): Lieu {
  const p = f.properties;
  const parties = [p['name'] ?? p['street'], p['district'], p['city'] ?? p['state']];
  const nom = [...new Set(parties.filter(Boolean))].join(', ') || 'Lieu sans nom';
  return { nom, lat: f.geometry.coordinates[1], lng: f.geometry.coordinates[0] };
}

export function lireTrajets(reponse: OsrmReponse): Trajet[] {
  return reponse.routes.map((r) => {
    let debutM = 0;
    const etapes: Etape[] = [];
    for (const step of r.legs.flatMap((l) => l.steps)) {
      const phrase = instruction(step);
      if (phrase) etapes.push({ ...phrase, debutM });
      debutM += step.distance;
    }
    return {
      points: r.geometry.coordinates.map(([lng, lat]) => ({ lat, lng })),
      distanceKm: Math.round(r.distance / 100) / 10,
      dureeMin: Math.max(1, Math.round(r.duration / 60)),
      resume: r.legs.map((l) => l.summary).join(', '),
      etapes,
    };
  });
}

function instruction(step: OsrmStep): { texte: string; voix: string } | null {
  const { type, modifier = '', exit } = step.maneuver;
  const cote = modifier.includes('left')
    ? 'à gauche'
    : modifier.includes('right')
      ? 'à droite'
      : '';
  let action: string;
  if (type === 'depart') action = 'Démarrez';
  else if (type === 'arrive') return phrase('Vous êtes arrivé à destination', '');
  else if (type === 'roundabout' || type === 'rotary')
    action = exit
      ? `Au rond-point, prenez la ${exit === 1 ? '1re' : `${exit}e`} sortie`
      : 'Prenez le rond-point';
  // La sortie est déjà annoncée à l'entrée du rond-point
  else if (type.startsWith('exit ')) return null;
  else if (modifier === 'uturn') action = 'Faites demi-tour';
  else if (type === 'fork' || type === 'off ramp')
    action = cote ? `Serrez ${cote}` : 'Continuez tout droit';
  // Simple changement de nom de rue : rien à faire pour le conducteur
  else if (type === 'new name') return null;
  else if (!cote) action = 'Continuez tout droit';
  else action = modifier.includes('slight') ? `Tournez légèrement ${cote}` : `Tournez ${cote}`;
  return phrase(action, [step.name, step.ref && `(${step.ref})`].filter(Boolean).join(' '));
}

function phrase(action: string, rue: string): { texte: string; voix: string } {
  const texte = rue ? `${action} : ${rue}` : action;
  // La voix française ne sait pas lire l'arabe : on n'annonce alors que la direction
  return { texte, voix: /[\u0600-\u06ff]/.test(rue) ? action : texte };
}
