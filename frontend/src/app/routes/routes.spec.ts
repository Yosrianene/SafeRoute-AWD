import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { keycloak } from '../keycloak';
import { Favoris } from '../pages/favoris/favoris';
import { Historique } from '../pages/historique/historique';
import { Itineraires } from '../pages/itineraires/itineraires';
import { LIEUX } from './lieux';
import { Itinerary } from './route.model';

const MES_ITINERAIRES = '/api/routes/itineraries/user/kc-42';
const trajet: Itinerary = {
  id: 7,
  name: 'Tunis → La Marsa',
  startLocation: 'Tunis',
  endLocation: 'La Marsa',
  startLat: 36.8,
  startLng: 10.18,
  endLat: 36.87,
  endLng: 10.32,
  distance: 14.9,
  duration: 18,
};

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
    http.verify();
  });

  it('cherche entre deux lieux de la liste et affiche le trajet recommandé', () => {
    const page = TestBed.createComponent(Itineraires);
    page.detectChanges();
    http.expectOne(MES_ITINERAIRES).flush([]);

    page.componentInstance['saisir']('depart', LIEUX[0].nom);
    page.componentInstance['saisir']('arrivee', 'lieu inconnu');
    expect(page.componentInstance['pret']()).toBe(false);
    page.componentInstance['saisir']('arrivee', LIEUX[1].nom);
    page.componentInstance['chercher']();

    const req = http.expectOne({ method: 'POST', url: '/api/routes/search' });
    expect(req.request.body).toMatchObject({ startLat: LIEUX[0].lat, endLng: LIEUX[1].lng });
    const option = { distanceKm: 14.9, durationMinutes: 18, safetyScore: 72, riskLevel: 'LOW' };
    req.flush({ itinerary: trajet, options: [{ ...option, label: 'Direct', recommended: true }] });
    http.expectOne(MES_ITINERAIRES).flush([trajet]);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('Recommandé');
    expect(page.nativeElement.textContent).toContain('Tunis → La Marsa');
  });

  it('affiche les favoris avec leur trajet', () => {
    const page = TestBed.createComponent(Favoris);
    page.detectChanges();
    http
      .expectOne('/api/routes/favorites/user/kc-42')
      .flush([{ id: 1, itineraryId: 7, name: 'Travail', createdAt: '2026-12-23T10:00:00' }]);
    http.expectOne(MES_ITINERAIRES).flush([trajet]);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('Travail');
    expect(page.nativeElement.textContent).toContain('Tunis → La Marsa');
  });

  it('affiche l’historique et ses statistiques', () => {
    const page = TestBed.createComponent(Historique);
    page.detectChanges();
    http
      .expectOne('/api/routes/history')
      .flush([{ id: 1, itineraryId: 7, traveledAt: '2026-12-23T10:00:00', durationMinutes: 18 }]);
    http.expectOne(MES_ITINERAIRES).flush([trajet]);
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
});
