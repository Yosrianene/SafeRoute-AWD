import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { longueurM, pointA, projeter } from './geometrie';
import { Point, Trajet } from './route.model';
import { Voix } from './voix';

const HORS_TRAJET_M = 80;
const ARRIVEE_M = 40;
const RAPPEL_M = 80;
const DUREE_SIMULATION_S = 90;

export type EtatGuidage = 'arret' | 'en cours' | 'arrive';

/** Guidage pas à pas, avec le GPS de l'appareil ou en simulation. À fournir par la page. */
@Injectable()
export class Guidage implements OnDestroy {
  private readonly voix = inject(Voix);

  readonly etat = signal<EtatGuidage>('arret');
  readonly simulation = signal(false);
  readonly position = signal<Point | null>(null);
  readonly horsTrajet = signal(false);
  readonly erreur = signal('');

  private readonly trajet = signal<Trajet | null>(null);
  private readonly parcouruM = signal(0);
  private readonly totalM = computed(() => longueurM(this.trajet()?.points ?? []));

  readonly resteM = computed(() => Math.max(0, this.totalM() - this.parcouruM()));
  readonly prochaine = computed(() => {
    const etapes = this.trajet()?.etapes ?? [];
    return etapes.find((e) => e.debutM > this.parcouruM()) ?? etapes.at(-1) ?? null;
  });
  readonly distanceEtapeM = computed(() =>
    Math.max(0, (this.prochaine()?.debutM ?? 0) - this.parcouruM()),
  );

  private gps?: number;
  private minuteur?: ReturnType<typeof setInterval>;
  private annonce = '';

  demarrer(trajet: Trajet, simulation: boolean): void {
    this.arreter();
    this.trajet.set(trajet);
    this.parcouruM.set(0);
    this.simulation.set(simulation);
    this.etat.set('en cours');
    if (simulation) {
      const pas = this.totalM() / (DUREE_SIMULATION_S * 2);
      let metres = 0;
      this.avancer(trajet.points[0]);
      this.minuteur = setInterval(() => {
        metres += pas;
        this.avancer(pointA(trajet.points, metres));
      }, 500);
    } else if (!navigator.geolocation) {
      this.echec('Ce navigateur ne donne pas la position GPS.');
    } else {
      this.gps = navigator.geolocation.watchPosition(
        ({ coords }) => {
          this.erreur.set('');
          this.avancer({ lat: coords.latitude, lng: coords.longitude }, coords.accuracy);
        },
        (e) =>
          e.code === e.PERMISSION_DENIED
            ? this.echec('Autorisez la position dans le navigateur pour être guidé.')
            : this.erreur.set('Signal GPS perdu, nouvelle tentative…'),
        { enableHighAccuracy: true, maximumAge: 2_000, timeout: 15_000 },
      );
    }
  }

  /** Nouvelle position ; "precisionM" évite les fausses alertes quand le GPS est imprécis. */
  avancer(p: Point, precisionM = 0): void {
    const trajet = this.trajet();
    if (!trajet || this.etat() !== 'en cours') return;
    this.position.set(p);

    // On ne regarde pas derrière soi : une route peut passer deux fois au même endroit
    const projection = projeter(trajet.points, p, this.parcouruM() - 100);
    const dehors = projection.ecartM > HORS_TRAJET_M + precisionM;
    if (dehors && !this.horsTrajet()) this.voix.dire('Vous avez quitté le trajet');
    this.horsTrajet.set(dehors);
    if (dehors) return;

    this.parcouruM.set(projection.parcouruM);
    if (this.resteM() <= ARRIVEE_M) {
      this.couperSuivi();
      this.etat.set('arrive');
      this.voix.dire('Vous êtes arrivé à destination');
      return;
    }
    this.annoncer();
  }

  arreter(): void {
    this.couperSuivi();
    this.voix.taire();
    this.etat.set('arret');
    this.position.set(null);
    this.horsTrajet.set(false);
    this.erreur.set('');
    this.annonce = '';
  }

  ngOnDestroy(): void {
    this.arreter();
  }

  /** Chaque étape est annoncée deux fois : à l'avance, puis juste avant la manœuvre. */
  private annoncer(): void {
    const etape = this.prochaine();
    if (!etape) return;
    const distance = this.distanceEtapeM();
    const proche = distance <= RAPPEL_M;
    const cle = `${etape.debutM}-${proche}`;
    if (cle === this.annonce) return;
    this.annonce = cle;
    this.voix.dire(proche ? etape.voix : `Dans ${distanceParlee(distance)}, ${etape.voix}`);
  }

  private echec(message: string): void {
    this.arreter();
    this.erreur.set(message);
  }

  private couperSuivi(): void {
    clearInterval(this.minuteur);
    if (this.gps !== undefined) navigator.geolocation.clearWatch(this.gps);
    this.gps = undefined;
  }
}

export function distanceParlee(metres: number): string {
  return metres >= 1000
    ? `${(metres / 1000).toFixed(1).replace('.', ',')} kilomètres`
    : `${Math.max(10, Math.round(metres / 10) * 10)} mètres`;
}
