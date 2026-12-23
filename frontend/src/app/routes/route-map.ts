import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  effect,
  input,
  output,
  viewChild,
} from '@angular/core';
import * as L from 'leaflet';
import { Incident, typeLabel } from '../incidents/incident.model';
import { Point, Trajet } from './route.model';

/** Carte d'un trajet : départ, arrivée, tracés possibles, incidents proches et position GPS. */
@Component({
  selector: 'app-route-map',
  template: `<div #carte class="carte"></div>`,
  styles: `
    :host {
      display: block;
      height: 100%;
    }
    .carte {
      width: 100%;
      height: 100%;
      min-height: 320px;
      border-radius: 12px;
    }
  `,
})
export class RouteMap implements AfterViewInit, OnDestroy {
  readonly depart = input<Point | null>(null);
  readonly arrivee = input<Point | null>(null);
  readonly trajets = input<Trajet[]>([]);
  readonly choisi = input(0);
  readonly incidents = input<Incident[]>([]);
  readonly position = input<Point | null>(null);
  readonly pointChoisi = output<Point>();
  readonly trajetChoisi = output<number>();

  private readonly carteEl = viewChild.required<ElementRef<HTMLDivElement>>('carte');
  private readonly traces = L.layerGroup();
  private readonly dangers = L.layerGroup();
  private readonly suivi = L.layerGroup();
  private map?: L.Map;

  constructor() {
    effect(() => this.dessinerTraces());
    effect(() => this.dessinerIncidents());
    effect(() => this.suivre());
    effect(() => this.cadrer());
  }

  ngAfterViewInit(): void {
    this.map = L.map(this.carteEl().nativeElement).setView([36.8065, 10.1815], 11); // Tunis
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.map);
    for (const calque of [this.traces, this.dangers, this.suivi]) calque.addTo(this.map);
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

  private dessinerTraces(): void {
    this.traces.clearLayers();
    const choisi = this.choisi();
    const lignes = this.trajets().map((t, i) =>
      L.polyline(t.points, {
        color: i === choisi ? '#047857' : '#98a2b3',
        weight: i === choisi ? 6 : 5,
        opacity: i === choisi ? 0.9 : 0.7,
        bubblingMouseEvents: false,
      }).on('click', () => this.trajetChoisi.emit(i)),
    );
    // Le trajet choisi est dessiné en dernier, donc au-dessus des autres
    lignes.sort((a, b) => a.options.weight! - b.options.weight!);
    for (const ligne of lignes) ligne.addTo(this.traces);
    this.rond(this.depart(), '#12b76a', 'Départ', this.traces);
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
