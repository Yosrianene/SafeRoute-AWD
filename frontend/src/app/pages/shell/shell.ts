import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { filter, map, startWith } from 'rxjs';
import { APP_URL } from '../../config';
import { initials, roleLabel } from '../../core/labels';
import { OTHER_SERVICES } from '../../core/other-services';
import { isAdmin, keycloak, username } from '../../keycloak';
import { Icon, IconName } from '../../shared/icon';
import { Logo } from '../../shared/logo';

interface MenuItem {
  label: string;
  icon: IconName;
  link: string;
}

// Mise en page commune aux pages connectées : barre latérale + barre du haut + contenu.
// Les infos affichées ici viennent du token : aucun appel à l'API.
@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon, Logo],
  templateUrl: './shell.html',
})
export class Shell {
  private readonly router = inject(Router);

  protected readonly user = username() || 'Utilisateur';
  protected readonly avatar = initials(this.user);
  protected readonly role = roleLabel(isAdmin() ? 'ADMIN' : 'USER');
  protected readonly otherServices = OTHER_SERVICES;

  // Menu ouvert/fermé (utile seulement sur petit écran)
  protected readonly menuOpen = signal(false);

  protected readonly menu: MenuItem[] = [
    { label: 'Tableau de bord', icon: 'dashboard', link: '/app/dashboard' },
    { label: 'Mon profil', icon: 'user', link: '/app/profile' },
    { label: 'Mes contacts d’urgence', icon: 'phone', link: '/app/contacts' },
    { label: 'Itinéraires', icon: 'map', link: '/app/itineraires' },
    { label: 'Favoris', icon: 'star', link: '/app/favoris' },
    { label: 'Historique', icon: 'clock', link: '/app/historique' },
    { label: 'Signalements', icon: 'flag', link: '/app/incidents' },
    { label: 'Signaler un incident', icon: 'plus', link: '/app/signaler' },
  ];

  protected readonly adminMenu: MenuItem[] = isAdmin()
    ? [
        { label: 'Gestion des utilisateurs', icon: 'users', link: '/app/users' },
        { label: 'Modération', icon: 'shield', link: '/app/moderation' },
        { label: 'Itinéraires des citoyens', icon: 'map', link: '/app/itineraires-citoyens' },
      ]
    : [];

  // Titre de la page = "title" de la route active (voir app.routes.ts)
  protected readonly title = toSignal(
    this.router.events.pipe(
      filter((event) => event instanceof NavigationEnd),
      startWith(null),
      map(() => this.currentTitle()),
    ),
    { requireSync: true },
  );

  protected closeMenu(): void {
    this.menuOpen.set(false);
  }

  protected logout(): void {
    keycloak.logout({ redirectUri: APP_URL });
  }

  private currentTitle(): string {
    let route = this.router.routerState.snapshot.root;
    while (route.firstChild) {
      route = route.firstChild;
    }
    return route.title ?? 'SafeRoute';
  }
}
