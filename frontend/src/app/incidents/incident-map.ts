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
import { Incident, STATUTS, graviteLabel, typeLabel } from './incident.model';

export interface Position {
  lat: number;
  lng: number;
}

function echapper(texte: string): string {
  return texte
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

@Component({
  selector: 'app-incident-map',
  template: `<div #carte class="carte"></div>`,
  styles: [
    `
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
  ],
})
export class IncidentMap implements AfterViewInit, OnDestroy {
  incidents = input<Incident[]>([]);
  /** Si true, un clic sur la carte choisit une position. */
  selectable = input(false);
  picked = input<Position | null>(null);
  positionChoisie = output<Position>();

  private carteEl = viewChild.required<ElementRef<HTMLDivElement>>('carte');
  private map?: L.Map;
  private calque = L.layerGroup();
  private pin?: L.CircleMarker;

  constructor() {
    effect(() => this.dessiner(this.incidents()));
    effect(() => this.placerPin(this.picked()));
  }

  ngAfterViewInit(): void {
    const depart = this.picked() ?? { lat: 36.8065, lng: 10.1815 }; // Tunis par défaut
    this.map = L.map(this.carteEl().nativeElement).setView([depart.lat, depart.lng], 12);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.map);
    this.calque.addTo(this.map);

    if (this.selectable()) {
      this.map.on('click', (e: L.LeafletMouseEvent) =>
        this.positionChoisie.emit({ lat: e.latlng.lat, lng: e.latlng.lng }),
      );
    }
    this.dessiner(this.incidents());
    this.placerPin(this.picked());
    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private dessiner(liste: Incident[]) {
    if (!this.map) return;
    this.calque.clearLayers();
    const points: L.LatLngTuple[] = [];
    for (const i of liste) {
      const statut = STATUTS[i.status];
      const marqueur = L.circleMarker([i.latitude, i.longitude], {
        radius: 9,
        color: '#ffffff',
        weight: 2,
        fillColor: statut.couleur,
        fillOpacity: 0.95,
      });
      marqueur.bindPopup(
        `<strong>${echapper(typeLabel(i.type))}</strong><br>${echapper(i.description ?? '')}` +
          `<br><small>Gravité : ${graviteLabel(i.gravite)} · ${statut.label}</small>`,
      );
      marqueur.addTo(this.calque);
      points.push([i.latitude, i.longitude]);
    }
    if (points.length && !this.selectable()) {
      this.map.fitBounds(L.latLngBounds(points), { padding: [40, 40], maxZoom: 15 });
    }
  }

  private placerPin(p: Position | null) {
    if (!this.map) return;
    this.pin?.remove();
    this.pin = undefined;
    if (p) {
      this.pin = L.circleMarker([p.lat, p.lng], {
        radius: 11,
        color: '#ffffff',
        weight: 3,
        fillColor: '#101828',
        fillOpacity: 1,
      }).addTo(this.map);
      this.map.panTo([p.lat, p.lng]);
    }
  }
}
