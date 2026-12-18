import { Component, OnInit, OnDestroy, ViewChild, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Subject, Subscription } from 'rxjs';
import { debounceTime, switchMap } from 'rxjs/operators';
import { RouteService } from './services/route.service';
import { GeoService, GeoSearchResult, NavigationStep, RouteGeometry, TravelMode } from './services/geo.service';
import { VoiceService } from './services/voice.service';
import { MapComponent } from './components/map/map.component';
import {
  Itinerary,
  ItineraryRequest,
  Favorite,
  RouteHistory,
  SafeRoute
} from './models/route.models';

export interface PlaceCardData {
  title: string;
  category: string;
  rating: number;
  reviewsCount: number;
  address: string;
  plusCode: string;
  phone: string;
  photoUrl: string;
  location: { lat: number; lng: number };
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, FormsModule, MapComponent],
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit, OnDestroy {
  @ViewChild(MapComponent) mapComponent!: MapComponent;

  // Profil Utilisateur Citoyen SafeRoute
  userName: string = 'Yosri Anene';
  userRole: string = 'Citoyen';
  currentUserId: number = 101;

  // Navigation latérale : 'dashboard' | 'itineraires' | 'favoris' | 'historique'
  currentNav: 'dashboard' | 'itineraires' | 'favoris' | 'historique' = 'dashboard';

  // Mode de transport actif (Google Maps Style)
  activeMode: TravelMode = 'driving';

  // Estimations des durées par mode
  modeDurations = {
    driving: '18 min',
    motorcycle: '16 min',
    transit: '35 min',
    walking: '1 h 6 min',
    bicycling: '18 min'
  };

  // Recherche d'adresses précises (Google Maps style pour la Tunisie)
  startQuery: string = 'Votre position, Ariana';
  endQuery: string = 'Eagle Soccer Club, W54H+MM4, Cebalat';
  
  startCoordinates = { lat: 36.8720, lng: 10.1710 };
  endCoordinates = { lat: 36.8925, lng: 10.1580 };

  startSuggestions: GeoSearchResult[] = [];
  endSuggestions: GeoSearchResult[] = [];
  topSearchQuery: string = '';
  topSearchResults: GeoSearchResult[] = [];

  // Fiche détaillée du lieu sélectionné (Style Google Maps)
  selectedPlace: PlaceCardData | null = {
    title: 'Eagle soccer club',
    category: 'Complexe & Axe RN8 • Ariana',
    rating: 5.0,
    reviewsCount: 1,
    address: 'Cebalat Ben Ammar, Ariana, Tunisie',
    plusCode: 'W54H+MM4, Cebalat Ben Ammar',
    phone: '54 831 108',
    photoUrl: 'https://images.unsplash.com/photo-1465447142348-e9952c393450?w=600&auto=format&fit=crop&q=80',
    location: { lat: 36.8925, lng: 10.1580 }
  };
  showPlaceDetails: boolean = false;

  // Données de route et guidage Google Maps
  primaryRoute: RouteGeometry | null = null;
  alternativeRoutes: RouteGeometry[] = [];
  showRouteDetails: boolean = false;
  currentNavigationSteps: NavigationStep[] = [];

  distanceKm: number = 4.7;
  durationMin: number = 9;

  // Préférences d'itinéraire avancées
  avoidHighways: boolean = false;
  avoidNight: boolean = false;
  avoidTolls: boolean = false;
  preferSafeRoute: boolean = true;

  // État de connexion au backend
  backendOnline: boolean = false;
  isEurekaUp: boolean = false;
  isBackendUp: boolean = false;
  isCalculating: boolean = false;
  isLocating: boolean = false;
  notificationMessage: string | null = null;

  // Timer pour ping périodique
  private statusPingInterval: any;

  // Données persistées
  itinerariesList: Itinerary[] = [];
  favoritesList: Favorite[] = [];
  historyList: RouteHistory[] = [];
  private deletedItineraryIds: Set<number> = new Set<number>();
  activeSafeRoute: SafeRoute | null = null;
  savedItinerary: Itinerary | null = null;

  // Incidents récents pour le dashboard
  recentIncidents = [
    { type: 'Accident léger', location: 'Avenue Habib Bourguiba, Tunis', level: 'Très élevé', time: 'Il y a 15 min', icon: '🚗' },
    { type: 'Éclairage défectueux', location: 'Rue de Marseille, Tunis', level: 'Moyen', time: 'Il y a 32 min', icon: '💡' },
    { type: 'Travaux sur la chaussée', location: 'Boulevard de la Terre, Ariana', level: 'Élevé', time: 'Il y a 1 h', icon: '⚠️' }
  ];

  constructor(
    private routeService: RouteService,
    public geoService: GeoService,
    public voiceService: VoiceService
  ) {}

  private startSearch$ = new Subject<string>();
  private endSearch$ = new Subject<string>();
  private topSearch$ = new Subject<string>();
  private searchSubs = new Subscription();

  ngOnInit(): void {
    this.loadDeletedItinerariesFromStorage();
    this.loadItinerariesFromStorage();
    this.loadFavoritesFromStorage();
    this.loadHistoryFromStorage();
    this.pingServicesStatus();              // statut indépendant de la BD
    this.refreshAllData();
    // Ping toutes les 10 secondes
    this.statusPingInterval = setInterval(() => this.pingServicesStatus(), 10000);

    // Pipelines RxJS switchMap : annulent automatiquement les anciennes requêtes pour une recherche ultra-fluide
    this.searchSubs.add(
      this.startSearch$.pipe(
        debounceTime(110),
        switchMap(q => this.geoService.searchTunisiaAddress(q))
      ).subscribe(results => { this.startSuggestions = results; })
    );
    this.searchSubs.add(
      this.endSearch$.pipe(
        debounceTime(110),
        switchMap(q => this.geoService.searchTunisiaAddress(q))
      ).subscribe(results => { this.endSuggestions = results; })
    );
    this.searchSubs.add(
      this.topSearch$.pipe(
        debounceTime(110),
        switchMap(q => this.geoService.searchTunisiaAddress(q))
      ).subscribe(results => { this.topSearchResults = results; })
    );
  }

  ngOnDestroy(): void {
    if (this.statusPingInterval) {
      clearInterval(this.statusPingInterval);
    }
    this.searchSubs.unsubscribe();
  }

  // ── Vérifie Eureka + Backend via /actuator/health (sans BD) ───────────────
  private pingServicesStatus(): void {
    this.routeService.checkBackendHealth().subscribe({
      next: (res) => {
        // Le backend répond → les deux sont UP
        this.isBackendUp = true;
        this.backendOnline = true;
        // Profiter du ping backend pour rafraîchir les données
        this.refreshAllData();
      },
      error: () => {
        this.isBackendUp = false;
        this.backendOnline = false;
      }
    });

    this.routeService.checkEurekaHealth().subscribe({
      next: () => { this.isEurekaUp = true; },
      error: () => { this.isEurekaUp = false; }
    });
  }

  checkMicroservice(): void {
    this.routeService.getAllItineraries().subscribe({
      next: () => {
        this.backendOnline = true;
      },
      error: () => { this.backendOnline = false; }
    });
  }

  // ── Maintenir l'AudioContext actif à chaque interaction utilisateur ──────
  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    this.voiceService.unlock();
    const target = event.target as HTMLElement;
    const isInsidePlanner = target.closest('.google-inputs-box') !== null;
    const isInsideTopSearch = target.closest('.search-bar-container') !== null;
    if (!isInsidePlanner) {
      this.startSuggestions = [];
      this.endSuggestions = [];
    }
    if (!isInsideTopSearch) {
      this.topSearchResults = [];
    }
  }

  refreshAllData(): void {
    this.routeService.getItinerariesByUser(this.currentUserId).subscribe({
      next: (data) => {
        if (Array.isArray(data)) {
          // Base MySQL (userId=101) = source de vérité unique, triée du plus récent au plus ancien
          this.itinerariesList = [...data].sort((a, b) => (b.id || 0) - (a.id || 0));
          this.saveItinerariesToStorage();
        }
      },
      error: () => {
        this.loadItinerariesFromStorage();
        this.itinerariesList = this.itinerariesList.filter(i => !i.id || !this.deletedItineraryIds.has(i.id));
      }
    });

    this.routeService.getFavoritesByUser(this.currentUserId).subscribe({
      next: (data) => {
        if (Array.isArray(data)) {
          this.favoritesList = data;
          this.saveFavoritesToStorage();
        }
      },
      error: () => {
        this.loadFavoritesFromStorage();
      }
    });

    this.routeService.getHistoryByUser(this.currentUserId).subscribe({
      next: (data) => {
        if (Array.isArray(data)) {
          this.historyList = data;
          this.saveHistoryToStorage();
        }
      },
      error: () => {
        this.loadHistoryFromStorage();
      }
    });
  }

  switchNav(nav: 'dashboard' | 'itineraires' | 'favoris' | 'historique'): void {
    this.currentNav = nav;
    this.refreshAllData();
    if (nav === 'dashboard' && this.mapComponent) {
      this.mapComponent.invalidateSize();
    }
  }

  // ── Sélection du Mode de Transport (Google Maps Style) ─────────────────────
  selectTransportMode(mode: TravelMode): void {
    this.activeMode = mode;
    if (this.mapComponent) {
      this.mapComponent.setTravelMode(mode);
    }
    const modeName = mode === 'walking' ? 'À pied' : mode === 'bicycling' ? 'À vélo' : mode === 'motorcycle' ? 'En moto' : mode === 'transit' ? 'En transports' : 'En voiture';
    this.showToast(`Mode : ${modeName}`);
  }

  // ── Recherche d'adresses fluide & rapide avec debouncing ─────────────────
  private startSearchTimer: any = null;
  private endSearchTimer: any = null;
  private topSearchTimer: any = null;

  onStartSearchFocus(): void {
    if (!this.startQuery || this.startQuery.trim().length === 0) {
      this.startSuggestions = this.geoService.popularTunisiaPlaces.slice(0, 6);
    } else {
      this.onStartSearchChange();
    }
  }

  onStartSearchChange(): void {
    this.startSearch$.next(this.startQuery || '');
  }

  selectStartSuggestion(result: GeoSearchResult): void {
    this.startQuery = this.formatAddressName(result.display_name);
    this.startCoordinates = { lat: parseFloat(result.lat), lng: parseFloat(result.lon) };
    this.startSuggestions = [];

    if (this.mapComponent) {
      this.mapComponent.setStartLocation(this.startCoordinates.lat, this.startCoordinates.lng, this.startQuery);
      this.mapComponent.flyTo(this.startCoordinates.lat, this.startCoordinates.lng, 16);
      this.mapComponent.traceRealRoutes();
    }
  }

  onEndSearchFocus(): void {
    if (!this.endQuery || this.endQuery.trim().length === 0) {
      this.endSuggestions = this.geoService.popularTunisiaPlaces.slice(0, 6);
    } else {
      this.onEndSearchChange();
    }
  }

  onEndSearchChange(): void {
    this.endSearch$.next(this.endQuery || '');
  }

  selectEndSuggestion(result: GeoSearchResult): void {
    this.endQuery = this.formatAddressName(result.display_name);
    this.endCoordinates = { lat: parseFloat(result.lat), lng: parseFloat(result.lon) };
    this.endSuggestions = [];

    this.updatePlaceCard(result);

    if (this.mapComponent) {
      this.mapComponent.setEndLocation(this.endCoordinates.lat, this.endCoordinates.lng, this.endQuery);
      this.mapComponent.flyTo(this.endCoordinates.lat, this.endCoordinates.lng, 16);
      this.mapComponent.traceRealRoutes();
    }
  }

  onTopSearchFocus(): void {
    if (!this.topSearchQuery || this.topSearchQuery.trim().length === 0) {
      this.topSearchResults = this.geoService.popularTunisiaPlaces.slice(0, 7);
    } else {
      this.onTopSearchChange();
    }
  }

  onTopSearchChange(): void {
    if (this.topSearchQuery.trim().length >= 1) {
      this.topSearch$.next(this.topSearchQuery);
    } else {
      this.topSearchResults = this.geoService.popularTunisiaPlaces.slice(0, 7);
    }
  }

  selectTopSearchResult(result: GeoSearchResult): void {
    const lat = parseFloat(result.lat);
    const lng = parseFloat(result.lon);
    this.endQuery = this.formatAddressName(result.display_name);
    this.endCoordinates = { lat, lng };
    this.topSearchResults = [];
    this.topSearchQuery = '';

    this.updatePlaceCard(result);
    this.showPlaceDetails = true;

    if (this.mapComponent) {
      this.mapComponent.setEndLocation(lat, lng, this.endQuery);
      this.mapComponent.flyTo(lat, lng, 16);
      this.mapComponent.traceRealRoutes();
    }
  }

  private updatePlaceCard(result: GeoSearchResult): void {
    const isEagle = result.display_name.toLowerCase().includes('eagle');
    const nameLower = result.display_name.toLowerCase();

    // Images 100% cohérentes avec SafeRoute (Routes, Autoroutes, Navigation GPS & Mobilité Urbaine)
    let photoUrl = 'https://images.unsplash.com/photo-1465447142348-e9952c393450?w=600&auto=format&fit=crop&q=80';
    if (nameLower.includes('4021') || nameLower.includes('sousse') || nameLower.includes('autoroute') || nameLower.includes('hammam')) {
      photoUrl = 'https://images.unsplash.com/photo-1519642918688-7e43b19245d8?w=600&auto=format&fit=crop&q=80';
    } else if (nameLower.includes('esprit') || nameLower.includes('insat') || nameLower.includes('universit') || nameLower.includes('campus') || nameLower.includes('ariana')) {
      photoUrl = 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=600&auto=format&fit=crop&q=80';
    } else if (nameLower.includes('marsa') || nameLower.includes('sidi bou') || nameLower.includes('plage') || nameLower.includes('carthage')) {
      photoUrl = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80';
    } else if (nameLower.includes('lac') || nameLower.includes('lake')) {
      photoUrl = 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&auto=format&fit=crop&q=80';
    } else if (nameLower.includes('ben arous') || nameLower.includes('tunis') || nameLower.includes('centre')) {
      photoUrl = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80';
    }

    this.selectedPlace = {
      title: result.display_name.split(',')[0],
      category: isEagle ? 'Terrain de football' : (result.subtitle || 'Lieu d\'intérêt'),
      rating: 5.0,
      reviewsCount: isEagle ? 1 : 12,
      address: result.display_name,
      plusCode: isEagle ? 'W54H+MM4, Cebalat Ben Ammar' : `${result.lat.substring(0, 5)}, ${result.lon.substring(0, 5)}`,
      phone: isEagle ? '54 831 108' : '+216 71 000 000',
      photoUrl: photoUrl,
      location: { lat: parseFloat(result.lat), lng: parseFloat(result.lon) }
    };
  }

  setAsDestinationAndSearch(place: PlaceCardData): void {
    this.endQuery = this.formatAddressName(place.title);
    this.endCoordinates = { lat: place.location.lat, lng: place.location.lng };
    if (this.mapComponent) {
      this.mapComponent.setEndLocation(place.location.lat, place.location.lng, this.endQuery);
      this.mapComponent.traceRealRoutes();
    }
    this.showToast(`🧭 Destination définie : ${place.title}. Calcul de l'itinéraire sécurisé...`);
  }

  onImageError(event: any, type: string = 'place'): void {
    if (event && event.target) {
      event.target.src = this.getFallbackImageSvg(type);
    }
  }

  getFallbackImageSvg(type: string = 'place'): string {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="300" viewBox="0 0 600 300">
      <defs>
        <linearGradient id="bgGrad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="#0f172a"/>
          <stop offset="60%" stop-color="#1e293b"/>
          <stop offset="100%" stop-color="#064e3b"/>
        </linearGradient>
        <linearGradient id="roadGrad" x1="0%" y1="100%" x2="50%" y2="0%">
          <stop offset="0%" stop-color="#10b981" stop-opacity="0.8"/>
          <stop offset="100%" stop-color="#34d399" stop-opacity="0.2"/>
        </linearGradient>
      </defs>
      <rect width="600" height="300" fill="url(#bgGrad)"/>
      <circle cx="500" cy="80" r="45" fill="#10b981" opacity="0.12"/>
      <circle cx="100" cy="200" r="70" fill="#3b82f6" opacity="0.08"/>
      <path d="M0,250 Q300,160 600,220 L600,300 L0,300 Z" fill="#047857" opacity="0.35"/>
      <path d="M220,300 L285,130 L315,130 L380,300 Z" fill="url(#roadGrad)"/>
      <line x1="300" y1="140" x2="300" y2="300" stroke="#ffffff" stroke-width="3.5" stroke-dasharray="14 10" opacity="0.9"/>
      <circle cx="300" cy="115" r="16" fill="#10b981"/>
      <circle cx="300" cy="115" r="6" fill="#ffffff"/>
      <text x="300" y="65" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="20" font-weight="800" fill="#ffffff" text-anchor="middle">SafeRoute Navigation</text>
      <text x="300" y="88" font-family="-apple-system, BlinkMacSystemFont, Segoe UI, Roboto, sans-serif" font-size="12" font-weight="600" fill="#a7f3d0" text-anchor="middle">Mobilité &amp; Sécurité Routière en Tunisie</text>
    </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  locateMyPosition(): void {
    this.isLocating = true;
    this.showToast('📍 Géolocalisation GPS en cours...');
    this.geoService.getCurrentLocation()
      .then(pos => {
        this.geoService.reverseGeocode(pos.lat, pos.lng).subscribe({
          next: (addrName) => {
            this.isLocating = false;
            const clean = this.formatAddressName(addrName);
            this.startQuery = clean || 'Votre position actuelle';
            this.startCoordinates = { lat: pos.lat, lng: pos.lng };
            if (this.mapComponent) {
              this.mapComponent.setStartLocation(pos.lat, pos.lng, this.startQuery);
              this.mapComponent.showUserAccuracyCircle(pos.lat, pos.lng);
              this.mapComponent.flyTo(pos.lat, pos.lng, 16);
              this.mapComponent.traceRealRoutes(false);
            }
            this.showToast('✅ Position GPS détectée : ' + this.startQuery);
          },
          error: () => {
            this.isLocating = false;
            this.startQuery = 'Votre position actuelle';
            this.startCoordinates = { lat: pos.lat, lng: pos.lng };
            if (this.mapComponent) {
              this.mapComponent.setStartLocation(pos.lat, pos.lng, this.startQuery);
              this.mapComponent.showUserAccuracyCircle(pos.lat, pos.lng);
              this.mapComponent.flyTo(pos.lat, pos.lng, 16);
              this.mapComponent.traceRealRoutes(false);
            }
            this.showToast('✅ Position GPS enregistrée');
          }
        });
      })
      .catch(() => {
        this.isLocating = false;
        this.showToast('⚠️ Impossible de récupérer la position GPS');
      });
  }

  clearStartQuery(): void {
    this.startQuery = '';
    this.startSuggestions = [];
  }

  clearEndQuery(): void {
    this.endQuery = '';
    this.endSuggestions = [];
  }

  swapLocations(): void {
    const tempQuery = this.startQuery;
    const tempCoords = { ...this.startCoordinates };

    this.startQuery = this.endQuery;
    this.startCoordinates = { ...this.endCoordinates };

    this.endQuery = tempQuery;
    this.endCoordinates = tempCoords;

    if (this.mapComponent) {
      this.mapComponent.setStartLocation(this.startCoordinates.lat, this.startCoordinates.lng, this.startQuery);
      this.mapComponent.setEndLocation(this.endCoordinates.lat, this.endCoordinates.lng, this.endQuery);
      this.mapComponent.traceRealRoutes();
    }
  }

  onPointsSelectedFromMap(event: {
    start: { lat: number; lng: number; name: string };
    end: { lat: number; lng: number; name: string };
    distanceKm: number;
    durationMin: number;
    steps: NavigationStep[];
    primaryRoute: RouteGeometry;
    alternatives: RouteGeometry[];
  }): void {
    this.startQuery = this.formatAddressName(event.start.name);
    this.startCoordinates = { lat: event.start.lat, lng: event.start.lng };

    this.endQuery = this.formatAddressName(event.end.name);
    this.endCoordinates = { lat: event.end.lat, lng: event.end.lng };

    this.distanceKm = event.distanceKm;
    this.durationMin = event.durationMin;
    this.currentNavigationSteps = event.steps;
    this.primaryRoute = event.primaryRoute;
    this.alternativeRoutes = event.alternatives;

    this.updateModeDurations(event.distanceKm);
  }

  private updateModeDurations(distKm: number): void {
    this.modeDurations = {
      driving: `${Math.max(3, Math.ceil(distKm * 2.2))} min`,
      motorcycle: `${Math.max(2, Math.ceil(distKm * 2.0))} min`,
      transit: `${Math.max(10, Math.ceil(distKm * 4.5))} min`,
      walking: distKm > 4 ? `${Math.floor(distKm / 4.5)} h ${Math.ceil((distKm % 4.5) * 13)} min` : `${Math.ceil((distKm / 4.5) * 60)} min`,
      bicycling: `${Math.max(4, Math.ceil((distKm / 15) * 60))} min`
    };
  }

  toggleFilter(filterName: 'safe' | 'highways' | 'night' | 'tolls'): void {
    if (filterName === 'safe') {
      this.preferSafeRoute = !this.preferSafeRoute;
      this.showToast(this.preferSafeRoute ? '🛡️ Trajet sécurisé activé : Évite les zones à risque d\'accidents' : '⚠️ Mode direct : Risques non contournés');
    } else if (filterName === 'highways') {
      this.avoidHighways = !this.avoidHighways;
      this.showToast(this.avoidHighways ? '🚫 Autoroutes évitées : Passage par les routes nationales (RN)' : '🛣️ Autoroutes autorisées');
    } else if (filterName === 'night') {
      this.avoidNight = !this.avoidNight;
      this.showToast(this.avoidNight ? '💡 Mode Nuit activé : Rues éclairées & surveillées' : 'Mode nuit désactivé');
    } else if (filterName === 'tolls') {
      this.avoidTolls = !this.avoidTolls;
      this.showToast(this.avoidTolls ? '💰 Zéro Péage activé : Contourne les gares de péage' : 'Péages autorisés');
    }

    if (this.mapComponent) {
      this.mapComponent.avoidHighways = this.avoidHighways;
      this.mapComponent.avoidTolls = this.avoidTolls;
      this.mapComponent.avoidNight = this.avoidNight;
      this.mapComponent.preferSafeRoute = this.preferSafeRoute;
      this.mapComponent.traceRealRoutes();
    }
  }

  searchSafeRoute(): void {
    if (this.mapComponent) {
      this.mapComponent.avoidHighways = this.avoidHighways;
      this.mapComponent.avoidTolls = this.avoidTolls;
      this.mapComponent.avoidNight = this.avoidNight;
      this.mapComponent.preferSafeRoute = this.preferSafeRoute;
      this.mapComponent.traceRealRoutes();
    }
    this.saveRouteToBackend();
  }

  saveRouteToBackend(): void {
    this.isCalculating = true;

    const request: ItineraryRequest = {
      userId: this.currentUserId,
      name: `${this.startQuery} ➔ ${this.endQuery}`,
      startLocation: this.startQuery,
      endLocation: this.endQuery,
      startLat: this.startCoordinates.lat,
      startLng: this.startCoordinates.lng,
      endLat: this.endCoordinates.lat,
      endLng: this.endCoordinates.lng,
      distance: this.distanceKm,
      duration: this.durationMin
    };

    this.routeService.createItinerary(request).subscribe({
      next: (itin) => {
        this.savedItinerary = itin;

        if (itin.id) {
          this.routeService.analyseSafeRoute(itin.id).subscribe({
            next: (analysis) => {
              this.activeSafeRoute = analysis;
              this.isCalculating = false;
              this.showToast('🛡️ Trajet analysé et sécurisé avec succès !');
              this.refreshAllData();
            },
            error: () => {
              this.isCalculating = false;
              this.showToast('✅ Itinéraire enregistré avec succès.');
              this.refreshAllData();
            }
          });
        }
      },
      error: () => {
        // La BD est indisponible mais la navigation reste active
        this.isCalculating = false;
        this.showToast('ℹ️ Mode hors-ligne : trajet calculé localement, non sauvegardé.');
      }
    });
  }

  // ── Démarrer le Guidage GPS Vocal Google Maps ────────────────────────────
  startVoiceGuidance(): void {
    // Déverrouiller AudioContext + SpeechSynthesis dans le geste utilisateur
    this.voiceService.unlock();
    this.voiceService.playChime();

    // Enregistrer le trajet dans l'historique
    this.recordTripToHistory();

    this.currentNav = 'dashboard';
    this.showRouteDetails = false;

    setTimeout(() => {
      if (this.mapComponent) {
        this.mapComponent.travelMode = this.activeMode;
        // Si le trajet n'est pas encore tracé sur la carte, le tracer puis lancer le guidage
        if (!this.mapComponent.primaryRouteLine) {
          this.mapComponent.traceRealRoutes();
          setTimeout(() => {
            this.mapComponent.startGPSNavigation();
            this.showToast('🧭 Guidage GPS en direct activé !');
          }, 400);
        } else {
          this.mapComponent.startGPSNavigation();
          this.showToast('🧭 Guidage GPS en direct activé !');
        }
      }
    }, 100);
  }

  private recordTripToHistory(): void {
    const traveledAt = new Date().toISOString();
    const durationMinutes = this.durationMin || 9;

    const persistHistory = (itinId: number) => {
      this.routeService.recordHistory({
        userId: this.currentUserId,
        itineraryId: itinId,
        traveledAt,
        durationMinutes
      }).subscribe({
        next: (saved) => {
          if (saved) {
            this.historyList.unshift(saved);
            this.saveHistoryToStorage();
          }
          this.refreshAllData();
        },
        error: () => {
          this.historyList.unshift({
            id: Date.now(),
            userId: this.currentUserId,
            itineraryId: itinId,
            traveledAt,
            durationMinutes
          });
          this.saveHistoryToStorage();
        }
      });
    };

    if (this.savedItinerary?.id) {
      persistHistory(this.savedItinerary.id);
    } else {
      // Créer d'abord l'itinéraire en base MySQL pour synchroniser l'historique
      this.routeService.createItinerary({
        userId: this.currentUserId,
        name: `${this.startQuery} ➔ ${this.endQuery}`,
        startLocation: this.startQuery,
        endLocation: this.endQuery,
        startLat: this.startCoordinates.lat,
        startLng: this.startCoordinates.lng,
        endLat: this.endCoordinates.lat,
        endLng: this.endCoordinates.lng,
        distance: this.distanceKm,
        duration: durationMinutes
      }).subscribe({
        next: (itin) => {
          this.savedItinerary = itin;
          if (itin.id) {
            persistHistory(itin.id);
          }
        },
        error: () => {
          this.historyList.unshift({
            id: Date.now(),
            userId: this.currentUserId,
            itineraryId: 1,
            traveledAt,
            durationMinutes
          });
          this.saveHistoryToStorage();
        }
      });
    }
  }

  private saveHistoryToStorage(): void {
    try {
      localStorage.setItem('saferoute_hist_' + this.currentUserId, JSON.stringify(this.historyList));
    } catch (e) {}
  }

  private loadHistoryFromStorage(): void {
    try {
      const stored = localStorage.getItem('saferoute_hist_' + this.currentUserId);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.historyList = parsed;
        }
      }
    } catch (e) {}
  }

  toggleRouteDetails(): void {
    this.showRouteDetails = !this.showRouteDetails;
  }

  testVoiceAudio(): void {
    // 1. Déverrouiller AudioContext dans le geste utilisateur
    this.voiceService.unlock();
    // 2. Carillon immédiat via Web Audio API (garanti)
    this.voiceService.playChime();
    // 3. TTS — directement dans le geste (pas de setTimeout)
    this.voiceService.speak('Bonjour ! Guidage SafeRoute activé. Tournez à droite dans 200 mètres.');
    this.showToast('🔊 Test audio — ' + this.voiceService.getDiagnostics());
  }

  testBeep(): void {
    // Test ultra-simple : beep 440Hz sans rien d'autre
    // Si tu n'entends PAS ce beep → problème de périphérique audio Windows
    // → Changer la sortie audio vers Haut-parleurs Realtek dans les paramètres Windows
    this.voiceService.playBeep();
    this.showToast('🔔 Beep 440Hz joué — si silence : changer sortie audio vers Realtek dans Windows');
  }

  openChromeAudioSettings(): void {
    // Méthode conservée pour compatibilité
    this.showToast('💡 Vérifiez le volume dans les paramètres du site Edge (icône 🔒 dans la barre)');
  }

  speakStep(step: NavigationStep): void {
    this.voiceService.speak(step.instruction);
  }

  saveCurrentToFavorites(): void {
    this.addToFavorites();
  }

  addToFavorites(): void {
    const favName = `${this.startQuery} ➔ ${this.endQuery}`;

    const alreadyExists = this.favoritesList.some(f => f.name === favName || (this.savedItinerary?.id && f.itineraryId === this.savedItinerary.id));
    if (alreadyExists) {
      this.showToast('ℹ️ Ce trajet est déjà dans vos Favoris.');
      return;
    }

    const persistFavorite = (itinId: number) => {
      this.routeService.addFavorite({
        userId: this.currentUserId,
        itineraryId: itinId,
        name: favName
      }).subscribe({
        next: (created) => {
          this.favoritesList.unshift(created);
          this.saveFavoritesToStorage();
          this.showToast('⭐ Trajet ajouté à vos Favoris (MySQL) !');
          this.refreshAllData();
        },
        error: () => {
          this.favoritesList.unshift({
            id: Date.now(),
            userId: this.currentUserId,
            itineraryId: itinId,
            name: favName
          });
          this.saveFavoritesToStorage();
          this.showToast('⭐ Trajet enregistré dans vos Favoris (local) !');
        }
      });
    };

    if (this.savedItinerary?.id) {
      persistFavorite(this.savedItinerary.id);
    } else {
      // Créer d'abord l'itinéraire en base MySQL puis enregistrer le favori lié
      this.routeService.createItinerary({
        userId: this.currentUserId,
        name: favName,
        startLocation: this.startQuery,
        endLocation: this.endQuery,
        startLat: this.startCoordinates.lat,
        startLng: this.startCoordinates.lng,
        endLat: this.endCoordinates.lat,
        endLng: this.endCoordinates.lng,
        distance: this.distanceKm,
        duration: this.durationMin
      }).subscribe({
        next: (itin) => {
          this.savedItinerary = itin;
          if (itin.id) {
            persistFavorite(itin.id);
          }
        },
        error: () => {
          const localItinId = Date.now();
          this.favoritesList.unshift({
            id: localItinId,
            userId: this.currentUserId,
            itineraryId: localItinId,
            name: favName
          });
          this.saveFavoritesToStorage();
          this.showToast('⭐ Trajet enregistré dans vos Favoris (local) !');
        }
      });
    }
  }

  private saveFavoritesToStorage(): void {
    try {
      localStorage.setItem('saferoute_favs_' + this.currentUserId, JSON.stringify(this.favoritesList));
    } catch (e) {}
  }

  private loadFavoritesFromStorage(): void {
    try {
      const stored = localStorage.getItem('saferoute_favs_' + this.currentUserId);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.favoritesList = parsed;
        }
      }
    } catch (e) {}
  }

  deleteFavorite(id: number): void {
    this.favoritesList = this.favoritesList.filter(f => f.id !== id);
    this.saveFavoritesToStorage();
    this.routeService.deleteFavorite(id).subscribe({
      next: () => {
        this.showToast('🗑️ Favori retiré.');
        this.refreshAllData();
      },
      error: () => {
        this.showToast('🗑️ Favori retiré.');
      }
    });
  }

  viewItineraryOnMap(itin: Itinerary): void {
    this.startQuery = this.formatAddressName(itin.startLocation);
    this.endQuery = this.formatAddressName(itin.endLocation);
    this.startCoordinates = { lat: itin.startLat, lng: itin.startLng };
    this.endCoordinates = { lat: itin.endLat, lng: itin.endLng };
    this.savedItinerary = itin;

    this.currentNav = 'dashboard';

    setTimeout(() => {
      if (this.mapComponent) {
        this.mapComponent.setStartLocation(itin.startLat, itin.startLng, this.startQuery);
        this.mapComponent.setEndLocation(itin.endLat, itin.endLng, this.endQuery);
        this.mapComponent.traceRealRoutes();
        this.mapComponent.invalidateSize();
      }
      this.showToast(`📍 Trajet chargé : ${itin.name}`);
    }, 60);
  }

  deleteItinerary(id: number): void {
    // 1. Suppression locale immédiate pour une réactivité instantanée
    this.itinerariesList = this.itinerariesList.filter(i => i.id !== id);
    this.saveItinerariesToStorage();

    // 2. Supprimer aussi des favoris associés
    this.favoritesList = this.favoritesList.filter(f => f.itineraryId !== id);
    this.saveFavoritesToStorage();

    // 3. Appel backend pour persister la suppression en base MySQL
    this.routeService.deleteItinerary(id).subscribe({
      next: () => {
        this.deletedItineraryIds.delete(id);
        this.saveDeletedItinerariesToStorage();
        this.showToast('🗑️ Itinéraire #' + id + ' supprimé de la base MySQL.');
        this.refreshAllData();
      },
      error: () => {
        this.deletedItineraryIds.add(id);
        this.saveDeletedItinerariesToStorage();
        this.showToast('🗑️ Itinéraire supprimé localement (backend indisponible).');
      }
    });
  }

  private saveDeletedItinerariesToStorage(): void {
    try {
      localStorage.setItem('saferoute_del_itins_' + this.currentUserId, JSON.stringify(Array.from(this.deletedItineraryIds)));
    } catch (e) {}
  }

  private loadDeletedItinerariesFromStorage(): void {
    try {
      const stored = localStorage.getItem('saferoute_del_itins_' + this.currentUserId);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed)) {
          this.deletedItineraryIds = new Set<number>(parsed);
        }
      }
    } catch (e) {}
  }

  private saveItinerariesToStorage(): void {
    try {
      localStorage.setItem('saferoute_itins_' + this.currentUserId, JSON.stringify(this.itinerariesList));
    } catch (e) {}
  }

  private loadItinerariesFromStorage(): void {
    try {
      const stored = localStorage.getItem('saferoute_itins_' + this.currentUserId);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          this.itinerariesList = parsed;
        }
      }
    } catch (e) {}
  }

  deleteHistoryItem(id: number): void {
    this.historyList = this.historyList.filter(h => h.id !== id);
    this.saveHistoryToStorage();
    this.routeService.deleteHistory(id).subscribe({
      next: () => {
        this.showToast('🗑️ Trajet supprimé de l\'historique.');
        this.refreshAllData();
      },
      error: () => {
        this.showToast('🗑️ Trajet supprimé de l\'historique.');
      }
    });
  }

  // ── Rejouer un trajet depuis l'historique ─────────────────────────────────
  replayHistoryTrip(h: RouteHistory): void {
    // Chercher l'itinéraire associé dans la liste
    const itin = this.itinerariesList.find(i => i.id === h.itineraryId);
    if (itin) {
      this.viewItineraryOnMap(itin);
      this.showToast('🔄 Trajet rechargé depuis l\'historique !');
    } else {
      // Charger depuis l'API
      this.routeService.getAllItineraries().subscribe(list => {
        const found = list.find(i => i.id === h.itineraryId);
        if (found) {
          this.viewItineraryOnMap(found);
          this.showToast('🔄 Trajet rechargé depuis l\'historique !');
        } else {
          this.switchNav('dashboard');
          this.showToast('🗺️ Retour à la carte pour planifier un nouveau trajet.');
        }
      });
    }
  }

  // ── Enrichir l'historique avec les données des itinéraires ───────────────
  getHistoryWithDetails(h: RouteHistory): { from: string; to: string; dist: number; dur: number } {
    const itin = this.itinerariesList.find(i => i.id === h.itineraryId);
    return {
      from: itin?.startLocation || 'Votre position',
      to:   itin?.endLocation   || 'Destination',
      dist: itin?.distance      || 0,
      dur:  h.durationMinutes   || itin?.duration || 9
    };
  }

  triggerSOS(): void {
    this.voiceService.playChime();
    this.showToast('🚨 ALERTE SOS ACTIVÉE ! Secours alertés.');
  }

  showToast(msg: string): void {
    this.notificationMessage = msg;
    setTimeout(() => {
      this.notificationMessage = null;
    }, 4500);
  }

  // Recherche et filtrage dans les itinéraires
  itinerarySearchQuery: string = '';

  get filteredItineraries(): Itinerary[] {
    if (!this.itinerarySearchQuery || this.itinerarySearchQuery.trim() === '') {
      return this.itinerariesList;
    }
    const q = this.itinerarySearchQuery.toLowerCase();
    return this.itinerariesList.filter(itin =>
      (itin.name && itin.name.toLowerCase().includes(q)) ||
      (itin.startLocation && itin.startLocation.toLowerCase().includes(q)) ||
      (itin.endLocation && itin.endLocation.toLowerCase().includes(q))
    );
  }

  cleanDuplicateItineraries(): void {
    const seen = new Set<string>();
    const unique: Itinerary[] = [];
    const duplicates: Itinerary[] = [];
    for (const it of this.itinerariesList) {
      const key = `${it.startLocation}->${it.endLocation}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(it);
      } else {
        duplicates.push(it);
      }
    }
    const removedCount = duplicates.length;
    duplicates.forEach(dup => {
      if (dup.id) {
        this.deletedItineraryIds.add(dup.id);
        this.routeService.deleteItinerary(dup.id).subscribe({ error: () => {} });
      }
    });
    this.saveDeletedItinerariesToStorage();
    this.itinerariesList = unique;
    this.saveItinerariesToStorage();
    this.showToast(`🧹 Nettoyage terminé : ${removedCount} doublon(s) supprimé(s).`);
  }

  // ── Détails riches pour les favoris (images contextuelles & vraies distances) ──
  getFavoriteDetails(fav: Favorite): {
    title: string;
    category: string;
    photoUrl: string;
    dist: number;
    dur: number;
    from: string;
    to: string;
  } {
    const itin = this.itinerariesList.find(i => i.id === fav.itineraryId);
    const name = fav.name || itin?.name || 'Trajet Favori';
    const target = (name + ' ' + (itin?.endLocation || '')).toLowerCase();

    let category = '🛣️ Itinéraire Sécurisé • Tunisie';
    // Images 100% alignées avec SafeRoute (Routes, Autoroutes, GPS & Mobilité Sécurisée)
    let photoUrl = 'https://images.unsplash.com/photo-1465447142348-e9952c393450?w=600&auto=format&fit=crop&q=80';

    if (target.includes('4021') || target.includes('sousse') || target.includes('kantaoui') || target.includes('hammam')) {
      category = '🛣️ Axe Autoroutier • Grand Tunis ➔ Sahel';
      photoUrl = 'https://images.unsplash.com/photo-1519642918688-7e43b19245d8?w=600&auto=format&fit=crop&q=80';
    } else if (target.includes('football') || target.includes('soccer') || target.includes('eagle') || target.includes('stade')) {
      category = '🛡️ Trajet Urbain • Axe RN8 Ariana';
      photoUrl = 'https://images.unsplash.com/photo-1465447142348-e9952c393450?w=600&auto=format&fit=crop&q=80';
    } else if (target.includes('esprit') || target.includes('insat') || target.includes('universit') || target.includes('campus') || target.includes('facult') || target.includes('école')) {
      category = '🚗 Mobilité Quotidienne • Pôle El Ghazala';
      photoUrl = 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=600&auto=format&fit=crop&q=80';
    } else if (target.includes('plage') || target.includes('marsa') || target.includes('sidi bou') || target.includes('carthage') || target.includes('corniche')) {
      category = '🌊 Route Côtière • Banlieue Nord';
      photoUrl = 'https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=600&auto=format&fit=crop&q=80';
    } else if (target.includes('lac') || target.includes('lake')) {
      category = '💧 Voie Rapide • Berges du Lac';
      photoUrl = 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=600&auto=format&fit=crop&q=80';
    } else if (target.includes('ben arous')) {
      category = '🏢 Axe Urbain Sud • Ben Arous';
      photoUrl = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80';
    } else if (target.includes('bourguiba') || target.includes('centre') || target.includes('medina') || target.includes('médina')) {
      category = '🏛️ Centre-Ville • Grand Tunis';
      photoUrl = 'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=600&auto=format&fit=crop&q=80';
    } else if (target.includes('mall') || target.includes('commercial')) {
      category = '🛍️ Zone Commerciale & Parking';
      photoUrl = 'https://images.unsplash.com/photo-1506521781263-d8422e82f27a?w=600&auto=format&fit=crop&q=80';
    } else if (target.includes('travail') || target.includes('domicile') || target.includes('bureau')) {
      category = '💼 Trajet Quotidien Sécurisé';
      photoUrl = 'https://images.unsplash.com/photo-1519642918688-7e43b19245d8?w=600&auto=format&fit=crop&q=80';
    }

    return {
      title: name,
      category,
      photoUrl,
      dist: itin?.distance || 4.7,
      dur: itin?.duration || 9,
      from: itin?.startLocation || 'Votre position',
      to: itin?.endLocation || 'Destination'
    };
  }

  startFavoriteTrip(fav: Favorite): void {
    // 1. Chercher par ID d'itinéraire
    let itin = this.itinerariesList.find(i => i.id === fav.itineraryId);

    // 2. Si non trouvé par ID, chercher par nom exact ou correspondant
    if (!itin && fav.name) {
      itin = this.itinerariesList.find(i => i.name === fav.name || (i.endLocation && fav.name.includes(i.endLocation)));
    }

    if (itin && itin.startLat && itin.endLat) {
      this.viewItineraryOnMap(itin);
      this.showToast(`🧭 Lancement du trajet : ${fav.name || itin.name}`);
      return;
    }

    // 3. Si toujours pas d'itinéraire en mémoire, extraire départ et destination du nom
    // Ex: "Votre position, Ariana ➔ 4021" ou "Boulevard du 9 Avril 1938, Borj Flifel ➔ 4021"
    const favName = fav.name || 'Trajet Favori';
    const parts = favName.split('➔').map(p => p.trim());
    const startName = parts[0] || 'Votre position, Ariana';
    const endName = parts[1] || parts[0];

    this.showToast(`🔍 Chargement du trajet vers ${endName}...`);
    this.resolveAndLaunchFavoriteRoute(favName, startName, endName, fav.itineraryId);
  }

  private resolveAndLaunchFavoriteRoute(favName: string, startName: string, endName: string, itinId?: number): void {
    const knownDest = this.getKnownTunisiaCoordinates(endName);
    const startCoord = this.getKnownTunisiaCoordinates(startName) || this.startCoordinates || { lat: 36.8720, lng: 10.1710 };

    if (knownDest) {
      this.launchRouteWithCoords(favName, startName, endName, startCoord.lat, startCoord.lng, knownDest.lat, knownDest.lng, itinId);
      return;
    }

    // Recherche d'adresses en Tunisie
    this.geoService.searchTunisiaAddress(endName).subscribe({
      next: (results) => {
        if (results && results.length > 0) {
          const dest = results[0];
          this.launchRouteWithCoords(
            favName,
            startName,
            this.formatAddressName(dest.display_name),
            startCoord.lat,
            startCoord.lng,
            parseFloat(dest.lat),
            parseFloat(dest.lon),
            itinId
          );
        } else {
          // Fallback automatique sur Sousse / Kantaoui si code 4021 ou inconnu
          const fallbackDest = { lat: 35.8920, lng: 10.5980 };
          this.launchRouteWithCoords(favName, startName, endName, startCoord.lat, startCoord.lng, fallbackDest.lat, fallbackDest.lng, itinId);
        }
      },
      error: () => {
        const fallbackDest = { lat: 36.7533, lng: 10.2222 };
        this.launchRouteWithCoords(favName, startName, endName, startCoord.lat, startCoord.lng, fallbackDest.lat, fallbackDest.lng, itinId);
      }
    });
  }

  private launchRouteWithCoords(
    favName: string,
    startName: string,
    endName: string,
    startLat: number,
    startLng: number,
    endLat: number,
    endLng: number,
    itinId?: number
  ): void {
    const newItin: Itinerary = {
      id: itinId || Date.now(),
      userId: this.currentUserId,
      name: favName,
      startLocation: startName,
      endLocation: endName,
      startLat: startLat,
      startLng: startLng,
      endLat: endLat,
      endLng: endLng,
      distance: 15,
      duration: 20
    };

    if (!this.itinerariesList.some(i => i.id === newItin.id)) {
      this.itinerariesList.unshift(newItin);
      this.saveItinerariesToStorage();
    }

    this.viewItineraryOnMap(newItin);
  }

  private getKnownTunisiaCoordinates(query: string): { lat: number; lng: number } | null {
    if (!query) return null;
    const q = query.toLowerCase();

    // 4021 = Kantaoui / Hammam Sousse
    if (q.includes('4021') || q.includes('kantaoui') || q.includes('hammam sousse')) {
      return { lat: 35.8920, lng: 10.5980 };
    }
    if (q.includes('sousse') || q.includes('sahel') || q.includes('mall of sousse')) {
      return { lat: 35.8256, lng: 10.6369 };
    }
    if (q.includes('ben arous') || q.includes('megrine') || q.includes('ezzahra') || q.includes('radès') || q.includes('rades')) {
      return { lat: 36.7533, lng: 10.2222 };
    }
    if (q.includes('marsa') || q.includes('sidi bou') || q.includes('carthage') || q.includes('gammarth')) {
      return { lat: 36.8782, lng: 10.3247 };
    }
    if (q.includes('esprit') || q.includes('chotrana') || q.includes('cebalat')) {
      return { lat: 36.8992, lng: 10.1897 };
    }
    if (q.includes('lac 1') || q.includes('lac 2') || q.includes('les berges du lac') || q.includes('lac')) {
      return { lat: 36.8360, lng: 10.2350 };
    }
    if (q.includes('borj flifel') || q.includes('9 avril') || q.includes('bab saadoun')) {
      return { lat: 36.8065, lng: 10.1550 };
    }
    if (q.includes('bourguiba') || q.includes('tunis centre') || q.includes('passage') || q.includes('medina') || q.includes('médina')) {
      return { lat: 36.8000, lng: 10.1800 };
    }
    if (q.includes('manouba') || q.includes('campus manouba') || q.includes('denden')) {
      return { lat: 36.8090, lng: 10.0960 };
    }
    if (q.includes('bizerte') || q.includes('menzel bourguiba')) {
      return { lat: 37.2744, lng: 9.8739 };
    }
    if (q.includes('hammam lif') || q.includes('hammamlif') || q.includes('boukornine')) {
      return { lat: 36.7310, lng: 10.3380 };
    }
    if (q.includes('sfax')) {
      return { lat: 34.7406, lng: 10.7603 };
    }
    if (q.includes('nabeul') || q.includes('hammamet')) {
      return { lat: 36.4560, lng: 10.7376 };
    }
    if (q.includes('ariana') || q.includes('ennasr') || q.includes('menzah')) {
      return { lat: 36.8625, lng: 10.1956 };
    }
    return null;
  }

  public formatAddressName(fullName: string): string {
    if (!fullName) return '';
    let cleaned = fullName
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

    const parts = cleaned.split(',').map(p => p.trim()).filter(Boolean);
    if (parts.length > 2) {
      return `${parts[0]}, ${parts[1]}`;
    }
    return parts.join(', ').trim();
  }
}
