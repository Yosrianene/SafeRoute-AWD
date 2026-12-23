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
import { Point } from './route.model';

/** Carte d'un trajet : départ en vert, arrivée en rouge, reliés par un trait direct. */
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
  readonly pointChoisi = output<Point>();

  private readonly carteEl = viewChild.required<ElementRef<HTMLDivElement>>('carte');
  private readonly calque = L.layerGroup();
  private map?: L.Map;

  constructor() {
    effect(() => this.dessiner(this.depart(), this.arrivee()));
  }

  ngAfterViewInit(): void {
    this.map = L.map(this.carteEl().nativeElement).setView([36.8065, 10.1815], 11); // Tunis
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.map);
    this.calque.addTo(this.map);
    this.map.on('click', (e: L.LeafletMouseEvent) =>
      this.pointChoisi.emit({ lat: e.latlng.lat, lng: e.latlng.lng }),
    );
    this.dessiner(this.depart(), this.arrivee());
    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  ngOnDestroy(): void {
    this.map?.remove();
  }

  private dessiner(depart: Point | null, arrivee: Point | null): void {
    if (!this.map) return;
    this.calque.clearLayers();
    this.marqueur(depart, '#12b76a', 'Départ');
    this.marqueur(arrivee, '#dc2626', 'Arrivée');
    if (depart && arrivee) {
      const trait = L.polyline(
        [
          [depart.lat, depart.lng],
          [arrivee.lat, arrivee.lng],
        ],
        { color: '#101828', weight: 3, dashArray: '6 8' },
      ).addTo(this.calque);
      this.map.fitBounds(trait.getBounds(), { padding: [40, 40], maxZoom: 15 });
    } else if (depart ?? arrivee) {
      const p = (depart ?? arrivee)!;
      this.map.panTo([p.lat, p.lng]);
    }
  }

  private marqueur(p: Point | null, couleur: string, titre: string): void {
    if (!p) return;
    L.circleMarker([p.lat, p.lng], {
      radius: 10,
      color: '#ffffff',
      weight: 3,
      fillColor: couleur,
      fillOpacity: 1,
    })
      .bindTooltip(titre)
      .addTo(this.calque);
  }
}
