import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { Incident, typeLabel } from '../incidents/incident.model';
import { plan, satellite } from '../shared/fond-carte';
import { Icon } from '../shared/icon';
import { NIVEAUX_RISQUE, Zone } from '../zones/zone.model';
import { Point, Trajet, distanceTexte, dureeTexte } from './route.model';

/** Carte d'un trajet : départ, arrivée, tracés possibles, incidents proches et position GPS. */
@Component({
  selector: 'app-route-map',
  imports: [Icon],
  template: `
    <div #carte class="carte"></div>
    <button type="button" class="vue" [class.plan]="vueSatellite()" (click)="changerVue()">
      {{ vueSatellite() ? 'Plan' : 'Satellite' }}
    </button>
    @if (interactif()) {
      <button
        type="button"
        class="localiser"
        title="Partir de ma position"
        aria-label="Partir de ma position"
        (click)="localiser.emit()"
      >
        <app-icon name="locate" />
      </button>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: block;
      height: 100%;
    }
    .carte {
      width: 100%;
      height: 100%;
      min-height: 320px;
      border-radius: 18px;
    }
    button {
      position: absolute;
      z-index: 800;
      border: 0;
      background: #fff;
      box-shadow: 0 2px 8px rgba(15, 23, 42, 0.25);
      color: var(--sr-text);
      font: inherit;
      font-size: 12px;
      font-weight: 700;
      cursor: pointer;
    }
    .vue {
      bottom: 16px;
      left: 16px;
      width: 76px;
      height: 76px;
      padding: 0 0 6px;
      border: 2px solid #fff;
      border-radius: 10px;
      background: #fff
        url('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/11/799/1081')
        top / 100% 52px no-repeat;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }
    .vue.plan {
      background-image: url('https://tile.openstreetmap.org/11/1081/799.png');
    }
    .localiser {
      right: 10px;
      bottom: 104px;
      display: flex;
      align-items: center;
      justify-content: center;
      width: 36px;
      height: 36px;
      border-radius: 50%;
    }
  `,
})
export class RouteMap implements AfterViewInit, OnDestroy {
  readonly depart = input<Point | null>(null);
  readonly arrivee = input<Point | null>(null);
  readonly trajets = input<Trajet[]>([]);
  readonly choisi = input(0);
  readonly incidents = input<Incident[]>([]);
  /** Zones à risque (MS5), dessinées sous les trajets. */
  readonly zones = input<Zone[]>([]);
  readonly position = input<Point | null>(null);
  /** Icône du moyen de transport, dans la bulle de durée. */
  readonly icone = input('');
  readonly interactif = input(false);
  readonly localiser = output<void>();
  readonly pointChoisi = output<Point>();
  readonly trajetChoisi = output<number>();

  private readonly carteEl = viewChild.required<ElementRef<HTMLDivElement>>('carte');
  private readonly risques = L.layerGroup();
  private readonly traces = L.layerGroup();
  private readonly dangers = L.layerGroup();
  private readonly suivi = L.layerGroup();
  private readonly fonds = { plan: plan(), satellite: satellite() };
  protected readonly vueSatellite = signal(false);
  private map?: L.Map;

  constructor() {
    effect(() => this.dessinerZones());
    effect(() => this.dessinerTraces());
    effect(() => this.dessinerIncidents());
    effect(() => this.suivre());
    effect(() => this.cadrer());
  }

  ngAfterViewInit(): void {
    this.map = L.map(this.carteEl().nativeElement, { zoomControl: false });
    this.map.setView([36.8065, 10.1815], 11); // Tunis
    L.control.zoom({ position: 'bottomright' }).addTo(this.map);
    this.fonds.plan.addTo(this.map);
    for (const calque of [this.risques, this.traces, this.dangers, this.suivi]) {
      calque.addTo(this.map);
    }
    this.map.on('click', (e: L.LeafletMouseEvent) =>
      this.pointChoisi.emit({ lat: e.latlng.lat, lng: e.latlng.lng }),
    );
    setTimeout(() => {
      this.map?.invalidateSize();
      this.cadrer();
    });
  }

  ngOnDestroy(): void {
    this.map?.remove();
    this.map = undefined;
  }

  protected changerVue(): void {
    this.vueSatellite.update((v) => !v);
    const { plan, satellite } = this.fonds;
    (this.vueSatellite() ? plan : satellite).remove();
    if (this.map) (this.vueSatellite() ? satellite : plan).addTo(this.map);
  }

  private dessinerZones(): void {
    this.risques.clearLayers();
    for (const z of this.zones()) {
      const { couleur, label } = NIVEAUX_RISQUE[z.level];
      L.circle([z.latitude, z.longitude], {
        radius: z.radiusMeters,
        color: couleur,
        weight: 1,
        fillColor: couleur,
        fillOpacity: 0.2,
      })
        .bindTooltip(`Zone à risque ${label.toLowerCase()} · ${z.riskScore} / 100`)
        .addTo(this.risques)
        .bringToBack();
    }
  }

  private dessinerTraces(): void {
    this.traces.clearLayers();
    const choisi = this.choisi();
    const lignes = this.trajets().map((t, i) =>
      L.polyline(t.points, {
        color: i === choisi ? '#0f766e' : '#94a3b8',
        weight: i === choisi ? 6 : 5,
        opacity: i === choisi ? 0.9 : 0.7,
        bubblingMouseEvents: false,
      }).on('click', () => this.trajetChoisi.emit(i)),
    );
    // Le trajet choisi est dessiné en dernier, donc au-dessus des autres
    lignes.sort((a, b) => a.options.weight! - b.options.weight!);
    for (const ligne of lignes) ligne.addTo(this.traces);
    const trajet = this.trajets()[choisi];
    if (trajet) {
      L.tooltip({ permanent: true, direction: 'top' })
        .setLatLng(trajet.points[Math.floor(trajet.points.length / 2)])
        .setContent(
          `<strong>${this.icone()} ${dureeTexte(trajet.dureeMin)}</strong><br>${distanceTexte(trajet.distanceKm * 1000)}`,
        )
        .addTo(this.traces);
    }
    this.rond(this.depart(), '#0284c7', 'Départ', this.traces);
    this.rond(this.arrivee(), '#dc2626', 'Arrivée', this.traces);
  }

  private dessinerIncidents(): void {
    this.dangers.clearLayers();
    for (const i of this.incidents()) {
      const p = { lat: i.latitude, lng: i.longitude };
      this.rond(p, '#f59e0b', typeLabel(i.type), this.dangers);
    }
  }

  private suivre(): void {
    this.suivi.clearLayers();
    const p = this.position();
    if (!p) return;
    this.rond(p, '#2563eb', 'Votre position', this.suivi);
    this.map?.setView(p, Math.max(this.map.getZoom(), 15), { animate: false });
  }

  private cadrer(): void {
    const trajet = this.trajets()[this.choisi()];
    const points = trajet?.points ?? [this.depart(), this.arrivee()].filter((p) => p !== null);
    if (!this.map || !points.length) return;
    this.map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
  }

  private rond(p: Point | null, couleur: string, titre: string, calque: L.LayerGroup): void {
    if (!p) return;
    L.circleMarker(p, {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: couleur,
      fillOpacity: 1,
    })
      .bindTooltip(titre)
      .addTo(calque);
  }
}
