import { Component, OnInit, AfterViewInit, Output, EventEmitter, Input, OnDestroy, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import * as L from 'leaflet';
import { GeoService, NavigationStep, RouteGeometry, MultiRouteResponse, TravelMode } from '../../services/geo.service';
import { VoiceService } from '../../services/voice.service';
import { Itinerary, SafeRoute } from '../../models/route.models';

export interface RiskZoneOnMap {
  name: string;
  lat: number;
  lng: number;
  radius: number;
  level: 'Faible' | 'Moyen' | 'Élevé' | 'Très élevé';
  color: string;
  icon: string;
  description: string;
}

@Component({
  selector: 'app-map',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './map.component.html',
  styleUrls: ['./map.component.css']
})
export class MapComponent implements OnInit, AfterViewInit, OnChanges, OnDestroy {
  @Input() selectedItinerary: Itinerary | null = null;
  @Input() safeAnalysis: SafeRoute | null = null;
  @Input() travelMode: TravelMode = 'driving';
  @Input() avoidHighways: boolean = false;
  @Input() avoidTolls: boolean = false;
  @Input() avoidNight: boolean = false;
  @Input() preferSafeRoute: boolean = true;
  
  @Output() pointsSelected = new EventEmitter<{
    start: { lat: number; lng: number; name: string };
    end: { lat: number; lng: number; name: string };
    distanceKm: number;
    durationMin: number;
    steps: NavigationStep[];
    primaryRoute: RouteGeometry;
    alternatives: RouteGeometry[];
  }>();

  private map!: L.Map;
  public startMarker: L.Marker | null = null;
  public endMarker: L.Marker | null = null;
  public primaryRouteLine: L.Polyline | null = null;
  public alternativeRouteLines: L.Polyline[] = [];
  private riskCircles: L.Circle[] = [];
  private userAccuracyCircle: L.Circle | null = null;

  // Noms d'adresses propres (sans balises HTML)
  public startLocationName: string = 'Votre position, Ariana';
  public endLocationName: string = 'Avenue Habib Bourguiba, Tunis Centre';

  // Calques de carte Google Maps (Plan vs Satellite Haute Résolution)
  private streetLayer!: L.TileLayer;
  private satelliteLayer!: L.TileLayer;
  private labelsLayer!: L.TileLayer;
  public currentLayerType: 'streets' | 'satellite' = 'streets'; // Par défaut Plan style Google Maps

  // Véhicule / Piéton de navigation en direct
  private navCarMarker: L.Marker | null = null;
  private navigationTimer: any = null;
  private routeCoordinates: [number, number][] = []; // coords de la route active
  private navCoordIndex: number = 0;

  // GPS watchId pour la géolocalisation réelle
  private gpsWatchId: number | null = null;
  public isNavigating: boolean = false;
  public currentStepIndex: number = 0;
  public currentStep: NavigationStep | null = null;
  public currentStepsList: NavigationStep[] = [];
  public remainingDistanceKm: number = 8.4;
  public remainingTimeMin: number = 22;
  public currentRouteSummary: string = 'via Axe Sécurisé (Évite Bab Saadoun)';
  public isNavPaused: boolean = false;
  public totalDistanceKm: number = 4.7;
  public totalDurationMin: number = 9;

  // État de sélection (par défaut 'end' car le départ est déjà initialisé)
  public clickMode: 'start' | 'end' = 'end';
  public selectionStatus: string = 'Cliquez sur la carte pour définir la destination';

  // Zones à risque réelles
  public riskZones: RiskZoneOnMap[] = [
    {
      name: 'Bab Saadoun (Travaux & Ralentissements)',
      lat: 36.8080,
      lng: 10.1580,
      radius: 450,
      level: 'Très élevé',
      color: '#ef4444',
      icon: '⚠️',
      description: 'Zone dangereuse évitée par SafeRoute'
    },
    {
      name: 'Bab El Assel (Accidents fréquents)',
      lat: 36.8140,
      lng: 10.1700,
      radius: 350,
      level: 'Très élevé',
      color: '#ef4444',
      icon: '🚗',
      description: 'Zone à risque critique contournée'
    },
    {
      name: 'Cité Ennasr 2 (Congestion)',
      lat: 36.8520,
      lng: 10.1650,
      radius: 400,
      level: 'Élevé',
      color: '#f97316',
      icon: '🚗',
      description: 'Accidents fréquents signalés'
    }
  ];

  constructor(
    private geoService: GeoService,
    public voiceService: VoiceService
  ) {}

  ngOnInit(): void {}

  ngOnChanges(changes: SimpleChanges): void {
    if (!this.map) return;
    if (changes['travelMode'] || changes['avoidHighways'] || changes['avoidTolls'] || changes['avoidNight'] || changes['preferSafeRoute']) {
      this.traceRealRoutes();
    }
  }

  ngAfterViewInit(): void {
    this.initMap();
  }

  ngOnDestroy(): void {
    this.stopNavigation();
  }

  private initMap(): void {
    this.map = L.map('map', {
      center: [36.8450, 10.1750],
      zoom: 13,
      zoomControl: false,
      attributionControl: true,
      preferCanvas: true,
      zoomSnap: 0.5,
      zoomDelta: 1,
      wheelDebounceTime: 40,
    });

    // 1. Calque Authentique Google Maps Streets
    // Affiche TOUS les lieux réels de Tunisie : restaurants, commerces, mosquées, écoles, hôpitaux, stations-service
    this.streetLayer = L.tileLayer(
      'https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=fr',
      {
        maxZoom: 20,
        subdomains: ['0', '1', '2', '3'],
        attribution: '&copy; Google Maps'
      }
    );

    // 2. Calque Google Maps Satellite Hybride HD
    // Imagerie satellite Google + superposition des routes et repères
    this.satelliteLayer = L.tileLayer(
      'https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}&hl=fr',
      {
        maxZoom: 20,
        subdomains: ['0', '1', '2', '3'],
        attribution: '&copy; Google Maps Satellite'
      }
    );

    // Par défaut : mode Plan Google Maps
    this.streetLayer.addTo(this.map);

    this.renderRiskZones();

    this.map.on('click', (e: L.LeafletMouseEvent) => {
      this.handleMapClick(e.latlng.lat, e.latlng.lng);
    });

    setTimeout(() => {
      this.map.invalidateSize();
      this.loadDemoSafeRoute();
    }, 300);
  }

  /**
   * Bascule entre le mode Plan Google Maps et Satellite HD
   */
  toggleMapLayer(): void {
    if (this.currentLayerType === 'streets') {
      this.map.removeLayer(this.streetLayer);
      this.satelliteLayer.addTo(this.map);
      this.currentLayerType = 'satellite';
    } else {
      this.map.removeLayer(this.satelliteLayer);
      this.streetLayer.addTo(this.map);
      this.currentLayerType = 'streets';
    }
  }

  public flyTo(lat: number, lng: number, zoom: number = 16): void {
    if (this.map) {
      this.map.flyTo([lat, lng], zoom, { duration: 1.2 });
    }
  }

  private renderRiskZones(): void {
    this.riskZones.forEach(zone => {
      const circle = L.circle([zone.lat, zone.lng], {
        color: zone.color,
        fillColor: zone.color,
        fillOpacity: 0.25,
        weight: 2,
        radius: zone.radius
      }).addTo(this.map);

      const icon = L.divIcon({
        className: 'risk-marker-icon',
        html: `<div class="risk-pulse" style="border-color: ${zone.color}; background: ${zone.color};"><span>${zone.icon}</span></div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14]
      });

      L.marker([zone.lat, zone.lng], { icon: icon })
        .addTo(this.map)
        .bindPopup(`<b>⚠️ ${zone.name}</b><br>Niveau de risque : <b>${zone.level}</b><br>${zone.description}`);

      this.riskCircles.push(circle);
    });
  }

  private loadDemoSafeRoute(): void {
    // Ne charger la démo initiale QUE si aucun point n'a été défini !
    if (this.startMarker || this.endMarker) {
      return;
    }
    const start = { lat: 36.8720, lng: 10.1710, name: 'Votre position, Ariana' };
    const end = { lat: 36.8925, lng: 10.1580, name: 'Eagle Soccer Club, Cebalat Ben Ammar' };

    this.setStartLocation(start.lat, start.lng, start.name);
    this.setEndLocation(end.lat, end.lng, end.name);
    this.traceRealRoutes();
  }

  public invalidateSize(): void {
    if (this.map) {
      setTimeout(() => this.map.invalidateSize(), 50);
    }
  }

  handleMapClick(lat: number, lng: number): void {
    this.geoService.reverseGeocode(lat, lng).subscribe(addressName => {
      const cleanAddr = this.cleanName(addressName) || `Point (${lat.toFixed(4)}, ${lng.toFixed(4)})`;
      if (this.clickMode === 'start' && !this.startMarker) {
        this.setStartLocation(lat, lng, cleanAddr);
        this.clickMode = 'end';
        this.selectionStatus = 'Départ défini. Cliquez pour choisir la DESTINATION.';
      } else {
        // Par défaut (comme Google Maps) : un clic sur la carte définit la destination et trace l'itinéraire
        this.setEndLocation(lat, lng, cleanAddr);
        this.clickMode = 'end';
        this.selectionStatus = 'Destination définie : ' + cleanAddr;
        this.traceRealRoutes(true);
      }
    });
  }

  setStartLocation(lat: number, lng: number, name: string): void {
    this.startLocationName = this.cleanName(name);

    if (this.startMarker) {
      this.map.removeLayer(this.startMarker);
    }

    const startIcon = L.divIcon({
      className: 'gmap-pin-container',
      html: `<div class="gmap-pin gmap-start"><div class="gmap-inner-dot"></div></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    this.startMarker = L.marker([lat, lng], { icon: startIcon })
      .addTo(this.map)
      .bindPopup(`<b>Départ :</b><br>${this.startLocationName}`);
  }

  setEndLocation(lat: number, lng: number, name: string): void {
    this.endLocationName = this.cleanName(name);

    if (this.endMarker) {
      this.map.removeLayer(this.endMarker);
    }

    const endIcon = L.divIcon({
      className: 'gmap-pin-container',
      html: `<div class="gmap-pin gmap-dest"></div>`,
      iconSize: [28, 36],
      iconAnchor: [14, 36]
    });

    this.endMarker = L.marker([lat, lng], { icon: endIcon })
      .addTo(this.map)
      .bindPopup(`<b>Destination :</b><br>${this.endLocationName}`);
  }

  setTravelMode(mode: TravelMode): void {
    this.travelMode = mode;
    this.traceRealRoutes();
  }

  traceRealRoutes(fitRouteBounds: boolean = true): void {
    if (!this.startMarker || !this.endMarker) return;

    const start = this.startMarker.getLatLng();
    const end = this.endMarker.getLatLng();

    if (this.primaryRouteLine) this.map.removeLayer(this.primaryRouteLine);
    this.alternativeRouteLines.forEach(l => this.map.removeLayer(l));
    this.alternativeRouteLines = [];

    this.geoService.getRoutesByMode(
      start.lat,
      start.lng,
      end.lat,
      end.lng,
      this.travelMode,
      this.preferSafeRoute,
      this.avoidHighways,
      this.avoidTolls,
      this.avoidNight
    ).subscribe((res: MultiRouteResponse) => {
      const primary = res.primaryRoute;
      const isWalking = this.travelMode === 'walking';
      
      // Stocker les coordonnées pour l'animation GPS
      this.routeCoordinates = primary.coordinates as [number, number][];
      this.navCoordIndex = 0;

      // 1. Tracé Sécurisé (VERT Émeraude SafeRoute qui évite les zones à risque)
      this.primaryRouteLine = L.polyline(primary.coordinates, {
        color: isWalking ? '#10b981' : '#059669',
        weight: isWalking ? 6 : 7,
        opacity: 0.95,
        lineCap: 'round',
        lineJoin: 'round',
        dashArray: isWalking ? '3, 14' : undefined
      }).addTo(this.map);

      // 2. Tracé direct alternatif (Gris/Bleu qui traverse les risques)
      res.alternativeRoutes.forEach(alt => {
        const altLine = L.polyline(alt.coordinates, {
          color: '#3b82f6',
          weight: 5,
          opacity: 0.7,
          lineCap: 'round',
          lineJoin: 'round',
          dashArray: '6, 8'
        }).addTo(this.map);

        this.alternativeRouteLines.push(altLine);
      });

      this.currentStepsList = primary.steps;
      this.remainingDistanceKm = primary.distanceKm;
      this.remainingTimeMin = primary.durationMin;
      this.totalDistanceKm = primary.distanceKm;
      this.totalDurationMin = primary.durationMin;
      this.currentRouteSummary = primary.summaryName;

      if (fitRouteBounds) {
        const bounds = L.latLngBounds([start, end]);
        this.map.fitBounds(bounds, { padding: [50, 50] });
      }

      this.pointsSelected.emit({
        start: {
          lat: start.lat,
          lng: start.lng,
          name: this.startLocationName
        },
        end: {
          lat: end.lat,
          lng: end.lng,
          name: this.endLocationName
        },
        distanceKm: primary.distanceKm,
        durationMin: primary.durationMin,
        steps: primary.steps,
        primaryRoute: primary,
        alternatives: res.alternativeRoutes
      });
    });
  }

  // ══════════════════════════════════════════════════════════════════════════
  // MODE GUIDAGE GPS EN DIRECT AVEC VOIX ET VUE RUE RÉELLE
  // ══════════════════════════════════════════════════════════════════════════
  startGPSNavigation(): void {
    if (!this.startMarker || !this.endMarker) return;

    // Si les coordonnées de route ne sont pas encore prêtes, tracer d'abord
    if (this.routeCoordinates.length === 0) {
      this.traceRealRoutes();
      setTimeout(() => this.startGPSNavigation(), 350);
      return;
    }

    const startCoord = this.routeCoordinates[0];
    if (!startCoord) return;

    this.isNavigating = true;
    this.isNavPaused = false;
    this.currentStepIndex = 0;
    this.navCoordIndex = 0;

    // Déverrouiller AudioContext dans le geste utilisateur
    this.voiceService.unlock();

    // Masquer le marqueur de départ bleu pour éviter les doublons avec le curseur GPS
    if (this.startMarker && this.map.hasLayer(this.startMarker)) {
      this.map.removeLayer(this.startMarker);
    }

    // Choisir l'avatar de navigation selon le mode actif
    const emoji = this.travelMode === 'walking' ? '🚶' :
                  this.travelMode === 'bicycling' ? '🚲' :
                  this.travelMode === 'motorcycle' ? '🛵' :
                  this.travelMode === 'transit' ? '🚌' : '🚗';

    if (this.navCarMarker) {
      this.map.removeLayer(this.navCarMarker);
    }

    const navIcon = L.divIcon({
      className: 'gps-cursor-icon',
      html: `<div class="gps-moving-dot">
               <span class="pulse-ring"></span>
               <div class="dot-core">${emoji}</div>
             </div>`,
      iconSize: [44, 44],
      iconAnchor: [22, 22]
    });

    this.navCarMarker = L.marker(startCoord, { icon: navIcon }).addTo(this.map);
    this.map.setView(startCoord, 17, { animate: true });

    // Initialiser les étapes si besoin
    if (!this.currentStepsList || this.currentStepsList.length === 0) {
      this.currentStepsList = [
        { instruction: 'Dirigez-vous vers ' + this.endLocationName, distanceMeters: 200, durationSeconds: 30, icon: 'straight', location: startCoord },
        { instruction: 'Continuez sur l\'axe sécurisé SafeRoute', distanceMeters: Math.round(this.remainingDistanceKm * 1000 - 300), durationSeconds: this.remainingTimeMin * 60, icon: 'straight', location: startCoord },
        { instruction: 'Vous êtes arrivé à votre destination', distanceMeters: 50, durationSeconds: 15, icon: 'arrive', location: [this.endMarker.getLatLng().lat, this.endMarker.getLatLng().lng] }
      ];
    }

    this.currentStep = this.currentStepsList[0];

    // Annoncer la 1re instruction vocalement
    setTimeout(() => {
      if (this.currentStep) {
        this.voiceService.speak(this.currentStep.instruction);
      }
    }, 600);

    // Lancer la navigation dynamique fluide le long du tracé réel
    this._startSimulatedNav();

    // Suivi GPS réel avec garde de proximité (évite de téléporter le curseur loin du trajet sur PC)
    if (navigator.geolocation) {
      this.gpsWatchId = navigator.geolocation.watchPosition(
        (pos) => this._onRealGPS(pos),
        () => {},
        { enableHighAccuracy: true, maximumAge: 2000, timeout: 5000 }
      );
    }
  }

  /** Mise à jour depuis le GPS réel (utilisé uniquement si l'utilisateur est sur la route) */
  private _onRealGPS(pos: GeolocationPosition): void {
    if (!this.isNavigating || this.routeCoordinates.length === 0) return;
    const lat = pos.coords.latitude;
    const lng = pos.coords.longitude;

    const currentRouteCoord = this.routeCoordinates[this.navCoordIndex] || this.routeCoordinates[0];
    const dist = this._coordDist([lat, lng], currentRouteCoord);

    // Si le GPS réel est à moins de 80 m et que l'utilisateur roule/marche vraiment, suivre sa position
    // Sinon, laisser la simulation fluide piloter pour ne pas casser la démo
    if (dist < 0.0008 && pos.coords.speed && pos.coords.speed > 0.8) {
      if (this.navCarMarker) {
        this.navCarMarker.setLatLng([lat, lng]);
        this.map.panTo([lat, lng], { animate: true, duration: 0.6 });
      }
    }
  }

  /** Navigation simulée fluide le long de la route calculée */
  private _startSimulatedNav(): void {
    if (this.navigationTimer) clearInterval(this.navigationTimer);
    const totalCoords = this.routeCoordinates.length;
    if (totalCoords === 0) return;

    const stepInterval = 650; // ms
    const perTick = Math.max(1, Math.floor(totalCoords / Math.max(14, this.currentStepsList.length * 6)));

    this.navigationTimer = setInterval(() => {
      this.advanceNavCoord(perTick);
    }, stepInterval);
  }

  /**
   * Avance le marqueur GPS de `n` coordonnées le long de la route réelle.
   */
  private advanceNavCoord(n: number): void {
    if (!this.isNavigating || this.isNavPaused || this.routeCoordinates.length === 0) return;

    this.navCoordIndex = Math.min(this.navCoordIndex + n, this.routeCoordinates.length - 1);
    const coord = this.routeCoordinates[this.navCoordIndex];

    if (this.navCarMarker && coord) {
      this.navCarMarker.setLatLng(coord);
      this.map.panTo(coord, { animate: true, duration: 0.6 });
    }

    // Calcul dynamique de la distance et du temps restants
    const progress = this.navCoordIndex / (this.routeCoordinates.length - 1);
    const remainingFraction = Math.max(0, 1 - progress);

    this.remainingDistanceKm = +(this.totalDistanceKm * remainingFraction).toFixed(1);
    this.remainingTimeMin = Math.max(1, Math.round(this.totalDurationMin * remainingFraction));

    // Décompte vers l'étape suivante
    if (this.currentStepsList.length > 1) {
      const nextStepIdx = this.currentStepIndex + 1;
      if (nextStepIdx < this.currentStepsList.length) {
        const nextStep = this.currentStepsList[nextStepIdx];
        if (nextStep.location && nextStep.location[0] !== 0) {
          const distToNext = this._coordDist(coord, nextStep.location);
          if (this.currentStep) {
            this.currentStep.distanceMeters = Math.max(15, Math.round(distToNext * 111000));
          }

          if (distToNext < 0.0007) { // ~75m
            this.currentStepIndex = nextStepIdx;
            this.currentStep = nextStep;
            this.voiceService.speak(nextStep.instruction);
          }
        }
      }
    }

    // Fin de parcours
    if (this.navCoordIndex >= this.routeCoordinates.length - 1) {
      this.voiceService.speak("Vous êtes arrivé à votre destination !");
      setTimeout(() => this.stopNavigation(), 1500);
    }
  }

  toggleNavPause(): void {
    if (!this.isNavigating) return;
    this.isNavPaused = !this.isNavPaused;
    if (this.isNavPaused) {
      if (this.navigationTimer) {
        clearInterval(this.navigationTimer);
        this.navigationTimer = null;
      }
      this.voiceService.speak("Guidage en pause");
    } else {
      this._startSimulatedNav();
      this.voiceService.speak("Reprise du guidage");
    }
  }

  private _coordDist(a: [number, number], b: [number, number]): number {
    return Math.sqrt(Math.pow(a[0] - b[0], 2) + Math.pow(a[1] - b[1], 2));
  }

  nextNavigationStep(): void {
    if (!this.isNavigating) return;

    if (this.currentStepIndex < this.currentStepsList.length - 1) {
      this.currentStepIndex++;
      this.currentStep = this.currentStepsList[this.currentStepIndex];

      this.voiceService.speak(this.currentStep.instruction);

      // Sauter à la position du step sur la carte
      if (this.currentStep.location && this.currentStep.location[0] !== 0) {
        if (this.navCarMarker) {
          this.navCarMarker.setLatLng(this.currentStep.location);
        }
        this.map.panTo(this.currentStep.location, { animate: true, duration: 1.0 });

        const target = this.currentStep.location;
        let closestIdx = this.navCoordIndex;
        let minDist = Infinity;
        for (let i = this.navCoordIndex; i < this.routeCoordinates.length; i++) {
          const d = this._coordDist(this.routeCoordinates[i], target);
          if (d < minDist) { minDist = d; closestIdx = i; }
        }
        this.navCoordIndex = closestIdx;
      }
    } else {
      this.voiceService.speak("Vous êtes arrivé à votre destination !");
      this.stopNavigation();
    }
  }

  stopNavigation(): void {
    this.isNavigating = false;
    this.isNavPaused = false;

    // Arrêter simulation
    if (this.navigationTimer) {
      clearInterval(this.navigationTimer);
      this.navigationTimer = null;
    }

    // Arrêter géolocalisation réelle
    if (this.gpsWatchId !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(this.gpsWatchId);
      this.gpsWatchId = null;
    }

    if (this.navCarMarker) {
      this.map.removeLayer(this.navCarMarker);
      this.navCarMarker = null;
    }

    // Réafficher le marqueur de départ (caché pendant la navigation)
    if (this.startMarker && !this.map.hasLayer(this.startMarker)) {
      this.startMarker.addTo(this.map);
    }

    if (this.startMarker && this.endMarker) {
      const bounds = L.latLngBounds([this.startMarker.getLatLng(), this.endMarker.getLatLng()]);
      this.map.fitBounds(bounds, { padding: [50, 50] });
    }
  }

  repeatVoiceInstruction(): void {
    if (this.currentStep) {
      this.voiceService.speak(this.currentStep.instruction);
    }
  }

  zoomIn(): void { this.map.zoomIn(); }
  zoomOut(): void { this.map.zoomOut(); }

  public showUserAccuracyCircle(lat: number, lng: number): void {
    if (!this.map) return;
    if (this.userAccuracyCircle) {
      this.map.removeLayer(this.userAccuracyCircle);
    }
    this.userAccuracyCircle = L.circle([lat, lng], {
      radius: 120,
      color: '#1a73e8',
      weight: 1.5,
      opacity: 0.5,
      fillColor: '#1a73e8',
      fillOpacity: 0.14
    }).addTo(this.map);
  }

  locateUser(): void {
    this.geoService.getCurrentLocation().then(pos => {
      this.flyTo(pos.lat, pos.lng, 16);
      this.showUserAccuracyCircle(pos.lat, pos.lng);
      this.geoService.reverseGeocode(pos.lat, pos.lng).subscribe(name => {
        const cleanName = this.cleanName(name);
        this.setStartLocation(pos.lat, pos.lng, cleanName || 'Votre position');
        if (this.startMarker) {
          this.startMarker.openPopup();
        }
        this.clickMode = 'end';
        this.selectionStatus = 'Position GPS détectée. Cliquez sur la carte pour choisir la destination.';
        if (this.endMarker) {
          // Recalculer le trajet sans annuler le zoom sur votre position actuelle
          this.traceRealRoutes(false);
        }
      });
    });
  }

  private cleanName(str: string): string {
    if (!str) return '';
    return str
      .replace(/<[^>]*>/g, '')
      .replace('Destination :', '')
      .replace('Départ :', '')
      .replace('Arrivée :', '')
      .replace(/Votre position\s*\(([^)]+)\)/gi, '$1')
      .replace(/Délégation\s+[^,]*,?/gi, '')
      .replace(/Gouvernorat\s+[^,]*,?/gi, '')
      .replace(/Municipalité\s+[^,]*,?/gi, '')
      .replace(/Arrondissement\s+[^,]*,?/gi, '')
      .replace(/,\s*Tunisie$/i, '')
      .replace(/\s+/g, ' ')
      .trim();
  }
}
