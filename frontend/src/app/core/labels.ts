import { PreferredMode } from './models';

// Textes affichés à l'écran pour les valeurs renvoyées par l'API.

export const MODE_OPTIONS: { value: PreferredMode; label: string }[] = [
  { value: 'MARCHE', label: 'Marche' },
  { value: 'VELO', label: 'Vélo' },
  { value: 'VOITURE', label: 'Voiture' },
  { value: 'TRANSPORT', label: 'Transport en commun' },
];

export function modeLabel(mode: string | null): string {
  return MODE_OPTIONS.find((option) => option.value === mode)?.label ?? mode ?? 'Non renseigné';
}

export function roleLabel(role: string): string {
  return role === 'ADMIN' ? 'Administrateur' : 'Citoyen';
}

export function statusLabel(status: string): string {
  return status === 'BLOCKED' ? 'Bloqué' : 'Actif';
}

// 1 ou 2 lettres affichées dans l'avatar rond : "jean.dupont" -> "JD", "admin" -> "A"
export function initials(name: string): string {
  const letters = name
    .split(/[\s._@-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');
  return letters || '?';
}
