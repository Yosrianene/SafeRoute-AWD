// Plan de la ville, partagé par la scène 3D et par l'illustration de repli (SVG).
// Unités : x vers la droite, z vers le spectateur, y vers le haut. Aucune donnée réelle.

export type RouteKind = 'direct' | 'safe';

export interface Point {
  x: number;
  z: number;
}

export interface Zone extends Point {
  r: number;
}

export interface Building extends Point {
  w: number;
  d: number;
  h: number;
  seed: number;
}

export const PITCH = 4; // distance entre deux rues
const HALF = 5; // nombre de pâtés de maisons de chaque côté du centre

export const START: Point = { x: -12, z: 8 };
export const END: Point = { x: 12, z: -8 };

// Zones à risque : elles sont toutes les deux sur l'avenue directe
export const ZONES: Zone[] = [
  { x: -2.4, z: 1.6, r: 3.6 },
  { x: 6.9, z: -4.6, r: 2.5 },
];

const WAYPOINTS: Record<RouteKind, Point[]> = {
  direct: [START, END],
  safe: [START, { x: 4, z: 8 }, { x: 4, z: 4 }, { x: 12, z: 4 }, END],
};

// Points du trajet, avec des virages arrondis
export function routePoints(kind: RouteKind): Point[] {
  const corners = WAYPOINTS[kind];
  const radius = 1.4;
  const points: Point[] = [corners[0]];
  for (let i = 1; i < corners.length - 1; i++) {
    const before = towards(corners[i], corners[i - 1], radius);
    const after = towards(corners[i], corners[i + 1], radius);
    addLine(points, before);
    for (let step = 1; step <= 6; step++) {
      points.push(bezier(before, corners[i], after, step / 6));
    }
  }
  addLine(points, corners[corners.length - 1]);
  return points;
}

// Immeubles : toujours les mêmes (pseudo-hasard à graine fixe)
export function buildCity(simplified = false): Building[] {
  const random = mulberry32(7);
  const buildings: Building[] = [];
  const safe = WAYPOINTS.safe;

  for (let row = -HALF; row < HALF; row++) {
    for (let col = -HALF; col < HALF; col++) {
      const center = { x: (col + 0.5) * PITCH, z: (row + 0.5) * PITCH };
      const layout = Math.floor(random() * 4);
      const nx = simplified || layout === 0 || layout === 2 ? 1 : 2;
      const nz = simplified || layout === 0 || layout === 1 ? 1 : 2;
      for (let a = 0; a < nx; a++) {
        for (let b = 0; b < nz; b++) {
          const w = 2.7 / nx - (nx - 1) * 0.12;
          const d = 2.7 / nz - (nz - 1) * 0.12;
          const x = center.x + (nx === 1 ? 0 : (a - 0.5) * 1.4);
          const z = center.z + (nz === 1 ? 0 : (b - 0.5) * 1.4);
          const r1 = random();
          const r2 = random();

          // L'avenue directe coupe la ville : pas d'immeuble dessus
          const toAvenue = distanceToLine({ x, z }, START, END);
          if (toAvenue < Math.hypot(w, d) / 2 + 0.55) {
            continue;
          }

          const distance = Math.hypot(x, z);
          const edge = 1 - smooth(10, 25, distance);
          const depth = z > 0 ? 1 - 0.6 * (z / 20) : 1 + 0.3 * (-z / 20);
          let h = (0.7 + r1 * r1 * 5.4 + r2 * 0.6) * edge * depth;
          // On garde les trajets visibles : immeubles bas à proximité
          if (toAvenue < 3) {
            h = Math.min(h, 1.5);
          }
          if (distanceToPath({ x, z }, safe) < 2.6) {
            h = Math.min(h, 1.2);
          }
          if (h > 0.18) {
            buildings.push({ x, z, w, d, h, seed: r2 });
          }
        }
      }
    }
  }
  return buildings;
}

function addLine(points: Point[], to: Point): void {
  const from = points[points.length - 1];
  const steps = Math.max(1, Math.round(Math.hypot(to.x - from.x, to.z - from.z) / 0.8));
  for (let i = 1; i <= steps; i++) {
    points.push(mix(from, to, i / steps));
  }
}

function towards(from: Point, to: Point, length: number): Point {
  return mix(from, to, length / Math.hypot(to.x - from.x, to.z - from.z));
}

function bezier(a: Point, b: Point, c: Point, t: number): Point {
  return mix(mix(a, b, t), mix(b, c, t), t);
}

function mix(a: Point, b: Point, t: number): Point {
  return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
}

function smooth(min: number, max: number, value: number): number {
  const t = Math.min(1, Math.max(0, (value - min) / (max - min)));
  return t * t * (3 - 2 * t);
}

function distanceToPath(point: Point, path: Point[]): number {
  let best = Infinity;
  for (let i = 1; i < path.length; i++) {
    best = Math.min(best, distanceToLine(point, path[i - 1], path[i]));
  }
  return best;
}

function distanceToLine(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz);
  const clamped = Math.min(1, Math.max(0, t));
  return Math.hypot(p.x - a.x - dx * clamped, p.z - a.z - dz * clamped);
}

function mulberry32(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
