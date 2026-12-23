import { DecimalPipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Observable, Subscription, switchMap } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { UserApi } from '../../core/user-api';
import { IncidentStore } from '../../incidents/incident.store';
import { typeLabel } from '../../incidents/incident.model';
import { Guidage } from '../../routes/guidage';
import { LieuField } from '../../routes/lieu-field';
import { normaliser } from '../../routes/lieux';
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
} from '../../routes/route.model';
import { evaluerSecurite, meilleurTrajet } from '../../routes/securite';
import { TraceApi, coordonnees } from '../../routes/trace-api';
import { Voix } from '../../routes/voix';
import { Icon } from '../../shared/icon';

type Champ = 'depart' | 'arrivee';

@Component({
  selector: 'app-itineraires',
  imports: [DecimalPipe, FormsModule, Icon, LieuField, RouteMap],
  providers: [Guidage],
  templateUrl: './itineraires.html',
  styleUrl: './itineraires.css',
})
export class Itineraires {
  private readonly api = inject(RouteApi);
  private readonly traceApi = inject(TraceApi);
  protected readonly incidentStore = inject(IncidentStore);
  protected readonly guidage = inject(Guidage);
  protected readonly voix = inject(Voix);

  protected readonly modes = MODES;
  protected readonly risques = RISQUES;
  protected readonly typeLabel = typeLabel;

  protected readonly departNom = signal('');
  protected readonly arriveeNom = signal('');
  protected readonly depart = signal<Point | null>(null);
  protected readonly arrivee = signal<Point | null>(null);
  protected readonly pret = computed(() => !!this.depart() && !!this.arrivee());
  protected readonly mode = signal<ModeTrajet>('VOITURE');

  protected readonly trajets = signal<Trajet[]>([]);
  protected readonly recommande = computed(() =>
    meilleurTrajet(this.trajets(), this.incidentStore.incidents()),
  );
  // null = l'utilisateur n'a pas choisi : on prend le trajet recommandé
  private readonly choixManuel = signal<number | null>(null);
  protected readonly choisi = computed(() => this.choixManuel() ?? this.recommande());
  protected readonly trajet = computed<Trajet | undefined>(() => this.trajets()[this.choisi()]);
  protected readonly securites = computed(() =>
    this.trajets().map((t) => evaluerSecurite(t, this.incidentStore.incidents())),
  );
  protected readonly dangers = computed(() => this.securites()[this.choisi()]?.incidents ?? []);

  // null = liste pas encore chargée
  protected readonly itineraires = signal<Itinerary[] | null>(null);
  protected readonly filtre = signal('');
  protected readonly visibles = computed(() => {
    const cherche = normaliser(this.filtre());
    return this.itineraires()?.filter((i) => normaliser(i.name).includes(cherche)) ?? null;
  });

  protected readonly recherche = signal(false);
  protected readonly busy = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal('');
  private requete?: Subscription;

  constructor() {
    this.incidentStore.load();
    // Lien "Démarrer ce trajet" des favoris et "Refaire" de l'historique
    const id = Number(inject(ActivatedRoute).snapshot.queryParamMap.get('trajet'));
    this.load((liste) => {
      const demande = liste.find((i) => i.id === id);
      if (demande) this.voir(demande);
    });
    // Mode préféré du profil ; sans réponse, on garde la voiture
    inject(UserApi)
      .home()
      .subscribe({
        next: ({ preferredMode }) => {
          const prefere = MODES.find((m) => m.value === preferredMode);
          if (prefere && prefere.value !== this.mode()) this.changerMode(prefere.value);
        },
        error: () => undefined,
      });
  }

  protected load(suite?: (liste: Itinerary[]) => void): void {
    this.api.itineraries().subscribe({
      next: (liste) => {
        this.itineraires.set([...liste].sort((a, b) => b.id - a.id));
        suite?.(liste);
      },
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  // ----- Départ et arrivée -----

  protected placer(champ: Champ, nom: string, point: Point | null): void {
    this.requete?.unsubscribe();
    this.recherche.set(false);
    this.guidage.arreter();
    (champ === 'depart' ? this.departNom : this.arriveeNom).set(nom);
    this[champ].set(point);
    this.trajets.set([]);
    this.choixManuel.set(null);
  }

  protected choisirLieu(champ: Champ, lieu: Lieu): void {
    this.placer(champ, lieu.nom, { lat: lieu.lat, lng: lieu.lng });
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
      ({ coords }) => this.placerPoint('depart', { lat: coords.latitude, lng: coords.longitude }),
      () => this.error.set('Position introuvable. Autorisez-la dans le navigateur.'),
      { enableHighAccuracy: true, timeout: 10_000 },
    );
  }

  private placerPoint(champ: Champ, p: Point): void {
    this.placer(champ, coordonnees(p), p);
    this.traceApi.nomDuPoint(p).subscribe((nom) => {
      // Le point a pu changer pendant la recherche de son nom
      if (this[champ]() === p) (champ === 'depart' ? this.departNom : this.arriveeNom).set(nom);
    });
  }

  protected inverser(): void {
    const [nom, point] = [this.departNom(), this.depart()];
    this.placer('depart', this.arriveeNom(), this.arrivee());
    this.placer('arrivee', nom, point);
  }

  protected effacer(): void {
    this.placer('depart', '', null);
    this.placer('arrivee', '', null);
  }

  // ----- Recherche -----

  protected changerMode(mode: ModeTrajet): void {
    this.mode.set(mode);
    if (this.trajets().length || this.recherche()) this.chercher();
  }

  protected chercher(): void {
    const depart = this.depart();
    const arrivee = this.arrivee();
    if (!depart || !arrivee) return;
    this.requete?.unsubscribe();
    this.guidage.arreter();
    this.success.set('');
    this.error.set('');
    this.trajets.set([]);
    this.choixManuel.set(null);
    this.recherche.set(true);
    this.requete = this.traceApi.trajets(depart, arrivee, this.mode()).subscribe({
      next: (trajets) => {
        this.recherche.set(false);
        this.trajets.set(trajets);
      },
      error: () => {
        this.recherche.set(false);
        this.error.set(
          'Aucun trajet trouvé : vérifiez votre connexion Internet et les deux lieux choisis.',
        );
      },
    });
  }

  protected choisir(i: number): void {
    if (this.guidage.etat() !== 'en cours') this.choixManuel.set(i);
  }

  protected voir(i: Itinerary): void {
    this.placer('depart', i.startLocation, { lat: i.startLat, lng: i.startLng });
    this.placer('arrivee', i.endLocation, { lat: i.endLat, lng: i.endLng });
    this.chercher();
    globalThis.scrollTo?.({ top: 0 });
  }

  // ----- Guidage -----

  protected guider(simulation: boolean): void {
    const trajet = this.trajet();
    if (trajet) this.guidage.demarrer(trajet, simulation);
  }

  protected recalculer(): void {
    const p = this.guidage.position();
    if (!p) return;
    this.placerPoint('depart', p);
    this.chercher();
  }

  // ----- Itinéraires enregistrés -----

  protected enregistrer(): void {
    this.run(this.sauver(), 'Itinéraire enregistré.', () => this.load());
  }

  protected terminer(): void {
    this.run(
      this.sauver().pipe(switchMap((i) => this.api.recordTrip(i.id))),
      'Trajet ajouté à votre historique.',
      () => {
        this.guidage.arreter();
        this.load();
      },
    );
  }

  protected ajouterFavori(i: Itinerary): void {
    this.run(this.api.addFavorite(i.id), 'Ajouté à vos favoris.');
  }

  protected trajetEffectue(i: Itinerary): void {
    this.run(this.api.recordTrip(i.id), 'Trajet ajouté à votre historique.');
  }

  protected supprimer(i: Itinerary): void {
    if (confirm(`Supprimer « ${i.name} », avec son favori et son historique ?`)) {
      this.run(this.api.deleteItinerary(i.id), 'Itinéraire supprimé.', () => this.load());
    }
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

  private run<T>(action: Observable<T>, message: string, suite?: () => void): void {
    this.busy.set(true);
    this.success.set('');
    this.error.set('');
    action.subscribe({
      next: () => {
        this.busy.set(false);
        this.success.set(message);
        suite?.();
      },
      error: (err) => {
        this.busy.set(false);
        const dejaFavori = err instanceof HttpErrorResponse && err.status === 409;
        this.error.set(dejaFavori ? 'Ce trajet est déjà dans vos favoris.' : httpErrorMessage(err));
      },
    });
  }
}
