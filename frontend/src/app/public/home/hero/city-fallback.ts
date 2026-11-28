import { Component, input } from '@angular/core';
import { buildCity, END, Point, RouteKind, routePoints, START, ZONES } from './city-plan';

// Illustration statique de la même ville (SVG isométrique) : mobile, mouvement réduit,
// navigateur sans WebGL, ou pendant le chargement de la scène 3D.
@Component({
  selector: 'app-city-fallback',
  template: `
    <svg viewBox="-200 -118 400 246" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
      <defs>
        <radialGradient id="city-ground">
          <stop offset="0" stop-color="#123063" stop-opacity="0.9" />
          <stop offset="1" stop-color="#050b1a" stop-opacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="0" cy="0" rx="200" ry="112" fill="url(#city-ground)" />
      @for (zone of zones; track $index) {
        <ellipse
          class="zone"
          [attr.cx]="zone.x"
          [attr.cy]="zone.y"
          [attr.rx]="zone.rx"
          [attr.ry]="zone.ry"
        />
      }
      @for (block of blocks; track $index) {
        <g [attr.opacity]="block.opacity">
          <path [attr.d]="block.left" fill="#0a1a3c" />
          <path [attr.d]="block.right" fill="#0e2450" />
          <path [attr.d]="block.top" class="roof" [class.risky]="block.risky" />
        </g>
      }
      <path class="route direct" [class.active]="route() === 'direct'" [attr.d]="direct" />
      <path class="route safe" [class.active]="route() === 'safe'" [attr.d]="safe" />
      <circle class="start" [attr.cx]="start.x" [attr.cy]="start.y" r="4" />
      <path
        class="end"
        d="M0-9 7.8-4.5v9L0 9l-7.8-4.5v-9z"
        [attr.transform]="'translate(' + end.x + ' ' + (end.y - 12) + ')'"
      />
    </svg>
  `,
  styles: `
    :host,
    svg {
      display: block;
      width: 100%;
      height: 100%;
    }

    .zone {
      fill: rgba(255, 80, 100, 0.22);
      stroke: #ff5064;
      stroke-width: 1;
    }

    .roof {
      fill: #16377a;
      stroke: #2f6dff;
      stroke-width: 0.5;
    }

    .roof.risky {
      fill: #4a1c3c;
      stroke: #ff5064;
    }

    .route {
      fill: none;
      stroke-width: 3;
      stroke-linecap: round;
      stroke-linejoin: round;
      opacity: 0.25;
      transition: opacity 0.3s;
    }

    .route.active {
      opacity: 1;
    }

    .direct {
      stroke: #ff5064;
    }

    .safe {
      stroke: #3ad7ff;
    }

    .start {
      fill: #fff;
    }

    .end {
      fill: #12b76a;
    }

    @media (prefers-reduced-motion: no-preference) {
      .route.active {
        stroke-dasharray: 10 5;
        animation: flow 1.2s linear infinite;
      }
    }

    @keyframes flow {
      to {
        stroke-dashoffset: -15;
      }
    }
  `,
})
export class CityFallback {
  readonly route = input.required<RouteKind>();

  protected readonly start = project(START);
  protected readonly end = project(END);
  protected readonly direct = toPath(routePoints('direct').map((point) => project(point)));
  protected readonly safe = toPath(routePoints('safe').map((point) => project(point)));
  protected readonly zones = ZONES.map((zone) => ({
    ...project(zone),
    rx: round(zone.r * SCALE * Math.SQRT2 * COS),
    ry: round(zone.r * SCALE * Math.SQRT2 * SIN),
  }));
  protected readonly blocks = buildCity(true)
    .sort((a, b) => a.x + a.z - (b.x + b.z))
    .map(({ x, z, w, d, h }) => {
      const corner = (dx: number, dz: number, y: number) =>
        project({ x: x + (dx * w) / 2, z: z + (dz * d) / 2 }, y);
      return {
        left: toPath([corner(-1, 1, 0), corner(1, 1, 0), corner(1, 1, h), corner(-1, 1, h)], true),
        right: toPath([corner(1, 1, 0), corner(1, -1, 0), corner(1, -1, h), corner(1, 1, h)], true),
        top: toPath([corner(-1, -1, h), corner(1, -1, h), corner(1, 1, h), corner(-1, 1, h)], true),
        risky: ZONES.some((zone) => Math.hypot(zone.x - x, zone.z - z) < zone.r),
        opacity: round(Math.max(0.15, 1 - Math.hypot(x, z) / 26)),
      };
    });
}

const SCALE = 6.4;
const COS = Math.cos(Math.PI / 6);
const SIN = 0.5;

function project(point: Point, y = 0): { x: number; y: number } {
  return {
    x: round((point.x - point.z) * COS * SCALE),
    y: round((point.x + point.z) * SIN * SCALE - y * SCALE),
  };
}

function toPath(points: { x: number; y: number }[], closed = false): string {
  return 'M' + points.map((point) => `${point.x} ${point.y}`).join('L') + (closed ? 'Z' : '');
}

function round(value: number): number {
  return Math.round(value * 10) / 10;
}
