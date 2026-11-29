import type { SosStatus } from '../types/sos';

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Récemment';

  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMin < 1) return "À l'instant";
  if (diffMin < 60) return `Il y a ${diffMin} min`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Il y a ${diffHours} h`;
  const diffDays = Math.floor(diffHours / 24);
  return `Il y a ${diffDays} j`;
}

export function formatDateTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return isoDate;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()} ${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

export function formatCoord(val: number): string {
  return Number.isFinite(val) ? val.toFixed(4) : '0.0000';
}

export function getStatusMeta(statut: SosStatus): {
  label: string;
  badgeBg: string;
  badgeText: string;
  dotColor: string;
  ringColor: string;
  markerColor: string;
} {
  switch (statut) {
    case 'ACTIVE':
      return {
        label: 'ACTIVE',
        badgeBg: 'bg-rose-50 border border-rose-200/80',
        badgeText: 'text-rose-600',
        dotColor: 'bg-rose-500',
        ringColor: 'ring-rose-500/20',
        markerColor: '#EF4444',
      };
    case 'EN_COURS':
      return {
        label: 'EN COURS',
        badgeBg: 'bg-amber-50 border border-amber-200/80',
        badgeText: 'text-amber-600',
        dotColor: 'bg-amber-500',
        ringColor: 'ring-amber-500/20',
        markerColor: '#F59E0B',
      };
    case 'RESOLUE':
      return {
        label: 'RÉSOLUE',
        badgeBg: 'bg-emerald-50 border border-emerald-200/80',
        badgeText: 'text-emerald-600',
        dotColor: 'bg-emerald-500',
        ringColor: 'ring-emerald-500/20',
        markerColor: '#10B981',
      };
    case 'ANNULEE':
      return {
        label: 'ANNULÉE',
        badgeBg: 'bg-slate-100 border border-slate-200',
        badgeText: 'text-slate-600',
        dotColor: 'bg-slate-400',
        ringColor: 'ring-slate-400/20',
        markerColor: '#64748B',
      };
  }
}

export const TUNISIA_PRESETS = [
  { label: 'Avenue Habib Bourguiba, Tunis', lat: 36.8002, lng: 10.1806 },
  { label: 'Station Métro République, Tunis', lat: 36.8065, lng: 10.1815 },
  { label: 'Centre Urbain Nord, Tunis', lat: 36.8439, lng: 10.1972 },
  { label: 'ESPRIT / El Ghazela, Ariana', lat: 36.8986, lng: 10.1897 },
  { label: 'Les Berges du Lac 2, Tunis', lat: 36.8419, lng: 10.2683 },
  { label: 'La Marsa Plage, Tunis', lat: 36.8891, lng: 10.3229 },
];

export function guessAreaName(lat: number, lng: number): string {
  let closest = 'Grand Tunis, Tunisie';
  let bestDist = Infinity;
  for (const p of TUNISIA_PRESETS) {
    const d = Math.hypot(p.lat - lat, p.lng - lng);
    if (d < bestDist && d < 0.08) {
      bestDist = d;
      closest = p.label;
    }
  }
  return closest;
}
