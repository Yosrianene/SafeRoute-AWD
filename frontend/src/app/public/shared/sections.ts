// Sections de la page d'accueil, partagées par la barre de navigation et le pied de page.
// On ne met pas d'ancre (#section) dans l'URL : Keycloak utilise déjà le "#" pour ses réponses.
export const SECTIONS = [
  { id: 'accueil', label: 'Accueil' },
  { id: 'a-propos', label: 'À propos' },
  { id: 'fonctionnalites', label: 'Fonctionnalités' },
  { id: 'fonctionnement', label: 'Comment ça marche' },
] as const;

// Défile jusqu'à la section si elle est sur la page
export function scrollToSection(id: string): void {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  document
    .getElementById(id)
    ?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
}
