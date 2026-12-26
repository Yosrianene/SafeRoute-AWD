import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { keycloak } from '../keycloak';
import { AdminSos } from '../pages/admin-sos/admin-sos';
import { AvisFormulaire } from '../pages/avis-form/avis-form';
import { Zones } from '../pages/zones/zones';
import { NiveauRisque, Zone } from './zone.model';

const zone = (id: string, level: NiveauRisque, riskScore: number): Zone => ({
  id,
  level,
  riskScore,
  latitude: 36.8,
  longitude: 10.18,
  radiusMeters: 200,
  incidentCount: 2,
  lastUpdated: '2026-12-26T10:00:00',
});

describe('Page zones à risque', () => {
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

  function ouvrir() {
    const page = TestBed.createComponent(Zones);
    page.detectChanges();
    http.expectOne('/api/risk-zones').flush([zone('a', 'ELEVE', 80), zone('b', 'FAIBLE', 10)]);
    http.expectOne('/api/subscriptions').flush([{ id: 's1', zone: 'b' }]);
    http.expectOne('/api/notifications').flush([
      { id: 'n0', type: 'SYSTEM', title: 'Autre', message: '', priority: 'LOW', status: 'UNREAD' },
      {
        id: 'n1',
        type: 'RISK_ZONE',
        title: 'Zone suivie : risque élevé',
        message: '',
        priority: 'HIGH',
        status: 'UNREAD',
      },
    ]);
    page.detectChanges();
    return page;
  }

  it('filtre les zones par niveau et préremplit un avis', () => {
    const page = ouvrir();
    const el: HTMLElement = page.nativeElement;
    expect(el.querySelectorAll('tbody tr').length).toBe(2);

    el.querySelectorAll<HTMLButtonElement>('.filtres .filtre')[1].click();
    page.detectChanges();
    expect(el.querySelectorAll('tbody tr').length).toBe(1);
    expect(el.querySelector('tbody a')?.getAttribute('href')).toBe(
      '/app/donner-un-avis?type=ZONE&cible=a',
    );
  });

  it('suit une zone et marque une alerte comme lue', () => {
    const page = ouvrir();
    const el: HTMLElement = page.nativeElement;
    expect(el.textContent).toContain('Alertes de mes zones (1)');
    el.querySelector<HTMLButtonElement>('.alertes button')!.click();
    http
      .expectOne({ method: 'PUT', url: '/api/notifications/n1/read' })
      .flush({ id: 'n1', type: 'RISK_ZONE', status: 'READ' });

    el.querySelector<HTMLButtonElement>('tbody button[aria-pressed="false"]')!.click();
    const req = http.expectOne({ method: 'POST', url: '/api/subscriptions' });
    expect(req.request.body).toEqual({ zone: 'a' });
    req.flush({ id: 's2', zone: 'a' });
    page.detectChanges();
    expect(el.textContent).not.toContain('Alertes de mes zones');
    expect(el.querySelectorAll('tbody button[aria-pressed="true"]').length).toBe(2);
  });

  it('cache le recalcul aux citoyens', () => {
    expect(ouvrir().nativeElement.textContent).not.toContain('Recalculer');
  });

  it('recalcule puis recharge les zones pour un administrateur', () => {
    keycloak.tokenParsed = { realm_access: { roles: ['ADMIN'] } };
    const page = ouvrir();
    page.nativeElement.querySelector('.page-actions .btn-primary').click();
    http.expectOne({ method: 'POST', url: '/api/risk-zones/recompute' }).flush({
      zones: 1,
      incidentsUsed: 4,
      ms2Synced: true,
      ms2IncidentsImported: 4,
      computedAt: '2026-12-26T10:00:00',
    });
    http.expectOne('/api/risk-zones').flush([zone('a', 'ELEVE', 80)]);
    page.detectChanges();
    expect(page.nativeElement.textContent).toContain('1 zone(s) à partir de 4 incident(s)');
  });

  it('propose les zones de MS5 pour donner un avis', () => {
    const page = TestBed.createComponent(AvisFormulaire);
    http.expectOne('/api/risk-zones').flush([zone('a', 'ELEVE', 80)]);
    page.componentInstance['choisirType']('ZONE');
    page.detectChanges();
    const options = page.nativeElement.querySelectorAll('select#cible option');
    expect(options[1].value).toBe('a');
    expect(options[1].textContent).toContain('Risque élevé (80/100)');
  });

  it('montre à l’administrateur la zone à risque d’une alerte SOS', () => {
    keycloak.tokenParsed = { realm_access: { roles: ['ADMIN'] } };
    const page = TestBed.createComponent(AdminSos);
    http.expectOne('/api/risk-zones').flush([zone('a', 'ELEVE', 80)]);
    const alerte = { userId: 1, message: '', statut: 'ACTIVE', date: '2026-12-26T10:00:00' };
    http.expectOne('/api/sos/admin/all').flush([
      { ...alerte, id: 1, latitude: 36.8001, longitude: 10.18 },
      { ...alerte, id: 2, latitude: 36.9, longitude: 10.18 },
    ]);
    page.detectChanges();
    const lignes = page.nativeElement.querySelectorAll('tbody tr');
    expect(lignes[0].textContent).toContain('80/100');
    expect(lignes[1].textContent).not.toContain('/100');
  });
});
