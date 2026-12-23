import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of, timeout } from 'rxjs';
import { Etape, Lieu, ModeTrajet, Point, Trajet } from './route.model';

// Services publics fondés sur OpenStreetMap : aucun compte ni clé. Seules les coordonnées ou le
// texte cherché leur sont envoyés ; auth-interceptor.ts n'ajoute le token que sur nos URL /api.
const VALHALLA = 'https://valhalla1.openstreetmap.de/route';
const PHOTON = 'https://photon.komoot.io';
const PROFILS: Record<ModeTrajet, string> = {
  VOITURE: 'auto',
  MOTO: 'motorcycle',
  TRANSPORT: 'bus',
  MARCHE: 'pedestrian',
  VELO: 'bicycle',
};
// Côté du carré interdit autour d'un incident : environ 300 m
const DEMI_COTE = 0.00135;

export interface OptionsTrajet {
  sansAutoroute: boolean;
  sansPeage: boolean;
  eviter: Point[]; // incidents à contourner
}

export interface Manoeuvre {
  type: number; // voir la liste "maneuver types" de Valhalla
  instruction: string;
  length: number; // km
  street_names?: string[];
}

interface Parcours {
  summary: { length: number; time: number; has_toll: boolean; has_highway: boolean };
  legs: { shape: string; maneuvers: Manoeuvre[] }[];
}

export interface ValhallaReponse {
  trip: Parcours;
  alternates?: { trip: Parcours }[];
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
  trajets(
    depart: Point,
    arrivee: Point,
    mode: ModeTrajet,
    options: OptionsTrajet = { sansAutoroute: false, sansPeage: false, eviter: [] },
  ): Observable<Trajet[]> {
    const profil = PROFILS[mode];
    const json = JSON.stringify({
      locations: [depart, arrivee].map((p) => ({ lat: p.lat, lon: p.lng })),
      costing: profil,
      costing_options: {
        [profil]: {
          ...(options.sansAutoroute && { use_highways: 0 }),
          ...(options.sansPeage && { exclude_tolls: true }),
        },
      },
      alternates: 2,
      language: 'fr-FR',
      ...(options.eviter.length && { exclude_polygons: options.eviter.map(carre) }),
    });
    return this.http.get<ValhallaReponse>(VALHALLA, { params: { json } }).pipe(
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

function carre({ lat, lng }: Point): [number, number][] {
  const d = DEMI_COTE;
  return [
    [lng - d, lat - d],
    [lng + d, lat - d],
    [lng + d, lat + d],
    [lng - d, lat + d],
    [lng - d, lat - d],
  ];
}

export function lireTrajets(reponse: ValhallaReponse): Trajet[] {
  return [reponse.trip, ...(reponse.alternates ?? []).map((a) => a.trip)].map((parcours) => {
    const manoeuvres = parcours.legs.flatMap((l) => l.maneuvers);
    let debutM = 0;
    const etapes: Etape[] = [];
    for (const m of manoeuvres) {
      // 7 : la rue change de nom ; 27 : sortie de rond-point, déjà annoncée à l'entrée
      if (m.type !== 7 && m.type !== 27) {
        etapes.push({
          icone: icone(m.type),
          texte: m.instruction,
          voix: sansArabe(m.instruction),
          debutM,
        });
      }
      debutM += m.length * 1000;
    }
    return {
      points: parcours.legs.flatMap((l) => decoder(l.shape)),
      distanceKm: Math.round(parcours.summary.length * 10) / 10,
      dureeMin: Math.max(1, Math.round(parcours.summary.time / 60)),
      resume: ruesPrincipales(manoeuvres),
      peage: parcours.summary.has_toll,
      autoroute: parcours.summary.has_highway,
      etapes,
    };
  });
}

function icone(type: number): string {
  if (type >= 4 && type <= 6) return '🏁';
  if (type === 26) return '🔄';
  if ([9, 10, 11, 12, 18, 20, 23, 37].includes(type)) return '↱';
  if ([13, 14, 15, 16, 19, 21, 24, 38].includes(type)) return '↰';
  return '⬆️';
}

/** La voix française ne sait pas lire l'arabe : on retire ces noms de rue de la phrase lue. */
export function sansArabe(texte: string): string {
  return texte
    .replace(/\/?[\u0600-\u06ff][\u0600-\u06ff\d\s\-/]*/g, ' ')
    .replace(/ (pour rester sur|dans|sur|vers)(?=\s*(\.|,|et |$))/g, '')
    .replace(/\s+/g, ' ')
    .replace(/ (?=[.,])/g, '')
    .replace(/^Entrez et prenez/, 'Au rond-point, prenez')
    .trim();
}

/** Les deux rues sur lesquelles on roule le plus. */
function ruesPrincipales(manoeuvres: Manoeuvre[]): string {
  const longueurs = new Map<string, number>();
  for (const { street_names, length } of manoeuvres) {
    const rue = street_names?.[0];
    if (rue) longueurs.set(rue, (longueurs.get(rue) ?? 0) + length);
  }
  return [...longueurs]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 2)
    .map(([rue]) => rue)
    .join(' et ');
}

/** Tracé compressé de Valhalla (format "polyline", 6 décimales). */
export function decoder(trace: string): Point[] {
  const points: Point[] = [];
  let i = 0;
  let lat = 0;
  let lng = 0;
  const lire = () => {
    let valeur = 0;
    let decalage = 0;
    let octet: number;
    do {
      octet = trace.charCodeAt(i++) - 63;
      valeur |= (octet & 0x1f) << decalage;
      decalage += 5;
    } while (octet >= 0x20);
    return valeur & 1 ? ~(valeur >> 1) : valeur >> 1;
  };
  while (i < trace.length) {
    lat += lire();
    lng += lire();
    points.push({ lat: lat / 1e6, lng: lng / 1e6 });
  }
  return points;
}
