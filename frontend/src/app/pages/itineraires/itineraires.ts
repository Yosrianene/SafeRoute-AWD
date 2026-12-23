import { DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Observable } from 'rxjs';
import { httpErrorMessage } from '../../core/http-error';
import { LIEUX, trouverLieu } from '../../routes/lieux';
import { RouteApi } from '../../routes/route-api';
import { RouteMap } from '../../routes/route-map';
import { Itinerary, Point, RISQUES, RouteOption } from '../../routes/route.model';
import { Icon } from '../../shared/icon';

@Component({
  selector: 'app-itineraires',
  imports: [DecimalPipe, FormsModule, Icon, RouteMap],
  templateUrl: './itineraires.html',
  styleUrl: './itineraires.css',
})
export class Itineraires {
  private readonly api = inject(RouteApi);

  protected readonly lieux = LIEUX;
  protected readonly risques = RISQUES;

  protected readonly departNom = signal('');
  protected readonly arriveeNom = signal('');
  protected readonly depart = signal<Point | null>(null);
  protected readonly arrivee = signal<Point | null>(null);
  protected readonly pret = computed(() => !!this.depart() && !!this.arrivee());

  protected readonly options = signal<RouteOption[]>([]);
  // null = liste pas encore chargée
  protected readonly itineraires = signal<Itinerary[] | null>(null);
  protected readonly busy = signal(false);
  protected readonly success = signal('');
  protected readonly error = signal('');

  constructor() {
    this.load();
  }

  protected load(): void {
    this.api.itineraries().subscribe({
      next: (liste) => this.itineraires.set([...liste].sort((a, b) => b.id - a.id)),
      error: (err) => this.error.set(httpErrorMessage(err)),
    });
  }

  protected saisir(champ: 'depart' | 'arrivee', nom: string): void {
    const lieu = trouverLieu(nom);
    this.placer(champ, nom, lieu ? { lat: lieu.lat, lng: lieu.lng } : null);
  }

  /** Clic sur la carte : place le départ, puis l'arrivée. */
  protected choisirSurCarte(p: Point): void {
    const nom = `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
    this.placer(this.depart() ? 'arrivee' : 'depart', nom, p);
  }

  protected effacer(): void {
    this.placer('depart', '', null);
    this.placer('arrivee', '', null);
  }

  protected chercher(): void {
    const depart = this.depart();
    const arrivee = this.arrivee();
    if (!depart || !arrivee) return;
    this.run(
      this.api.search({
        startLocation: this.departNom().trim(),
        endLocation: this.arriveeNom().trim(),
        startLat: depart.lat,
        startLng: depart.lng,
        endLat: arrivee.lat,
        endLng: arrivee.lng,
      }),
      'Itinéraire calculé et enregistré.',
      (r) => {
        this.options.set(r.options);
        this.load();
      },
    );
  }

  protected voir(i: Itinerary): void {
    this.placer('depart', i.startLocation, { lat: i.startLat, lng: i.startLng });
    this.placer('arrivee', i.endLocation, { lat: i.endLat, lng: i.endLng });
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

  private placer(champ: 'depart' | 'arrivee', nom: string, point: Point | null): void {
    (champ === 'depart' ? this.departNom : this.arriveeNom).set(nom);
    this[champ].set(point);
    this.options.set([]);
  }

  private run<T>(action: Observable<T>, message: string, suite?: (r: T) => void): void {
    this.busy.set(true);
    this.success.set('');
    this.error.set('');
    action.subscribe({
      next: (r) => {
        this.busy.set(false);
        this.success.set(message);
        suite?.(r);
      },
      error: (err) => {
        this.busy.set(false);
        this.error.set(httpErrorMessage(err));
      },
    });
  }
}
