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
import { plan } from '../shared/fond-carte';
import { NIVEAUX_RISQUE, PointChaleur, ScorePoint, Zone } from './zone.model';

/** Carte des zones : un cercle par zone, un clic ailleurs demande le risque de ce point. */
@Component({
  selector: 'app-zone-map',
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
export class ZoneMap implements AfterViewInit, OnDestroy {
  zones = input<Zone[]>([]);
  chaleur = input<PointChaleur[]>([]);
  score = input<ScorePoint | null>(null);
  pointChoisi = output<{ lat: number; lng: number }>();

  private carteEl = viewChild.required<ElementRef<HTMLDivElement>>('carte');
  private map?: L.Map;
  private calqueZones = L.layerGroup();
  private calqueChaleur = L.layerGroup();
  private cercles = new Map<string, L.Circle>();

  constructor() {
    effect(() => this.dessinerZones(this.zones()));
    effect(() => this.dessinerChaleur(this.chaleur()));
    effect(() => this.afficherScore(this.score()));
  }

  ngAfterViewInit(): void {
    this.map = L.map(this.carteEl().nativeElement).setView([36.8065, 10.1815], 12); // Tunis
    plan().addTo(this.map);
    this.calqueZones.addTo(this.map);
    this.calqueChaleur.addTo(this.map);
    this.map.on('click', (e: L.LeafletMouseEvent) =>
      this.pointChoisi.emit({ lat: e.latlng.lat, lng: e.latlng.lng }),
    );
    this.dessinerZones(this.zones());
    this.dessinerChaleur(this.chaleur());
    setTimeout(() => this.map?.invalidateSize(), 0);
  }

  ngOnDestroy(): void {
    this.map?.remove();
    this.map = undefined;
  }

  /** Centre la carte sur une zone et ouvre sa bulle. Sans animation : Leaflet échoue si on quitte la page pendant. */
  montrer(zone: Zone): void {
    this.map?.setView([zone.latitude, zone.longitude], 15, { animate: false });
    this.cercles.get(zone.id)?.openPopup();
  }

  private dessinerZones(zones: Zone[]): void {
    if (!this.map) return;
    this.calqueZones.clearLayers();
    this.cercles.clear();
    for (const z of zones) {
      const niveau = NIVEAUX_RISQUE[z.level];
      const cercle = L.circle([z.latitude, z.longitude], {
        radius: z.radiusMeters,
        color: niveau.couleur,
        weight: 2,
        fillColor: niveau.couleur,
        fillOpacity: 0.3,
        bubblingMouseEvents: false, // un clic sur une zone ouvre la zone, pas le score du point
      }).bindPopup(
        `<strong>Risque ${niveau.label.toLowerCase()} · ${z.riskScore} / 100</strong>` +
          `<br>${z.incidentCount} incident(s) validé(s)` +
          `<br><small>Rayon : ${Math.round(z.radiusMeters)} m</small>`,
      );
      cercle.addTo(this.calqueZones);
      this.cercles.set(z.id, cercle);
    }
    if (zones.length) {
      const centres = zones.map((z): L.LatLngTuple => [z.latitude, z.longitude]);
      this.map.fitBounds(L.latLngBounds(centres), {
        padding: [40, 40],
        maxZoom: 15,
        animate: false,
      });
    }
  }

  private dessinerChaleur(points: PointChaleur[]): void {
    if (!this.map) return;
    this.calqueChaleur.clearLayers();
    for (const p of points) {
      L.circleMarker([p.lat, p.lng], {
        radius: 6 + p.weight * 12,
        stroke: false,
        fillColor: '#ef4444',
        fillOpacity: 0.2 + p.weight * 0.5,
        interactive: false,
      }).addTo(this.calqueChaleur);
    }
  }

  private afficherScore(s: ScorePoint | null): void {
    if (!this.map || !s) return;
    const niveau = NIVEAUX_RISQUE[s.level];
    L.popup()
      .setLatLng([s.lat, s.lng])
      .setContent(
        s.zoneId
          ? `<strong>Risque ${niveau.label.toLowerCase()} · ${s.riskScore} / 100</strong><br>Ce point est dans une zone à risque.`
          : '<strong>Aucune zone à risque ici</strong><br>Score : 0 / 100',
      )
      .openOn(this.map);
  }
}
