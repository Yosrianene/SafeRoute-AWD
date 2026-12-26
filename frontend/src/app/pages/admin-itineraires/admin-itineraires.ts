import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Subscription, catchError, forkJoin, of } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { UserResponse } from '../../core/models';
import { UserApi } from '../../core/user-api';
import { IncidentStore } from '../../incidents/incident.store';
import { isAdmin } from '../../keycloak';
import { normaliser } from '../../routes/lieux';
import { RouteApi } from '../../routes/route-api';
import { RouteMap } from '../../routes/route-map';
import { Itinerary, RISQUES, Trajet } from '../../routes/route.model';
import { evaluerSecurite } from '../../routes/securite';
import { TraceApi } from '../../routes/trace-api';
import { Icon, IconName } from '../../shared/icon';
import { PageTitre } from '../../shared/page-titre';
import { ZoneStore } from '../../zones/zone.store';

type Ligne = Itinerary & { citoyen: string };

// Itinéraires de tous les utilisateurs (MS3), avec leur nom (MS1) les incidents proches (MS2) et les zones à risque (MS5).
@Component({
  selector: 'app-admin-itineraires',
  imports: [DatePipe, DecimalPipe, Icon, PageTitre, RouteMap],
  templateUrl: './admin-itineraires.html',
  styles: `
    .carte {
      isolation: isolate;
      height: 420px;
    }
  `,
})
export class AdminItineraires {
  private readonly api = inject(RouteApi);
  private readonly userApi = inject(UserApi);
  private readonly traceApi = inject(TraceApi);
  private readonly incidentStore = inject(IncidentStore);
  protected readonly zoneStore = inject(ZoneStore);
  private requete?: Subscription;

  protected readonly admin = isAdmin();
  protected readonly risques = RISQUES;

  // null = liste pas encore chargée
  protected readonly itineraires = signal<Ligne[] | null>(null);
  protected readonly filtre = signal('');
  protected readonly visibles = computed(() => {
    const cherche = normaliser(this.filtre());
    return this.itineraires()?.filter((i) =>
      normaliser(`${i.name} ${i.citoyen}`).includes(cherche),
    );
  });

  protected readonly compteurs = computed<{ label: string; icon: IconName; valeur: string }[]>(
    () => {
      const liste = this.itineraires() ?? [];
      const km = liste.reduce((total, i) => total + (i.distance ?? 0), 0);
      return [
        { label: 'Itinéraires', icon: 'map', valeur: `${liste.length}` },
        { label: 'Citoyens', icon: 'users', valeur: `${new Set(liste.map((i) => i.userId)).size}` },
        {
          label: 'Distance moyenne',
          icon: 'compass',
          valeur: liste.length ? `${(km / liste.length).toFixed(1).replace('.', ',')} km` : '—',
        },
        { label: 'Destination fréquente', icon: 'pin', valeur: plusFrequent(liste) },
      ];
    },
  );

  protected readonly vu = signal<Ligne | null>(null);
  protected readonly trajet = signal<Trajet | null>(null);
  protected readonly trajets = computed(() => {
    const trajet = this.trajet();
    return trajet ? [trajet] : [];
  });
  protected readonly depart = computed(() => point(this.vu(), 'start'));
  protected readonly arrivee = computed(() => point(this.vu(), 'end'));
  protected readonly securite = computed(() => {
    const trajet = this.trajet();
    const connue =
      this.zoneStore.charge() && !this.zoneStore.error() && !this.incidentStore.error();
    return trajet && connue
      ? evaluerSecurite(trajet, this.incidentStore.incidents(), this.zoneStore.zones())
      : null;
  });

  protected readonly busy = signal(false);
  protected readonly error = signal('');

  constructor() {
    if (this.admin) {
      this.incidentStore.load();
      this.zoneStore.load();
      this.load();
    }
  }

  protected load(): void {
    this.error.set('');
    // Sans réponse de MS1, la liste s'affiche quand même, sans les noms
    const users = this.userApi.list('').pipe(catchError(() => of<UserResponse[]>([])));
    forkJoin([this.api.allItineraries(), users]).subscribe({
      next: ([itineraires, utilisateurs]) => {
        const noms = new Map(utilisateurs.map((u) => [u.keycloakId, nomComplet(u)]));
        this.itineraires.set(
          itineraires
            .map((i) => ({ ...i, citoyen: noms.get(i.userId) ?? 'Compte inconnu' }))
            .sort((a, b) => b.id - a.id),
        );
      },
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  protected voir(i: Ligne): void {
    this.requete?.unsubscribe();
    this.error.set('');
    this.trajet.set(null);
    this.vu.set(i);
    this.requete = this.traceApi
      .trajets({ lat: i.startLat, lng: i.startLng }, { lat: i.endLat, lng: i.endLng }, 'VOITURE')
      .subscribe({
        next: (trajets) => this.trajet.set(trajets[0] ?? null),
        error: () => this.error.set('Le tracé de la route est indisponible pour le moment.'),
      });
    globalThis.scrollTo?.({ top: 0 });
  }

  protected fermer(): void {
    this.requete?.unsubscribe();
    this.vu.set(null);
    this.trajet.set(null);
  }

  protected supprimer(i: Ligne): void {
    if (!confirm(`Supprimer « ${i.name} » de ${i.citoyen}, avec son favori et son historique ?`)) {
      return;
    }
    this.busy.set(true);
    this.error.set('');
    this.api.deleteItinerary(i.id).subscribe({
      next: () => {
        this.busy.set(false);
        if (this.vu()?.id === i.id) this.fermer();
        this.itineraires.update((liste) => liste?.filter((x) => x.id !== i.id) ?? null);
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(httpErrorMessage(err));
      },
    });
  }
}

function nomComplet(u: UserResponse): string {
  return [u.firstName, u.lastName].filter(Boolean).join(' ') || u.email || 'Citoyen sans nom';
}

function point(i: Itinerary | null, bout: 'start' | 'end') {
  if (!i) return null;
  return bout === 'start' ? { lat: i.startLat, lng: i.startLng } : { lat: i.endLat, lng: i.endLng };
}

function plusFrequent(liste: Itinerary[]): string {
  const nombres = new Map<string, number>();
  for (const i of liste) nombres.set(i.endLocation, (nombres.get(i.endLocation) ?? 0) + 1);
  return [...nombres].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';
}
