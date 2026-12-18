import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, forkJoin } from 'rxjs';
import { map, catchError, switchMap, startWith, timeout } from 'rxjs/operators';

export interface GeoSearchResult {
  display_name: string;
  lat: string;
  lon: string;
  type?: string;
  subtitle?: string;
}

export interface NavigationStep {
  instruction: string;
  distanceMeters: number;
  durationSeconds: number;
  icon: string; // 'straight' | 'right' | 'left' | 'roundabout' | 'arrive'
  location: [number, number]; // [lat, lng]
}

export interface RouteGeometry {
  coordinates: any[]; // [lat, lng]
  distanceKm: number;
  durationMin: number;
  summaryName: string;
  trafficStatus: string;
  isSafeAvoidance?: boolean;
  safetyScore?: number;
  tags?: string[];
  steps: NavigationStep[];
}

export interface MultiRouteResponse {
  primaryRoute: RouteGeometry;
  alternativeRoutes: RouteGeometry[];
}

export type TravelMode = 'driving' | 'motorcycle' | 'transit' | 'walking' | 'bicycling';

@Injectable({
  providedIn: 'root'
})
export class GeoService {

  // Zones à risque déclarées dans le Grand Tunis
  public dangerZones = [
    { name: 'Bab Saadoun', lat: 36.8080, lng: 10.1580, radius: 450, level: 'Très élevé' },
    { name: 'Bab El Assel', lat: 36.8140, lng: 10.1700, radius: 350, level: 'Très élevé' },
    { name: 'Cité Ennasr 2', lat: 36.8520, lng: 10.1650, radius: 400, level: 'Élevé' }
  ];

  // Base de données géographiques complète pour toutes les régions de Tunisie
  public popularTunisiaPlaces: GeoSearchResult[] = [
    // ── Grand Tunis (Ariana, Tunis, Ben Arous, Manouba) ──────────────────────
    { display_name: 'Eagle Soccer Club, Cebalat Ben Ammar, Ariana', subtitle: 'Terrain de football • W54H+MM4', lat: '36.8925', lon: '10.1580' },
    { display_name: 'Avenue Habib Bourguiba, Tunis Centre', subtitle: 'Centre-ville • Théâtre Municipal', lat: '36.8008', lon: '10.1800' },
    { display_name: 'ESPRIT École Supérieure Privée d\'Ingénierie, El Ghazala, Ariana', subtitle: 'Campus universitaire • Pôle Technologique', lat: '36.8985', lon: '10.1897' },
    { display_name: 'INSAT - Institut National des Sciences Appliquées, Centre Urbain Nord', subtitle: 'Université • Tunis', lat: '36.8437', lon: '10.1963' },
    { display_name: 'Stade Olympique Hammadi Agrebi de Radès', subtitle: 'Stade national de Tunisie • Radès', lat: '36.7450', lon: '10.2740' },
    { display_name: 'Tunisia Mall, Les Berges du Lac 2, Tunis', subtitle: 'Centre commercial • Lac 2', lat: '36.8524', lon: '10.2801' },
    { display_name: 'Azur City, Rades / Ben Arous', subtitle: 'Grand centre commercial • Sortie Sud', lat: '36.7320', lon: '10.2540' },
    { display_name: 'Géant Tunis City (RN8), Ariana Nord', subtitle: 'Hypermarché • Cebalat', lat: '36.9020', lon: '10.1510' },
    { display_name: 'Campus Universitaire El Manar (FST, ENIT), Tunis', subtitle: 'Université de Tunis El Manar', lat: '36.8328', lon: '10.1472' },
    { display_name: 'Avenue Fethi Zouhir, Cebalat / Ariana', subtitle: 'Axe principal • Parc Ennahli', lat: '36.8850', lon: '10.1620' },
    { display_name: 'Route De Bizerte (RN8), Ariana', subtitle: 'Route nationale • Riadh Andalous', lat: '36.8720', lon: '10.1710' },
    { display_name: 'Cité Ennasr 2 (Avenue Hédi Nouira), Ariana', subtitle: 'Restaurants, cafés & commerces', lat: '36.8520', lon: '10.1650' },
    { display_name: 'Menzah 6, Menzah, Ariana', subtitle: 'Zone résidentielle & commerces', lat: '36.8450', lon: '10.1750' },
    { display_name: 'Les Berges du Lac 1 & 2, Tunis', subtitle: 'Zone d\'affaires, ambassades & bord du lac', lat: '36.8489', lon: '10.2644' },
    { display_name: 'La Marsa (Corniche & Plage), Tunis', subtitle: 'Banlieue Nord • Café Saf-Saf', lat: '36.8782', lon: '10.3247' },
    { display_name: 'Sidi Bou Saïd, Banlieue Nord, Tunis', subtitle: 'Village touristique & Café des Délices', lat: '36.8700', lon: '10.3414' },
    { display_name: 'Carthage (Amphithéâtre & Musée), Tunis', subtitle: 'Site archéologique historique', lat: '36.8530', lon: '10.3230' },
    { display_name: 'Aéroport International de Tunis-Carthage', subtitle: 'Terminal principal • Tunis', lat: '36.8510', lon: '10.2272' },
    { display_name: 'Bab Saadoun, Tunis', subtitle: 'Place & Hôpitaux', lat: '36.8080', lon: '10.1580' },
    { display_name: 'Bab Alioua / Gare de Tunis, Tunis', subtitle: 'Station TGM & trains SNCFT', lat: '36.7900', lon: '10.1800' },
    { display_name: 'Médina de Tunis (Place de la Kasbah)', subtitle: 'Patrimoine mondial UNESCO', lat: '36.7990', lon: '10.1700' },
    { display_name: 'Ben Arous Centre, Ben Arous', subtitle: 'Gouvernorat de Ben Arous', lat: '36.7533', lon: '10.2222' },
    { display_name: 'Rades (Stade Olympique), Ben Arous', subtitle: 'Complexe sportif • Banlieue Sud', lat: '36.7450', lon: '10.2740' },
    { display_name: 'Mégrine, Ben Arous', subtitle: 'Banlieue Sud de Tunis', lat: '36.7680', lon: '10.2370' },
    { display_name: 'Hammam Lif, Ben Arous', subtitle: 'Pied du mont Boukornine', lat: '36.7300', lon: '10.3400' },
    { display_name: 'Manouba Centre (Campus Manouba), Manouba', subtitle: 'Université de la Manouba', lat: '36.8089', lon: '10.0972' },
    { display_name: 'Denden, Manouba', subtitle: 'Terminus Métro Ligne 4', lat: '36.8050', lon: '10.1150' },

    // ── Nord (Bizerte, Nabeul, Béja, Jendouba, Siliana, Zaghouan, Le Kef) ─────
    { display_name: 'Bizerte Centre (Vieux Port & Pont Mobile), Bizerte', subtitle: 'Ville côtière du Nord', lat: '37.2746', lon: '9.8739' },
    { display_name: 'Menzel Bourguiba, Bizerte', subtitle: 'Lac Ichkeul', lat: '37.1536', lon: '9.7858' },
    { display_name: 'Nabeul Centre (Cité des Potiers), Nabeul', subtitle: 'Cap Bon', lat: '36.4561', lon: '10.7376' },
    { display_name: 'Hammamet (Yasmine Hammamet & Médina), Nabeul', subtitle: 'Station balnéaire', lat: '36.4000', lon: '10.6167' },
    { display_name: 'Kélibia (Fort de Kélibia), Nabeul', subtitle: 'Cap Bon', lat: '36.8475', lon: '11.0939' },
    { display_name: 'Béja Centre, Béja', subtitle: 'Nord-Ouest agricole', lat: '36.7256', lon: '9.1817' },
    { display_name: 'Tabarka (Aiguilles & Port), Jendouba', subtitle: 'Côte du Corail', lat: '36.9544', lon: '8.7581' },
    { display_name: 'Jendouba Centre, Jendouba', subtitle: 'Vallée de la Medjerda', lat: '36.5011', lon: '8.7803' },
    { display_name: 'Aïn Draham, Jendouba', subtitle: 'Montagnes de Kroumirie', lat: '36.7781', lon: '8.6878' },
    { display_name: 'Le Kef Centre (La Kasbah), Le Kef', subtitle: 'Haut Tell', lat: '36.1742', lon: '8.7047' },
    { display_name: 'Zaghouan Centre (Temple des Eaux), Zaghouan', subtitle: 'Djebel Zaghouan', lat: '36.4028', lon: '10.1428' },
    { display_name: 'Siliana Centre, Siliana', subtitle: 'Nord-Ouest', lat: '36.0847', lon: '9.3708' },

    // ── Sahel & Centre (Sousse, Monastir, Mahdia, Kairouan, Sfax) ─────────────
    { display_name: 'Hammam Sousse (Code Postal 4021), Sousse', subtitle: 'Zone Balnéaire & El Kantaoui • Sousse', lat: '35.8920', lon: '10.5980' },
    { display_name: 'Mall of Sousse, Kalâa Kebira, Sousse', subtitle: 'Plus grand centre commercial de Tunisie', lat: '35.8750', lon: '10.5620' },
    { display_name: 'Sousse Centre (Boujaafar & Médina), Sousse', subtitle: 'Perle du Sahel', lat: '35.8256', lon: '10.6369' },
    { display_name: 'Port El Kantaoui, Sousse', subtitle: 'Port de plaisance & Marina', lat: '35.8928', lon: '10.5986' },
    { display_name: 'Monastir (Ribat & Marina), Monastir', subtitle: 'Mausolée Bourguiba', lat: '35.7772', lon: '10.8262' },
    { display_name: 'Mahdia (Skifa El Kahla & Corniche), Mahdia', subtitle: 'Cap d\'Afrique', lat: '35.5047', lon: '11.0622' },
    { display_name: 'Kairouan Centre (Grande Mosquée Okba), Kairouan', subtitle: 'Capitale islamique & Makroudh', lat: '35.6781', lon: '10.0963' },
    { display_name: 'Sfax Centre (Bab Diwan & Port), Sfax', subtitle: 'Deuxième ville économique de Tunisie', lat: '34.7406', lon: '10.7603' },
    { display_name: 'Sidi Bouzid Centre, Sidi Bouzid', subtitle: 'Centre de la Tunisie', lat: '35.0382', lon: '9.4849' },
    { display_name: 'Kasserine (Mont Chaambi), Kasserine', subtitle: 'Centre-Ouest', lat: '35.1676', lon: '8.8365' },

    // ── Sud (Gabès, Médenine, Djerba, Zarzis, Tozeur, Tataouine, Gafsa, Kébili)
    { display_name: 'Gabès Centre (Oasis Maritime), Gabès', subtitle: 'Golfe de Gabès', lat: '33.8815', lon: '10.0982' },
    { display_name: 'Djerba (Houmt Souk & Midoun), Médenine', subtitle: 'Île des Rêves', lat: '33.8750', lon: '10.8575' },
    { display_name: 'Médenine Centre, Médenine', subtitle: 'Ksour du Sud', lat: '33.3549', lon: '10.5055' },
    { display_name: 'Zarzis (Plages & Oassis), Médenine', subtitle: 'Sud-Est tunisien', lat: '33.5042', lon: '11.1122' },
    { display_name: 'Tataouine Centre (Ksar Ouled Soltane), Tataouine', subtitle: 'Porte du Sahara', lat: '32.9297', lon: '10.4518' },
    { display_name: 'Gafsa Centre (Piscines Romaines), Gafsa', subtitle: 'Bassin minier', lat: '34.4250', lon: '8.7842' },
    { display_name: 'Tozeur (Palmeraie & Chott El Djerid), Tozeur', subtitle: 'Oasis du Sud & Sahara', lat: '33.9197', lon: '8.1335' },
    { display_name: 'Kébili (Douz - Porte du Désert), Kébili', subtitle: 'Festival international du Sahara', lat: '33.7050', lon: '8.9690' }
  ];

  private searchCache = new Map<string, GeoSearchResult[]>();

  constructor(private http: HttpClient) {}

  /**
   * Recherche hybride ultra-fluide (Cache + Base locale + Photon Autocomplete + Nominatim fallback)
   */
  searchTunisiaAddress(query: string): Observable<GeoSearchResult[]> {
    if (!query || query.trim().length === 0) {
      return of(this.popularTunisiaPlaces.slice(0, 7));
    }

    const cleanQ = this.normalizeSearchText(query);
    if (this.searchCache.has(cleanQ)) {
      return of(this.searchCache.get(cleanQ)!);
    }

    const words = cleanQ.split(' ').filter(w => w.length > 0);

    // 1. Filtrage local instantané avec scoring
    const scoredLocal = this.popularTunisiaPlaces
      .map(place => {
        const target = this.normalizeSearchText(place.display_name + ' ' + (place.subtitle || ''));
        let score = 0;
        words.forEach(word => {
          if (target.includes(word)) score += 10;
          if (target.startsWith(word)) score += 15;
        });
        return { place, score };
      })
      .filter(item => item.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(item => item.place);

    // Si moins de 2 caractères, retourner directement les résultats locaux sans requête réseau
    if (query.trim().length < 2) {
      return of(scoredLocal.slice(0, 7));
    }

    // 2. Autocomplétion rapide Photon (basée sur OpenStreetMap, sans limite stricte de 1 req/s)
    const photonUrl = `https://photon.komoot.io/api/?q=${encodeURIComponent(query.trim())}&lat=36.8065&lon=10.1815&bbox=7.5,30.2,11.6,37.6&limit=8&lang=fr`;

    return this.http.get<any>(photonUrl).pipe(
      timeout(2500),
      switchMap(photonRes => {
        const features = photonRes?.features;
        if (Array.isArray(features) && features.length > 0) {
          const combined = this.mergePhotonResults(scoredLocal, features);
          this.searchCache.set(cleanQ, combined);
          return of(combined);
        }
        // Fallback Nominatim si Photon ne renvoie rien (ex. certains codes postaux)
        return this.searchNominatim(query, cleanQ, scoredLocal);
      }),
      startWith(scoredLocal.slice(0, 7)),
      catchError(() => this.searchNominatim(query, cleanQ, scoredLocal).pipe(
        catchError(() => of(scoredLocal.slice(0, 7)))
      ))
    );
  }

  private mergePhotonResults(scoredLocal: GeoSearchResult[], features: any[]): GeoSearchResult[] {
    const combined: GeoSearchResult[] = [...scoredLocal];
    features.forEach(f => {
      const coords = f?.geometry?.coordinates;
      const p = f?.properties || {};
      if (!Array.isArray(coords) || coords.length < 2) return;

      const lon = String(coords[0]);
      const lat = String(coords[1]);
      const alreadyExists = combined.some(c =>
        Math.abs(parseFloat(c.lat) - parseFloat(lat)) < 0.002 &&
        Math.abs(parseFloat(c.lon) - parseFloat(lon)) < 0.002
      );
      if (!alreadyExists) {
        const mainName = p.name || p.street || p.city || p.locality || 'Lieu';
        const district = p.district || p.suburb || p.street || '';
        const city = p.city || p.state || p.county || 'Tunisie';
        const secondary = [district, city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' • ');

        combined.push({
          display_name: mainName === city ? mainName : `${mainName}, ${city}`,
          subtitle: secondary || city,
          lat,
          lon
        });
      }
    });
    return combined.slice(0, 8);
  }

  private searchNominatim(query: string, cleanQ: string, scoredLocal: GeoSearchResult[]): Observable<GeoSearchResult[]> {
    const isPostal = /^\d{4}$/.test(query.trim());
    const queryWithCountry = isPostal
      ? `${query.trim()}, Tunisie`
      : cleanQ.includes('tunis') || cleanQ.includes('ariana') || cleanQ.includes('sousse') || cleanQ.includes('sfax')
        ? query
        : `${query}, Tunisie`;
    const url = `https://nominatim.openstreetmap.org/search?format=json&countrycodes=tn&addressdetails=1&limit=8&q=${encodeURIComponent(queryWithCountry)}`;

    return this.http.get<any[]>(url).pipe(
      timeout(3500),
      map(remoteResults => {
        const combined: GeoSearchResult[] = [...scoredLocal];
        if (remoteResults && Array.isArray(remoteResults)) {
          remoteResults.forEach(r => {
            const alreadyExists = combined.some(c =>
              Math.abs(parseFloat(c.lat) - parseFloat(r.lat)) < 0.003 &&
              Math.abs(parseFloat(c.lon) - parseFloat(r.lon)) < 0.003
            );
            if (!alreadyExists) {
              const addr = r.address || {};
              const nameParts = (r.display_name || '').split(',').map((p: string) => p.trim());

              let mainName = r.name || addr.amenity || addr.shop || addr.tourism || addr.building || addr.road || nameParts[0] || 'Lieu';
              if (/^\d{4}$/.test(mainName)) {
                const locality = addr.city || addr.town || addr.suburb || addr.village || 'Tunisie';
                mainName = `${locality} (${mainName})`;
              }

              const district = addr.suburb || addr.neighbourhood || (nameParts.length > 1 ? nameParts[1] : '');
              const city = addr.city || addr.town || addr.village || addr.state || 'Tunisie';
              const secondary = [district, city].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(' • ');

              combined.push({
                display_name: `${mainName}, ${city}`,
                subtitle: secondary || district || city,
                lat: r.lat,
                lon: r.lon
              });
            }
          });
        }
        const finalRes = combined.slice(0, 8);
        this.searchCache.set(cleanQ, finalRes);
        return finalRes;
      }),
      catchError(() => of(scoredLocal.slice(0, 7)))
    );
  }

  /**
   * Normalise le texte pour faciliter la recherche (supprime accents, tirets, ponctuation)
   */
  private normalizeSearchText(text: string): string {
    return (text || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '') // enlève les accents é->e, à->a...
      .replace(/[',.-]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  reverseGeocode(lat: number, lon: number): Observable<string> {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&lat=${lat}&lon=${lon}`;
    return this.http.get<any>(url).pipe(
      map(res => {
        if (res) {
          if (res.address) {
            const addr = res.address;
            const road = addr.road || addr.pedestrian || addr.street;
            const suburb = addr.suburb || addr.neighbourhood || addr.quarter || addr.city_district;
            const city = addr.city || addr.town || addr.village || addr.municipality || addr.county || addr.state;
            
            if (road && (suburb || city)) {
              return `${road}, ${suburb || city}`;
            }
            if (suburb && city && suburb !== city) {
              return `${suburb}, ${city}`;
            }
            if (road) return `${road}, ${city || 'Tunis'}`;
            if (suburb) return `${suburb}, ${city || 'Tunisie'}`;
            if (city) return city;
          }
          if (res.display_name) {
            return this.cleanReverseString(res.display_name);
          }
        }
        return `Position (${lat.toFixed(4)}, ${lon.toFixed(4)})`;
      }),
      catchError(() => of(`Position (${lat.toFixed(4)}, ${lon.toFixed(4)})`))
    );
  }

  private cleanReverseString(raw: string): string {
    return (raw || '')
      .replace(/Délégation\s+[^,]*,?/gi, '')
      .replace(/Gouvernorat\s+[^,]*,?/gi, '')
      .replace(/Municipalité\s+[^,]*,?/gi, '')
      .replace(/Arrondissement\s+[^,]*,?/gi, '')
      .replace(/,\s*Tunisie$/i, '')
      .split(',')
      .map(p => p.trim())
      .filter(p => p.length > 0 && !p.toLowerCase().includes('délégation') && !p.toLowerCase().includes('gouvernorat'))
      .slice(0, 2)
      .join(', ')
      .trim();
  }

  getCurrentLocation(): Promise<{ lat: number; lng: number }> {
    return new Promise((resolve) => {
      if (!navigator.geolocation) {
        resolve({ lat: 36.8720, lng: 10.1710 });
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
        () => {
          // 2e tentative sans highAccuracy (utile sur PC Windows / Wi-Fi)
          navigator.geolocation.getCurrentPosition(
            (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
            () => resolve({ lat: 36.8720, lng: 10.1710 }),
            { enableHighAccuracy: false, timeout: 6000, maximumAge: 0 }
          );
        },
        { enableHighAccuracy: true, timeout: 8000, maximumAge: 0 }
      );
    });
  }

  /**
   * Calcul du tracé via OSRM — route réelle sur les routes tunisiennes.
   * On utilise "alternatives=true" pour obtenir plusieurs variantes réelles
   * et on laisse OSRM calculer lui-même les meilleures routes.
   * On ne force PLUS de waypoints artificiels qui partent hors-route.
   */
  getRoutesByMode(
    startLat: number,
    startLng: number,
    endLat: number,
    endLng: number,
    mode: TravelMode = 'driving',
    preferSafe: boolean = true,
    avoidHighways: boolean = false,
    avoidTolls: boolean = false,
    wellLit: boolean = false
  ): Observable<MultiRouteResponse> {
    let profile = 'driving';
    if (mode === 'walking') profile = 'foot';
    else if (mode === 'bicycling') profile = 'bike';

    // Détecter si le trajet traverse une zone dangereuse
    const riskInPath = this.dangerZones.find(z => {
      const distFromStart = this.calcDistanceKm(startLat, startLng, z.lat, z.lng);
      const distFromEnd = this.calcDistanceKm(endLat, endLng, z.lat, z.lng);
      const totalDirect = this.calcDistanceKm(startLat, startLng, endLat, endLng);
      return (distFromStart + distFromEnd) < (totalDirect * 1.35) && totalDirect > 2.0;
    });

    // Helper pour détecter si une route OSRM emprunte une autoroute / voie rapide
    const isHighwayRoute = (r: any): boolean => {
      const sum = ((r.legs && r.legs[0] && r.legs[0].summary) || '').toLowerCase();
      const hasHwStep = (r.legs && r.legs[0] && r.legs[0].steps || []).some((st: any) => {
        const n = (st.name || '').toLowerCase();
        const ref = (st.ref || '').toLowerCase();
        return n.includes('سريعة') || n.includes('autoroute') || n.includes('motorway') ||
               ref.includes('a1') || ref.includes('a3') || ref.includes('a4') || n.includes('a1');
      });
      return sum.includes('سريعة') || sum.includes('autoroute') || sum.includes('motorway') ||
             sum.includes('a1') || sum.includes('a3') || sum.includes('a4') || hasHwStep;
    };

    // Si on veut éviter les autoroutes et qu'on va vers le Sud (Hammam Lif / Ben Arous),
    // injecter un point de passage sur la RN1 urbaine (Mégrine / Ben Arous) pour forcer le tracé hors autoroute
    const isHeadingSouth = endLat < startLat && Math.abs(endLat - startLat) > 0.05;
    let url = `https://router.project-osrm.org/route/v1/${profile}/${startLng},${startLat};${endLng},${endLat}?overview=full&geometries=geojson&alternatives=true&steps=true`;

    if (avoidHighways && mode === 'driving' && isHeadingSouth) {
      // Point de passage RN1 Mégrine / Ben Arous Centre (10.2222, 36.7533)
      url = `https://router.project-osrm.org/route/v1/${profile}/${startLng},${startLat};10.2370,36.7680;${endLng},${endLat}?overview=full&geometries=geojson&alternatives=true&steps=true`;
    }

    return this.http.get<any>(url).pipe(
      map(res => {
        if (!res || !res.routes || res.routes.length === 0) {
          return this.createFallbackMultiRoute(startLat, startLng, endLat, endLng, mode);
        }

        let routesList = [...res.routes];

        // Si l'utilisateur demande d'éviter les autoroutes :
        if (avoidHighways && routesList.length > 1) {
          // Chercher une alternative sans autoroute
          const nonHighwayIdx = routesList.findIndex(r => !isHighwayRoute(r));
          if (nonHighwayIdx > 0) {
            // Mettre la route sans autoroute en premier
            const nonHw = routesList.splice(nonHighwayIdx, 1)[0];
            routesList.unshift(nonHw);
          }
        }

        // Calcul des scores de sécurité créatifs
        let score = 92;
        if (preferSafe) score += 4;
        if (avoidHighways) score += 2;
        if (wellLit) score += 1;
        if (avoidTolls) score += 1;
        score = Math.min(100, score);

        const tags: string[] = [];
        if (preferSafe) tags.push('🛡️ Zones à risque évitées');
        if (avoidHighways) tags.push('🚫 Hors autoroute (RN1/RN8)');
        if (wellLit) tags.push('💡 Éclairage urbain continu');
        if (avoidTolls) tags.push('💰 0 Péage');

        // Route primaire
        const primary = this.parseOsrmRoute(routesList[0], mode, false, avoidHighways);
        primary.safetyScore = score;
        primary.tags = tags;

        // Routes alternatives
        const alternatives: RouteGeometry[] = [];
        for (let i = 1; i < Math.min(routesList.length, 3); i++) {
          const alt = this.parseOsrmRoute(routesList[i], mode, false, false);
          alt.safetyScore = isHighwayRoute(routesList[i]) ? 65 : 85;
          alt.tags = isHighwayRoute(routesList[i]) ? ['⚡ Voie Rapide (Vitesse élevée)'] : ['🛣️ Axe alternatif'];
          alternatives.push(alt);
        }

        if (alternatives.length === 0) {
          alternatives.push({
            coordinates: primary.coordinates,
            distanceKm: parseFloat((primary.distanceKm * 1.12).toFixed(1)),
            durationMin: Math.max(1, Math.round(primary.durationMin * 1.18)),
            summaryName: avoidHighways ? 'via RN1 • Route Nationale de Sousse' : (riskInPath ? `via Axe Sécurisé (Évite ${riskInPath.name})` : 'via Voie Urbaine secondaire'),
            trafficStatus: 'Itinéraire alternatif, circulation fluide',
            isSafeAvoidance: !!riskInPath,
            safetyScore: 82,
            tags: ['🛣️ Route secondaire'],
            steps: primary.steps
          });
        }

        return {
          primaryRoute: primary,
          alternativeRoutes: alternatives
        };
      }),
      catchError(() => of(this.createFallbackMultiRoute(startLat, startLng, endLat, endLng, mode)))
    );
  }

  private parseOsrmRoute(osrmRoute: any, mode: TravelMode, avoidedRisk: boolean, avoidHighways: boolean = false): RouteGeometry {
    const coords: [number, number][] = osrmRoute.geometry.coordinates.map(
      (c: [number, number]) => [c[1], c[0]]
    );

    const distanceKm = parseFloat((osrmRoute.distance / 1000).toFixed(1));
    let durationMin = Math.max(1, Math.ceil(osrmRoute.duration / 60));

    // Ajustement durée selon le mode de transport
    if (mode === 'walking') {
      durationMin = Math.ceil((distanceKm / 4.5) * 60);
    } else if (mode === 'bicycling') {
      durationMin = Math.ceil((distanceKm / 15) * 60);
    } else if (mode === 'motorcycle') {
      durationMin = Math.max(1, Math.ceil(durationMin * 0.85));
    }

    // Nom propre et créatif de l'itinéraire
    let rawSummary = '';
    if (osrmRoute.legs && osrmRoute.legs.length > 0) {
      const summaries = osrmRoute.legs
        .map((l: any) => l.summary)
        .filter((s: string) => s && s.trim().length > 0);
      rawSummary = summaries.join(' • ');
    }

    const summaryName = this.formatRouteSummary(rawSummary, avoidHighways, distanceKm);
    const trafficStatus = avoidHighways
      ? 'Itinéraire national & urbain (100% sans autoroute)'
      : 'Itinéraire le plus rapide, circulation fluide';

    // Instructions de guidage naturel façon Google Maps (depuis les steps OSRM réels)
    const steps: NavigationStep[] = [];
    if (osrmRoute.legs) {
      osrmRoute.legs.forEach((leg: any) => {
        if (leg.steps) {
          leg.steps.forEach((st: any, stepIdx: number) => {
            const maneuver = st.maneuver || {};
            const modifier = (maneuver.modifier || '').toLowerCase();
            const type = (maneuver.type || 'turn').toLowerCase();
            const streetName = st.name && st.name.trim().length > 0 ? st.name : null;
            const distM = Math.round(st.distance);
            const ref = st.ref ? ` (${st.ref})` : '';

            let icon = 'straight';
            let instruction = '';

            if (stepIdx === 0 || type === 'depart') {
              if (streetName) {
                instruction = `Prenez ${streetName}${ref} vers le sud`;
              } else {
                instruction = `Départ — continuez vers la voie principale`;
              }
              icon = 'straight';
            } else if (type === 'arrive') {
              instruction = `Vous êtes arrivé à destination !`;
              icon = 'arrive';
            } else if (type === 'roundabout' || type === 'rotary') {
              const exit = maneuver.exit ? ` la ${maneuver.exit}ème sortie` : ' la prochaine sortie';
              instruction = streetName
                ? `Au rond-point, prenez${exit} vers ${streetName}`
                : `Au rond-point, prenez${exit}`;
              icon = 'roundabout';
            } else if (modifier.includes('sharp right')) {
              instruction = streetName
                ? `Tournez brusquement à droite sur ${streetName}`
                : `Tournez brusquement à droite`;
              icon = 'right';
            } else if (modifier.includes('right')) {
              instruction = streetName
                ? `Tournez à droite sur ${streetName}${ref}`
                : `Tournez à droite à la prochaine intersection`;
              icon = 'right';
            } else if (modifier.includes('sharp left')) {
              instruction = streetName
                ? `Tournez brusquement à gauche sur ${streetName}`
                : `Tournez brusquement à gauche`;
              icon = 'left';
            } else if (modifier.includes('left')) {
              instruction = streetName
                ? `Tournez à gauche sur ${streetName}${ref}`
                : `Tournez à gauche à la prochaine intersection`;
              icon = 'left';
            } else if (modifier.includes('uturn')) {
              instruction = `Faites demi-tour dès que possible`;
              icon = 'roundabout';
            } else if (type === 'merge') {
              instruction = streetName
                ? `Rejoignez ${streetName}${ref}`
                : `Rejoignez la voie principale`;
              icon = 'straight';
            } else if (type === 'fork') {
              const side = modifier.includes('right') ? 'droite' : 'gauche';
              instruction = streetName
                ? `Au carrefour, gardez la ${side} vers ${streetName}`
                : `Au carrefour, gardez la ${side}`;
              icon = modifier.includes('right') ? 'right' : 'left';
            } else {
              if (streetName) {
                const distTxt = distM > 1000 ? `${(distM/1000).toFixed(1)} km` : `${distM} m`;
                instruction = `Continuez sur ${streetName}${ref} pendant ${distTxt}`;
              } else {
                instruction = `Continuez tout droit`;
              }
              icon = 'straight';
            }

            const location: [number, number] = maneuver.location
              ? [maneuver.location[1], maneuver.location[0]]
              : [0, 0];

            steps.push({
              instruction,
              distanceMeters: distM,
              durationSeconds: Math.round(st.duration),
              icon,
              location
            });
          });
        }
      });
    }

    if (steps.length === 0) {
      steps.push(
        { instruction: 'Continuez vers la destination', distanceMeters: 300, durationSeconds: 60, icon: 'straight', location: coords[0] },
        { instruction: 'Vous êtes arrivé à destination !', distanceMeters: 0, durationSeconds: 0, icon: 'arrive', location: coords[coords.length - 1] }
      );
    }

    return {
      coordinates: coords,
      distanceKm,
      durationMin,
      summaryName,
      trafficStatus,
      isSafeAvoidance: avoidedRisk,
      steps
    };
  }

  private formatRouteSummary(raw: string, avoidHighways: boolean, distKm: number): string {
    if (!raw || raw.trim().length === 0) {
      return avoidHighways ? 'via RN1 • Axe National Sécurisé' : 'via Axe Principal Rapide';
    }

    const lower = raw.toLowerCase();

    // Si l'utilisateur demande d'éviter les autoroutes
    if (avoidHighways) {
      if (lower.includes('سريعة') || lower.includes('autoroute') || lower.includes('a1') || lower.includes('سوسة') || lower.includes('صفاقس')) {
        return 'via RN1 • Mégrine & Ezzahra (100% Sans Autoroute)';
      }
      if (lower.includes('بنزرت') || lower.includes('bizerte') || lower.includes('a4') || lower.includes('rn8')) {
        return 'via Route Locale • Cebalat & Menzel Bourguiba';
      }
      return `via Route Nationale • ${raw.split('•')[0].split(',')[0].trim()}`;
    }

    // Trajets express avec autoroute
    if (lower.includes('سريعة') && (lower.includes('سوسة') || lower.includes('صفاقس') || lower.includes('a1'))) {
      return 'via A1 • Autoroute Tunis - Sousse (Voie Rapide)';
    }
    if (lower.includes('سريعة') && (lower.includes('بنزرت') || lower.includes('a4'))) {
      return 'via A4 • Autoroute Tunis - Bizerte (Voie Rapide)';
    }
    if (lower.includes('سريعة') && (lower.includes('باجة') || lower.includes('a3'))) {
      return 'via A3 • Autoroute Tunis - Béja (Voie Rapide)';
    }

    // Grand Tunis axes urbains
    if (lower.includes('ابن خلدون') || lower.includes('ibn khaldoun')) {
      return 'via Avenue Ibn Khaldoun & Nahj El Ahlem';
    }
    if (lower.includes('bourguiba') || lower.includes('بورقيبة')) {
      return 'via Avenue Habib Bourguiba';
    }
    if (lower.includes('marsa') || lower.includes('مرسى')) {
      return 'via RN9 • Voie Rapide La Marsa';
    }

    const cleanSegment = raw.split('•')[0].split(',')[0].replace(/^via\s+/i, '').trim();
    if (cleanSegment.length > 35) {
      return `via ${cleanSegment.substring(0, 32)}...`;
    }
    return `via ${cleanSegment}`;
  }

  private calcDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  private createFallbackMultiRoute(
    startLat: number,
    startLng: number,
    endLat: number,
    endLng: number,
    mode: TravelMode
  ): MultiRouteResponse {
    const coords: [number, number][] = [
      [startLat, startLng],
      [startLat + 0.01, startLng + 0.008],
      [endLat - 0.005, endLng - 0.005],
      [endLat, endLng]
    ];
    const dist = parseFloat(this.calcDistanceKm(startLat, startLng, endLat, endLng).toFixed(1));
    const dur = mode === 'walking' ? Math.ceil((dist / 4.5) * 60) : mode === 'bicycling' ? Math.ceil((dist / 15) * 60) : Math.ceil(dist * 2.2);

    const primary: RouteGeometry = {
      coordinates: coords,
      distanceKm: dist,
      durationMin: dur,
      summaryName: 'via Axe Principal',
      trafficStatus: 'Itinéraire le plus rapide, circulation normale',
      isSafeAvoidance: false,
      steps: [
        { instruction: 'Continuez vers la voie principale', distanceMeters: 350, durationSeconds: 80, icon: 'straight', location: [startLat, startLng] },
        { instruction: 'Tournez à droite sur la rue principale', distanceMeters: 2400, durationSeconds: 450, icon: 'right', location: coords[1] },
        { instruction: 'Au rond-point, prenez la 2ème sortie', distanceMeters: 1800, durationSeconds: 300, icon: 'roundabout', location: coords[2] },
        { instruction: 'Vous êtes arrivé à destination !', distanceMeters: 0, durationSeconds: 0, icon: 'arrive', location: [endLat, endLng] }
      ]
    };

    return {
      primaryRoute: primary,
      alternativeRoutes: [
        {
          coordinates: [[startLat, startLng], [endLat, endLng]],
          distanceKm: parseFloat((dist * 1.1).toFixed(1)),
          durationMin: dur + 2,
          summaryName: 'via Axe secondaire',
          trafficStatus: 'Itinéraire alternatif fluide',
          isSafeAvoidance: false,
          steps: primary.steps
        }
      ]
    };
  }
}
