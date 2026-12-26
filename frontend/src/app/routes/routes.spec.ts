import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Incident } from '../incidents/incident.model';
import { keycloak } from '../keycloak';
import { AdminItineraires } from '../pages/admin-itineraires/admin-itineraires';
import { Favoris } from '../pages/favoris/favoris';
import { Historique } from '../pages/historique/historique';
import { Dashboard } from '../pages/dashboard/dashboard';
import { Itineraires } from '../pages/itineraires/itineraires';
import { Zone } from '../zones/zone.model';
import { Guidage } from './guidage';
import { chercherLieux } from './lieux';
import { Itinerary } from './route.model';
import { aContourner, evaluerSecurite, meilleurTrajet } from './securite';
import { ValhallaReponse, lireTrajets, sansArabe } from './trace-api';
import { TrajetStore } from './trajet.store';

const MES_ITINERAIRES = '/api/routes/itineraries/user/kc-42';
const enregistre: Itinerary = {
  id: 7,
  userId: 'kc-42',
  name: 'Tunis → La Marsa',
  startLocation: 'Tunis',
  endLocation: 'La Marsa',
  startLat: 36.8,
  startLng: 10.18,
  endLat: 36.87,
  endLng: 10.32,
  distance: 14.9,
  duration: 18,
  createdAt: '2026-12-23T10:00:00',
};

/** Écrit un tracé au format de Valhalla (inverse de "decoder"). */
function encoder(points: [number, number][]): string {
  let texte = '';
  let avant = [0, 0];
  for (const point of points) {
    const entiers = point.map((v) => Math.round(v * 1e6));
    entiers.forEach((v, i) => {
      const ecart = v - avant[i];
      let reste = ecart < 0 ? ~(ecart << 1) : ecart << 1;
      for (; reste >= 0x20; reste >>= 5) {
        texte += String.fromCharCode((0x20 | (reste & 0x1f)) + 63);
      }
      texte += String.fromCharCode(reste + 63);
    });
    avant = entiers;
  }
  return texte;
}

// Deux trajets : tout droit vers l'est (environ 890 m), puis un détour par le nord
const reponse: ValhallaReponse = {
  trip: {
    summary: { length: 0.89, time: 120, has_toll: false, has_highway: false },
    legs: [
      {
        shape: encoder([
          [36.8, 10],
          [36.8, 10.005],
          [36.8, 10.01],
        ]),
        maneuvers: [
          {
            type: 1,
            instruction: 'Conduisez vers l’est sur Avenue Bourguiba.',
            length: 0.445,
            street_names: ['Avenue Bourguiba'],
          },
          { type: 10, instruction: 'Tournez à droite dans شارع محمد الخامس.', length: 0.445 },
          { type: 4, instruction: 'Vous êtes arrivé à destination.', length: 0 },
        ],
      },
    ],
  },
  alternates: [
    {
      trip: {
        summary: { length: 2.1, time: 240, has_toll: false, has_highway: false },
        legs: [
          {
            shape: encoder([
              [36.8, 10],
              [36.81, 10.005],
              [36.8, 10.01],
            ]),
            maneuvers: [],
          },
        ],
      },
    },
  ],
};
const incident: Incident = {
  id: 1,
  type: 'AGRESSION',
  description: 'Test',
  latitude: 36.8005,
  longitude: 10.005,
  gravite: 5,
  status: 'VALIDE',
  date: '2026-12-23T10:00:00',
  userId: null,
};

describe('Trajets', () => {
  const trajets = lireTrajets(reponse);

  it('traduit les étapes, sans faire lire l’arabe par la voix', () => {
    expect(trajets[0].etapes.map((e) => e.voix)).toEqual([
      'Conduisez vers l’est sur Avenue Bourguiba.',
      'Tournez à droite.',
      'Vous êtes arrivé à destination.',
    ]);
    expect(trajets[0].etapes[1].texte).toContain('شارع');
    expect(trajets[0].etapes[1].debutM).toBe(445);
    expect(trajets[0].resume).toBe('Avenue Bourguiba');
    expect(sansArabe('Entrez dans باب سعدون et prenez la 2e sortie dans RL452/طريق مفتاح.')).toBe(
      'Au rond-point, prenez la 2e sortie dans RL452.',
    );
  });

  it('note les trajets avec les zones à risque de MS5', () => {
    const zone = (riskScore: number, level: 'FAIBLE' | 'ELEVE', latitude: number): Zone => ({
      id: `zone-${latitude}`,
      latitude,
      longitude: 10.005,
      radiusMeters: 200,
      riskScore,
      level,
      incidentCount: 1,
      lastUpdated: '',
    });
    const zones = [zone(10, 'FAIBLE', 36.81), zone(80, 'ELEVE', 36.8)];
    expect(evaluerSecurite(trajets[0], [], zones)).toMatchObject({ niveau: 'HIGH', indice: 20 });
    expect(evaluerSecurite(trajets[1], [], zones)).toMatchObject({ niveau: 'LOW', indice: 90 });
    expect(evaluerSecurite(trajets[0], [], [])).toMatchObject({ niveau: 'LOW', indice: 100 });
    expect(meilleurTrajet(trajets, [], zones)).toBe(1);
  });

  it('recommande le trajet qui évite les incidents validés', () => {
    expect(meilleurTrajet(trajets, [], [])).toBe(0);
    expect(meilleurTrajet(trajets, [incident], [])).toBe(1);
    expect(meilleurTrajet(trajets, [{ ...incident, status: 'EN_ATTENTE' }], [])).toBe(0);
    expect(evaluerSecurite(trajets[0], [incident], []).points).toBe(5);
    // On ne contourne pas un incident situé au départ
    const loin = { lat: 36.9, lng: 10.2 };
    expect(aContourner(trajets, [incident], [loin])).toEqual([{ lat: 36.8005, lng: 10.005 }]);
    expect(aContourner(trajets, [incident], [{ lat: 36.8005, lng: 10.005 }])).toEqual([]);
  });

  it('guide jusqu’à l’arrivée et signale une sortie du trajet', () => {
    TestBed.configureTestingModule({ providers: [Guidage] });
    vi.useFakeTimers();
    const guidage = TestBed.inject(Guidage);
    guidage.demarrer(trajets[0], true);
    expect(guidage.prochaine()?.texte).toContain('Tournez à droite');
    guidage.avancer({ lat: 36.81, lng: 10.002 });
    expect(guidage.horsTrajet()).toBe(true);
    guidage.avancer({ lat: 36.8, lng: 10.007 });
    expect(guidage.horsTrajet()).toBe(false);
    expect(guidage.prochaine()?.texte).toContain('arrivé');
    guidage.avancer({ lat: 36.8, lng: 10.0099 });
    expect(guidage.etat()).toBe('arrive');
    vi.useRealTimers();
  });

  it('trouve un lieu sans tenir compte des accents', () => {
    expect(chercherLieux('béja').length).toBeGreaterThan(0);
    expect(chercherLieux('beja')).toEqual(chercherLieux('BÉJA'));
  });
});

describe('Pages itinéraires', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    keycloak.subject = 'kc-42';
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    keycloak.subject = undefined;
    keycloak.tokenParsed = undefined;
    http.verify();
  });

  function charger(historique: unknown[] = []): void {
    TestBed.inject(TrajetStore).load();
    http.expectOne(MES_ITINERAIRES).flush([enregistre, { ...enregistre, id: 6, name: 'Ancien' }]);
    http
      .expectOne('/api/routes/favorites/user/kc-42')
      .flush([{ id: 1, itineraryId: 7, name: 'Travail', createdAt: '2026-12-23T10:00:00' }]);
    http.expectOne('/api/routes/history').flush(historique);
  }

  it('contourne un incident, puis enregistre le trajet avec sa distance', () => {
    vi.useFakeTimers();
    const page = TestBed.createComponent(Dashboard);
    page.detectChanges();
    http.expectOne('/api/incidents').flush([incident]);
    http.expectOne('/api/risk-zones').flush([
      {
        id: 'zone-1',
        latitude: 36.8005,
        longitude: 10.005,
        radiusMeters: 200,
        riskScore: 80,
        incidentCount: 4,
        level: 'ELEVE',
        lastUpdated: '2026-12-26T10:00:00',
      },
      {
        id: 'zone-2',
        latitude: 36.81,
        longitude: 10.005,
        radiusMeters: 200,
        riskScore: 10,
        incidentCount: 1,
        level: 'FAIBLE',
        lastUpdated: '2026-12-26T10:00:00',
      },
    ]);

    const instance = page.componentInstance;
    const lire = (r: { params: { get(nom: string): string | null } }) =>
      JSON.parse(r.params.get('json')!);
    instance['placer']('depart', 'A', { lat: 36.8, lng: 9.99 });
    instance['placer']('arrivee', 'lieu inconnu', null);
    instance['chercher']();
    http.expectNone((r) => r.url.includes('valhalla'));
    instance['choisirLieu']('arrivee', { nom: 'B', lat: 36.8, lng: 10.02 });

    const direct = http.expectOne((r) => r.url.includes('valhalla'));
    expect(lire(direct.request)).not.toHaveProperty('exclude_polygons');
    direct.flush({ trip: reponse.trip });
    vi.advanceTimersByTime(1100);
    const detour = http.expectOne((r) => r.url.includes('valhalla'));
    expect(lire(detour.request).exclude_polygons.length).toBe(1);
    detour.flush(reponse.alternates![0]);
    page.detectChanges();
    expect(instance['trajet']()?.distanceKm).toBe(2.1);
    expect(page.nativeElement.textContent).toContain('Risque élevé');
    expect(page.nativeElement.textContent).toContain('Traverse une zone à risque faible');
    expect(instance['dureeMode']('VOITURE')).toBe('4 min');
    expect(instance['dureeMode']('VELO')).toBe('…');

    instance['enregistrer']();
    const req = http.expectOne({ method: 'POST', url: '/api/routes/itineraries' });
    expect(req.request.body).toMatchObject({ name: 'A → B', distance: 2.1, duration: 4 });
    req.flush(enregistre);
    http.match((r) => r.url.startsWith('/api/routes/'));
    page.destroy();
    vi.useRealTimers();
  });

  it('affiche les itinéraires et supprime les doublons sans toucher au favori', () => {
    charger();
    const page = TestBed.createComponent(Itineraires);
    page.detectChanges();
    expect(page.nativeElement.querySelectorAll('tbody tr').length).toBe(2);
    expect(page.nativeElement.querySelector('tbody a').getAttribute('href')).toBe(
      '/app/dashboard?trajet=7',
    );
    vi.stubGlobal('confirm', () => true);
    page.componentInstance['nettoyer']();
    http.expectOne({ method: 'DELETE', url: '/api/routes/itineraries/6' }).flush(null);
    vi.unstubAllGlobals();
    http.match(() => true);
  });

  it('affiche les favoris avec leur trajet', () => {
    charger();
    const page = TestBed.createComponent(Favoris);
    page.detectChanges();
    const carte: HTMLElement = page.nativeElement.querySelector('article');
    expect(carte.textContent).toContain('Travail');
    expect(carte.textContent).toContain('Route côtière');
    expect(carte.querySelector('a')?.getAttribute('href')).toBe('/app/dashboard?trajet=7');
  });

  it('affiche l’historique et son total', () => {
    charger([{ id: 1, itineraryId: 7, traveledAt: '2026-12-23T10:00:00', durationMinutes: 78 }]);
    const page = TestBed.createComponent(Historique);
    page.detectChanges();
    expect(page.nativeElement.querySelectorAll('li').length).toBe(1);
    expect(page.nativeElement.textContent).toContain('1 h 18');
  });

  it('réserve la liste de tous les itinéraires à l’administrateur', () => {
    const refus = TestBed.createComponent(AdminItineraires);
    refus.detectChanges();
    expect(refus.nativeElement.textContent).toContain('Accès réservé');

    keycloak.tokenParsed = { realm_access: { roles: ['ADMIN'] } };
    const page = TestBed.createComponent(AdminItineraires);
    page.detectChanges();
    http.expectOne('/api/incidents').flush([]);
    http.expectOne('/api/risk-zones').flush([]);
    http.expectOne('/api/routes/itineraries').flush([enregistre]);
    http
      .expectOne('/api/users')
      .flush([{ keycloakId: 'kc-42', firstName: 'Sami', lastName: 'Test', email: null }]);
    page.detectChanges();
    expect(page.nativeElement.querySelector('tbody').textContent).toContain('Sami Test');
  });
});
