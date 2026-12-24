import { Point } from './route.model';

const METRES_PAR_DEGRE = 111_320;

export function distanceM(a: Point, b: Point): number {
  const cosLat = Math.cos((((a.lat + b.lat) / 2) * Math.PI) / 180);
  return Math.hypot((b.lng - a.lng) * cosLat, b.lat - a.lat) * METRES_PAR_DEGRE;
}

export interface Projection {
  ecartM: number; // distance entre la position et le tracé
  parcouruM: number; // distance déjà parcourue sur le tracé
}

/** Point du tracé le plus proche de p, en ignorant ce qui est avant "depuisM". */
export function projeter(trace: Point[], p: Point, depuisM = 0): Projection {
  let meilleur: Projection = { ecartM: Infinity, parcouruM: 0 };
  let cumul = 0;
  for (let i = 1; i < trace.length; i++) {
    const a = trace[i - 1];
    const b = trace[i];
    const longueur = distanceM(a, b);
    if (cumul + longueur >= depuisM) {
      const cosLat = Math.cos((a.lat * Math.PI) / 180);
      const bx = (b.lng - a.lng) * cosLat;
      const by = b.lat - a.lat;
      const px = (p.lng - a.lng) * cosLat;
      const py = p.lat - a.lat;
      const carre = bx * bx + by * by;
      const t = carre ? Math.max(0, Math.min(1, (px * bx + py * by) / carre)) : 0;
      const ecartM = Math.hypot(px - t * bx, py - t * by) * METRES_PAR_DEGRE;
      if (ecartM < meilleur.ecartM) meilleur = { ecartM, parcouruM: cumul + t * longueur };
    }
    cumul += longueur;
  }
  return meilleur;
}

export function longueurM(trace: Point[]): number {
  return trace.reduce((total, p, i) => (i ? total + distanceM(trace[i - 1], p) : 0), 0);
}

/** Position après "metres" sur le tracé. */
export function pointA(trace: Point[], metres: number): Point {
  let reste = metres;
  for (let i = 1; i < trace.length; i++) {
    const a = trace[i - 1];
    const b = trace[i];
    const longueur = distanceM(a, b);
    if (longueur && reste <= longueur) {
      const t = reste / longueur;
      return { lat: a.lat + (b.lat - a.lat) * t, lng: a.lng + (b.lng - a.lng) * t };
    }
    reste -= longueur;
  }
  return trace[trace.length - 1];
}
