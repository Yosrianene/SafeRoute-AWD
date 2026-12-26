import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Notifications } from '../pages/notifications/notifications';

const notification = (id: string, status: string) => ({
  id,
  status,
  type: 'RISK_ZONE',
  title: `Notification ${id}`,
  message: 'Score 70/100',
  priority: 'HIGH',
  date: '2026-12-26T10:00:00Z',
});
const zone = (id: string) => ({
  id,
  latitude: 36.8,
  longitude: 10.18,
  radiusMeters: 200,
  riskScore: 70,
  incidentCount: 3,
  level: 'ELEVE',
  lastUpdated: '2026-12-26T10:00:00',
});

describe('Page notifications', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  function ouvrir() {
    const page = TestBed.createComponent(Notifications);
    http
      .expectOne('/api/notifications')
      .flush([notification('a', 'UNREAD'), notification('b', 'READ')]);
    http
      .expectOne('/api/subscriptions')
      .flush([{ id: 's1', zone: 'zone-1', createdAt: '2026-12-26T10:00:00Z' }]);
    http.expectOne('/api/risk-zones').flush([zone('zone-1'), zone('zone-2')]);
    page.detectChanges();
    return page;
  }
  const lignes = (el: HTMLElement) => el.querySelectorAll('.notifications li');

  it('filtre, marque comme lue et archive', () => {
    const page = ouvrir();
    const el: HTMLElement = page.nativeElement;
    expect(lignes(el).length).toBe(2);
    el.querySelectorAll<HTMLButtonElement>('.filtre')[1].click();
    page.detectChanges();
    expect(lignes(el).length).toBe(1);

    lignes(el)[0].querySelector<HTMLButtonElement>('.btn-sm')!.click();
    http
      .expectOne({ method: 'PUT', url: '/api/notifications/a/read' })
      .flush(notification('a', 'READ'));
    page.detectChanges();
    expect(lignes(el)[0].textContent).toContain('Aucune notification');

    el.querySelectorAll<HTMLButtonElement>('.filtre')[2].click();
    page.detectChanges();
    lignes(el)[0].querySelector<HTMLButtonElement>('.btn-sm')!.click();
    http
      .expectOne({ method: 'PATCH', url: '/api/notifications/a/archive' })
      .flush(notification('a', 'ARCHIVED'));
    page.detectChanges();
    expect(lignes(el).length).toBe(1);
  });

  it('propose seulement les zones de MS5 pas encore suivies', () => {
    const page = ouvrir();
    const el: HTMLElement = page.nativeElement;
    expect([...el.querySelectorAll('option')].map((o) => o.value)).toEqual(['', 'zone-2']);
    page.componentInstance['zoneChoisie'] = 'zone-2';
    page.componentInstance['suivre']();
    const req = http.expectOne({ method: 'POST', url: '/api/subscriptions' });
    expect(req.request.body).toEqual({ zone: 'zone-2' });
    req.flush({ id: 's2', zone: 'zone-2', createdAt: '2026-12-26T10:00:00Z' });
    page.detectChanges();
    expect(el.querySelectorAll('.zones li').length).toBe(2);
  });
});
