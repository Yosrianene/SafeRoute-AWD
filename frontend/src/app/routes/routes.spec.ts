import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { Incident } from '../incidents/incident.model';
import { keycloak } from '../keycloak';
import { AdminItineraires } from '../pages/admin-itineraires/admin-itineraires';
import { Favoris } from '../pages/favoris/favoris';
import { Historique } from '../pages/historique/historique';
import { Itineraires } from '../pages/itineraires/itineraires';
import { Guidage } from './guidage';
import { LIEUX, chercherLieux } from './lieux';
import { Itinerary } from './route.model';
import { evaluerSecurite, meilleurTrajet } from './securite';
import { OsrmReponse, lireTrajets } from './trace-api';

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

// Deux trajets : tout droit vers l'est (environ 890 m), puis un détour par le nord
const osrm: OsrmReponse = {
  routes: [
    {
      distance: 890,
      duration: 120,
      geometry: {
        coordinates: [
          [10, 36.8],
          [10.005, 36.8],
          [10.01, 36.8],
        ],
      },
      legs: [
        {
          summary: 'Avenue Bourguiba',
          steps: [
            { name: 'Avenue Bourguiba', distance: 445, maneuver: { type: 'depart' } },
            {
              name: 'شارع محمد الخامس',
              distance: 445,
              maneuver: { type: 'turn', modifier: 'right' },
            },
            { name: '', distance: 0, maneuver: { type: 'arrive' } },
          ],
        },
      ],
    },
    {
      distance: 2100,
      duration: 240,
      geometry: {
        coordinates: [
          [10, 36.8],
          [10.005, 36.81],
          [10.01, 36.8],
        ],
      },
      legs: [{ summary: 'Détour', steps: [] }],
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
  const trajets = lireTrajets(osrm);

  it('traduit les étapes, sans faire lire l’arabe par la voix', () => {
    expect(trajets[0].etapes.map((e) => e.voix)).toEqual([
      'Démarrez : Avenue Bourguiba',
      'Tournez à droite',
      'Vous êtes arrivé à destination',
    ]);
    expect(trajets[0].etapes[1].texte).toContain('شارع');
    expect(trajets[0].etapes[1].debutM).toBe(445);
  });

  it('recommande le trajet qui évite les incidents validés', () => {
    expect(meilleurTrajet(trajets, [])).toBe(0);
    expect(meilleurTrajet(trajets, [incident])).toBe(1);
    expect(meilleurTrajet(trajets, [{ ...incident, status: 'EN_ATTENTE' }])).toBe(0);
    expect(evaluerSecurite(trajets[0], [incident]).niveau).toBe('HIGH');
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

  it('cherche un trajet réel, puis l’enregistre avec sa distance', () => {
    const page = TestBed.createComponent(Itineraires);
    page.detectChanges();
    http.expectOne('/api/incidents').flush([incident]);
    http.expectOne(MES_ITINERAIRES).flush([]);
    http.expectOne('/api/users/me/home').flush({ preferredMode: 'VELO' });

    const instance = page.componentInstance;
    instance['choisirLieu']('depart', LIEUX[0]);
    instance['placer']('arrivee', 'lieu inconnu', null);
    expect(instance['pret']()).toBe(false);
    instance['choisirLieu']('arrivee', LIEUX[1]);
    instance['chercher']();
    http.expectOne((r) => r.url.includes('/routed-bike/')).flush(osrm);
    page.detectChanges();
    expect(instance['choisi']()).toBe(1);
    expect(page.nativeElement.textContent).toContain('Risque élevé');

    instance['enregistrer']();
    const req = http.expectOne({ method: 'POST', url: '/api/routes/itineraries' });
    expect(req.request.body).toMatchObject({ startLat: LIEUX[0].lat, distance: 2.1, duration: 4 });
    req.flush(enregistre);
    http.expectOne(MES_ITINERAIRES).flush([enregistre]);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('Tunis → La Marsa');
  });

  it('affiche les favoris avec leur trajet', () => {
    const page = TestBed.createComponent(Favoris);
    page.detectChanges();
    http
      .expectOne('/api/routes/favorites/user/kc-42')
      .flush([{ id: 1, itineraryId: 7, name: 'Travail', createdAt: '2026-12-23T10:00:00' }]);
    http.expectOne(MES_ITINERAIRES).flush([enregistre]);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('Travail');
    expect(page.nativeElement.querySelector('a.btn-primary').getAttribute('href')).toBe(
      '/app/itineraires?trajet=7',
    );
  });

  it('affiche l’historique et ses statistiques', () => {
    const page = TestBed.createComponent(Historique);
    page.detectChanges();
    http
      .expectOne('/api/routes/history')
      .flush([{ id: 1, itineraryId: 7, traveledAt: '2026-12-23T10:00:00', durationMinutes: 18 }]);
    http.expectOne(MES_ITINERAIRES).flush([enregistre]);
    http.expectOne('/api/routes/history/user/kc-42/stats').flush({
      totalTrips: 1,
      totalDistanceKm: 14.9,
      totalDurationMinutes: 18,
      mostFrequentDestination: 'La Marsa',
    });
    page.detectChanges();
    expect(page.nativeElement.querySelectorAll('tbody tr').length).toBe(1);
    expect(page.nativeElement.textContent).toContain('Destination fréquente');
  });

  it('réserve la liste de tous les itinéraires à l’administrateur', () => {
    const refus = TestBed.createComponent(AdminItineraires);
    refus.detectChanges();
    expect(refus.nativeElement.textContent).toContain('Accès réservé');

    keycloak.tokenParsed = { realm_access: { roles: ['ADMIN'] } };
    const page = TestBed.createComponent(AdminItineraires);
    page.detectChanges();
    http.expectOne('/api/incidents').flush([]);
    http.expectOne('/api/routes/itineraries').flush([enregistre]);
    http
      .expectOne('/api/users')
      .flush([{ keycloakId: 'kc-42', firstName: 'Sami', lastName: 'Test', email: null }]);
    page.detectChanges();
    expect(page.nativeElement.querySelector('tbody').textContent).toContain('Sami Test');
  });
});
