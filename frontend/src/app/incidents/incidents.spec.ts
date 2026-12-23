import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { keycloak } from '../keycloak';
import { IncidentOverview } from '../pages/dashboard/incident-overview';
import { Moderation } from '../pages/moderation/moderation';
import { Signaler } from '../pages/signaler/signaler';
import { Incident } from './incident.model';

const incident = (id: number, status: Incident['status']): Incident => ({
  id,
  status,
  type: 'ACCIDENT',
  description: `incident ${id}`,
  latitude: 36.8,
  longitude: 10.18,
  gravite: 3,
  date: '2026-12-23T10:00:00',
  userId: 'u1',
});

describe('Pages incidents', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    keycloak.tokenParsed = undefined;
    http.verify();
  });

  it('refuse la modération sans le rôle ADMIN', () => {
    const page = TestBed.createComponent(Moderation);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('Accès réservé');
    http.expectNone('/api/incidents');
  });

  it('valide un incident puis recharge la liste', () => {
    keycloak.tokenParsed = { realm_access: { roles: ['ADMIN'] } };
    const page = TestBed.createComponent(Moderation);
    page.detectChanges();
    http.expectOne('/api/incidents').flush([incident(1, 'EN_ATTENTE'), incident(2, 'REJETE')]);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('À modérer (1)');

    page.nativeElement.querySelector('.actions .btn-primary').click();
    http
      .expectOne({ method: 'PUT', url: '/api/incidents/1/validate' })
      .flush(incident(1, 'VALIDE'));
    http.expectOne('/api/incidents').flush([incident(1, 'VALIDE'), incident(2, 'REJETE')]);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('À modérer (0)');
  });

  it.each([
    { roles: ['USER'], moderation: false },
    { roles: ['USER', 'ADMIN'], moderation: true },
  ])('affiche la vue d’ensemble pour $roles', ({ roles, moderation }) => {
    keycloak.tokenParsed = { realm_access: { roles } };
    const page = TestBed.createComponent(IncidentOverview);
    page.detectChanges();
    http
      .expectOne('/api/incidents')
      .flush([
        incident(1, 'EN_ATTENTE'),
        incident(2, 'VALIDE'),
        incident(3, 'VALIDE'),
        incident(4, 'REJETE'),
      ]);
    page.detectChanges();

    const el: HTMLElement = page.nativeElement;
    // L'incident rejeté (n° 4) n'est pas compté
    expect(el.querySelector('.nombre')?.textContent).toBe('3');
    expect(el.querySelectorAll('.recents li').length).toBe(3);
    expect(el.querySelector('.types')?.textContent).toContain('100 %');
    expect(el.textContent?.includes('Modérer')).toBe(moderation);
  });

  it('signale sans envoyer d’identifiant : MS2 le lit dans le token', () => {
    const page = TestBed.createComponent(Signaler);
    page.componentInstance['description'] = '  Lampadaire éteint ';
    page.componentInstance['envoyer']();
    const req = http.expectOne({ method: 'POST', url: '/api/incidents' });
    expect(req.request.body).toMatchObject({ description: 'Lampadaire éteint' });
    expect(req.request.body).not.toHaveProperty('userId');
    req.flush(incident(3, 'EN_ATTENTE'));
    http.expectOne('/api/incidents').flush([]);
  });
});
