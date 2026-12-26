import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, DestroyRef, computed, effect, inject, signal, untracked } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, ParamMap, Router, RouterLink } from '@angular/router';
import {
  Observable,
  Subscription,
  catchError,
  concat,
  defer,
  filter,
  map,
  of,
  switchMap,
  take,
  tap,
  timer,
} from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { SessionStore } from '../../core/session.store';
import { typeLabel } from '../../incidents/incident.model';
import { IncidentStore } from '../../incidents/incident.store';
import { username } from '../../keycloak';
import { Guidage } from '../../routes/guidage';
import { LieuField } from '../../routes/lieu-field';
import { RouteApi } from '../../routes/route-api';
import { RouteMap } from '../../routes/route-map';
import {
  Itinerary,
  Lieu,
  MODES,
  ModeTrajet,
  Point,
  RISQUES,
  Trajet,
  distanceTexte,
  dureeTexte,
} from '../../routes/route.model';
import { aContourner, evaluerSecurite, meilleurTrajet } from '../../routes/securite';
import { TraceApi, coordonnees } from '../../routes/trace-api';
import { TrajetStore } from '../../routes/trajet.store';
import { Voix } from '../../routes/voix';
import { Icon } from '../../shared/icon';
import { NIVEAUX_RISQUE } from '../../zones/zone.model';
import { ZoneStore } from '../../zones/zone.store';
import { IncidentOverview } from './incident-overview';

type Champ = 'depart' | 'arrivee';
type Resultats = Partial<Record<ModeTrajet, Trajet[]>>; // liste vide = aucun trajet trouvé

// Le service public de tracé accepte environ une demande par seconde
const PAUSE_MS = 1100;

/** Tableau de bord : compteurs, carte, planificateur de trajet, guidage et incidents récents. */
@Component({
  selector: 'app-dashboard',
  imports: [DecimalPipe, FormsModule, RouterLink, Icon, IncidentOverview, LieuField, RouteMap],
  providers: [Guidage],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard {
  private readonly api = inject(RouteApi);
  private readonly traceApi = inject(TraceApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly session = inject(SessionStore);
  protected readonly store = inject(TrajetStore);
  protected readonly incidentStore = inject(IncidentStore);
  protected readonly zoneStore = inject(ZoneStore);
  protected readonly guidage = inject(Guidage);
  protected readonly voix = inject(Voix);

  protected readonly user = username();
  protected readonly modes = MODES;
  protected readonly risques = RISQUES;
  protected readonly niveauxZone = NIVEAUX_RISQUE;
  protected readonly typeLabel = typeLabel;
  protected readonly distanceTexte = distanceTexte;
  protected readonly dureeTexte = dureeTexte;

  protected readonly departNom = signal('');
  protected readonly arriveeNom = signal('');
  protected readonly depart = signal<Point | null>(null);
  protected readonly arrivee = signal<Point | null>(null);
  protected readonly pret = computed(() => !!this.depart() && !!this.arrivee());

  protected readonly mode = signal<ModeTrajet>('VOITURE');
  protected readonly iconeMode = computed(
    () => MODES.find((m) => m.value === this.mode())?.icone ?? '',
  );
  protected readonly options = [
    {
      icone: '🛡️',
      titre: 'Trajet sécurisé',
      texte: 'Évite incidents et zones',
      actif: signal(true),
    },
    {
      icone: '🚫',
      titre: 'Sans autoroute',
      texte: 'Routes nationales',
      actif: signal(false),
    },
    {
      icone: '💡',
      titre: 'Mode nuit',
      texte: 'Évite rues mal éclairées',
      actif: signal(false),
    },
    {
      icone: '💰',
      titre: 'Sans péage',
      texte: '0 frais de péage',
      actif: signal(false),
    },
  ];
  private readonly securise = this.options[0].actif;
  protected readonly sansAutoroute = this.options[1].actif;
  protected readonly nuit = this.options[2].actif;
  protected readonly sansPeage = this.options[3].actif;
  protected readonly nombreActifs = computed(() => this.options.filter((o) => o.actif()).length);

  // Incidents que les options demandent d'éviter
  private readonly evites = computed(() =>
    this.incidentStore
      .incidents()
      .filter(
        (i) =>
          i.status === 'VALIDE' &&
          (this.securise() ||
            (this.nuit() && ['ECLAIRAGE_DEFAILLANT', 'AGRESSION'].includes(i.type))),
      ),
  );

  // Zones à risque (MS5) que l'option "Trajet sécurisé" demande d'éviter
  private readonly zonesEvitees = computed(() => (this.securise() ? this.zoneStore.zones() : []));

  private readonly resultats = signal<Resultats>({});
  protected readonly trajets = computed(() => this.resultats()[this.mode()] ?? []);
  protected readonly recommande = computed(() =>
    meilleurTrajet(this.trajets(), this.evites(), this.zonesEvitees()),
  );
  // null = l'utilisateur n'a pas choisi : on prend le trajet recommandé
  private readonly choixManuel = signal<number | null>(null);
  protected readonly choisi = computed(() => this.choixManuel() ?? this.recommande());
  protected readonly trajet = computed<Trajet | undefined>(() => this.trajets()[this.choisi()]);
  protected readonly securites = computed(() =>
    this.trajets().map((t) =>
      evaluerSecurite(t, this.incidentStore.incidents(), this.zoneStore.zones()),
    ),
  );
  // Sans réponse de MS2 ou de MS5, on n'affiche pas d'indice
  protected readonly securiteConnue = computed(
    () => this.zoneStore.charge() && !this.zoneStore.error() && !this.incidentStore.error(),
  );
  protected readonly dangers = computed(() => this.securites()[this.choisi()]?.incidents ?? []);
  // Sans trajet, la carte montre tous les incidents validés
  protected readonly surCarte = computed(() =>
    this.trajet()
      ? this.dangers()
      : this.incidentStore.incidents().filter((i) => i.status === 'VALIDE'),
  );

  protected readonly recherche = signal(false);
  protected readonly busy = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal('');
  private requete?: Subscription;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.requete?.unsubscribe());
    this.zoneStore.load();
    this.lirePreferences();

    // Liens "Voir & Lancer", "Démarrer ce trajet", "Refaire" et recherche de la barre du haut
    const charges = toObservable(this.store.itineraires).pipe(filter((liste) => liste !== null));
    this.route.queryParamMap
      .pipe(
        filter((p) => p.has('trajet') || p.has('lieu')),
        switchMap((p) =>
          p.has('trajet')
            ? charges.pipe(
                take(1),
                map(() => p),
              )
            : of(p),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((p) => this.ouvrir(p));
  }

  /** Mode préféré et "éviter la nuit" du profil, appliqués une seule fois. */
  private lirePreferences(): void {
    const lecture = effect(() => {
      const home = this.session.home();
      if (!home) return;
      lecture.destroy();
      untracked(() => {
        if (home.avoidNight) this.nuit.set(true);
        const prefere = MODES.find((m) => m.value === home.preferredMode);
        if (prefere) this.mode.set(prefere.value);
        if (this.recherche() || this.trajet()) this.chercher();
      });
    });
  }

  private ouvrir(p: ParamMap): void {
    const enregistre = this.store.itineraire(Number(p.get('trajet')));
    if (enregistre) {
      this.placer('depart', enregistre.startLocation, {
        lat: enregistre.startLat,
        lng: enregistre.startLng,
      });
      this.placer('arrivee', enregistre.endLocation, {
        lat: enregistre.endLat,
        lng: enregistre.endLng,
      });
      this.chercher();
    } else if (p.has('lieu')) {
      const lieu = { nom: p.get('lieu')!, lat: Number(p.get('lat')), lng: Number(p.get('lng')) };
      this.choisirLieu('arrivee', lieu);
      if (!this.depart()) this.maPosition();
    }
    // Adresse nettoyée : le même lien peut être rouvert
    this.router.navigate([], { relativeTo: this.route, replaceUrl: true });
  }

  // ----- Départ et arrivée -----

  protected placer(champ: Champ, nom: string, point: Point | null): void {
    this.requete?.unsubscribe();
    this.recherche.set(false);
    this.guidage.arreter();
    (champ === 'depart' ? this.departNom : this.arriveeNom).set(nom);
    this[champ].set(point);
    this.resultats.set({});
    this.choixManuel.set(null);
  }

  protected choisirLieu(champ: Champ, lieu: Lieu): void {
    this.placer(champ, lieu.nom, { lat: lieu.lat, lng: lieu.lng });
    this.chercher();
  }

  /** Clic sur la carte : place le départ, puis l'arrivée. */
  protected choisirSurCarte(p: Point): void {
    if (this.guidage.etat() === 'en cours') return;
    this.placerPoint(this.depart() ? 'arrivee' : 'depart', p);
  }

  protected maPosition(): void {
    this.error.set('');
    if (!navigator.geolocation) {
      this.error.set('Ce navigateur ne donne pas la position GPS.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) =>
        this.placerPoint(
          'depart',
          { lat: coords.latitude, lng: coords.longitude },
          'Votre position, ',
        ),
      () => this.error.set('Position introuvable : autorisez-la ou choisissez un départ.'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  private placerPoint(champ: Champ, p: Point, prefixe = ''): void {
    this.placer(champ, prefixe + coordonnees(p), p);
    this.chercher();
    this.traceApi.nomDuPoint(p).subscribe((nom) => {
      // Le point a pu changer pendant la recherche de son nom
      if (this[champ]() !== p) return;
      (champ === 'depart' ? this.departNom : this.arriveeNom).set(prefixe + nom);
    });
  }

  protected inverser(): void {
    const [nom, point] = [this.departNom(), this.depart()];
    this.placer('depart', this.arriveeNom(), this.arrivee());
    this.placer('arrivee', nom, point);
    this.chercher();
  }

  // ----- Recherche -----

  protected basculer(option: (typeof this.options)[number]): void {
    option.actif.update((a) => !a);
    this.chercher();
  }

  protected changerMode(mode: ModeTrajet): void {
    this.mode.set(mode);
    this.choixManuel.set(null);
    if (this.pret() && !this.resultats()[mode]) this.calculer();
  }

  protected chercher(): void {
    this.resultats.set({});
    this.choixManuel.set(null);
    this.calculer();
  }

  /** Calcule le mode choisi, puis les autres un par un pour afficher leur durée. */
  private calculer(): void {
    this.requete?.unsubscribe();
    const depart = this.depart();
    const arrivee = this.arrivee();
    if (!depart || !arrivee) return;
    this.guidage.arreter();
    this.success.set('');
    this.error.set('');
    this.recherche.set(true);

    const modes = [this.mode(), ...MODES.map((m) => m.value).filter((m) => m !== this.mode())];
    this.requete = concat(
      ...modes
        .filter((mode) => !this.resultats()[mode])
        .map((mode, rang) =>
          defer(() => (rang ? timer(PAUSE_MS) : of(0))).pipe(
            switchMap(() => this.trajetsPour(depart, arrivee, mode)),
            catchError(() => of<Trajet[]>([])),
            tap((trajets) => {
              this.resultats.update((r) => ({ ...r, [mode]: trajets }));
              if (mode !== this.mode()) return;
              this.recherche.set(false);
              if (!trajets.length) {
                this.error.set(
                  'Aucun trajet trouvé : vérifiez votre connexion Internet, les lieux et les options.',
                );
              }
            }),
          ),
        ),
    ).subscribe();
  }

  /** Si des incidents sont sur la route, on demande en plus un trajet qui les contourne. */
  private trajetsPour(depart: Point, arrivee: Point, mode: ModeTrajet): Observable<Trajet[]> {
    const options = { sansAutoroute: this.sansAutoroute(), sansPeage: this.sansPeage() };
    return this.traceApi.trajets(depart, arrivee, mode, { ...options, eviter: [] }).pipe(
      switchMap((directs) => {
        const eviter = aContourner(directs, this.evites(), [depart, arrivee]);
        if (!eviter.length) return of(directs);
        return timer(PAUSE_MS).pipe(
          switchMap(() => this.traceApi.trajets(depart, arrivee, mode, { ...options, eviter })),
          // Le détour peut être une des alternatives déjà proposées
          map(([detour]) => [
            detour,
            ...directs.filter(
              (t) => t.distanceKm !== detour.distanceKm || t.dureeMin !== detour.dureeMin,
            ),
          ]),
          catchError(() => of(directs)),
        );
      }),
    );
  }

  /** Durée affichée sous l'icône d'un moyen de transport. */
  protected dureeMode(mode: ModeTrajet): string {
    const trajets = this.resultats()[mode];
    if (!trajets) return this.pret() ? '…' : '—';
    if (!trajets.length) return '—';
    const i =
      mode === this.mode()
        ? this.choisi()
        : meilleurTrajet(trajets, this.evites(), this.zonesEvitees());
    return dureeTexte(trajets[i].dureeMin);
  }

  protected choisir(i: number): void {
    if (this.guidage.etat() !== 'en cours') this.choixManuel.set(i);
  }

  // ----- Guidage -----

  protected guider(simulation: boolean): void {
    const trajet = this.trajet();
    if (trajet) this.guidage.demarrer(trajet, simulation);
  }

  protected recalculer(): void {
    const p = this.guidage.position();
    if (p) this.placerPoint('depart', p, 'Votre position, ');
  }

  // ----- Enregistrement -----

  protected enregistrer(): void {
    this.run(this.sauver(), 'Itinéraire enregistré.');
  }

  protected ajouterFavori(): void {
    this.run(
      this.sauver().pipe(switchMap((i) => this.api.addFavorite(i.id))),
      'Trajet ajouté à vos favoris.',
    );
  }

  protected terminer(): void {
    this.run(
      this.sauver().pipe(switchMap((i) => this.api.recordTrip(i.id))),
      'Trajet ajouté à votre historique.',
    );
    this.guidage.arreter();
  }

  private sauver(): Observable<Itinerary> {
    const depart = this.depart()!;
    const arrivee = this.arrivee()!;
    const trajet = this.trajet()!;
    return this.api.save({
      name: `${this.departNom()} → ${this.arriveeNom()}`.slice(0, 255),
      startLocation: this.departNom(),
      endLocation: this.arriveeNom(),
      startLat: depart.lat,
      startLng: depart.lng,
      endLat: arrivee.lat,
      endLng: arrivee.lng,
      distance: trajet.distanceKm,
      duration: trajet.dureeMin,
    });
  }

  private run(action: Observable<unknown>, message: string): void {
    this.busy.set(true);
    this.success.set('');
    this.error.set('');
    action.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
        this.store.load();
      },
      error: (err) => {
        this.busy.set(false);
        const dejaFavori = err instanceof HttpErrorResponse && err.status === 409;
        this.error.set(dejaFavori ? 'Ce trajet est déjà dans vos favoris.' : httpErrorMessage(err));
        this.store.load();
      },
    });
  }
}
