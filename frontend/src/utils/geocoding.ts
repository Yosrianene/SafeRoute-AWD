import { TUNISIA_PRESETS, guessAreaName } from './format';

export interface LocationSuggestion {
  label: string;
  sublabel?: string;
  lat: number;
  lng: number;
  isPreset?: boolean;
}

const CACHE_STORAGE_KEY = 'saferoute_place_names_v1';
const reverseCache = new Map<string, string>();

try {
  const saved = typeof window !== 'undefined' ? window.localStorage.getItem(CACHE_STORAGE_KEY) : null;
  if (saved) {
    const parsed = JSON.parse(saved) as Record<string, string>;
    Object.entries(parsed).forEach(([k, v]) => {
      if (typeof v === 'string' && v.trim()) reverseCache.set(k, v);
    });
  }
} catch {
  // ignore storage errors
}

function persistCache(): void {
  try {
    if (typeof window === 'undefined') return;
    const obj: Record<string, string> = {};
    const entries = Array.from(reverseCache.entries()).slice(-150);
    entries.forEach(([k, v]) => {
      obj[k] = v;
    });
    window.localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(obj));
  } catch {
    // ignore storage errors
  }
}

function cacheKey(lat: number, lng: number): string {
  return `${lat.toFixed(4)},${lng.toFixed(4)}`;
}

export function getCachedPlaceName(lat: number, lng: number): string {
  const key = cacheKey(lat, lng);
  if (reverseCache.has(key)) {
    return reverseCache.get(key)!;
  }
  for (const preset of TUNISIA_PRESETS) {
    if (Math.hypot(preset.lat - lat, preset.lng - lng) < 0.003) {
      reverseCache.set(key, preset.label);
      return preset.label;
    }
  }
  return guessAreaName(lat, lng);
}

export function rememberPlaceName(lat: number, lng: number, label: string): void {
  if (!label.trim()) return;
  reverseCache.set(cacheKey(lat, lng), label.trim());
  persistCache();
}

export function filterPresetLocations(query: string): LocationSuggestion[] {
  const q = query.trim().toLowerCase();
  return TUNISIA_PRESETS.filter((p) => !q || p.label.toLowerCase().includes(q)).map((p) => {
    const parts = p.label.split(',');
    return {
      label: parts[0].trim(),
      sublabel: parts.slice(1).join(',').trim() || 'Tunisie',
      lat: p.lat,
      lng: p.lng,
      isPreset: true,
    };
  });
}

function formatNominatimDisplay(item: {
  display_name?: string;
  name?: string;
  address?: Record<string, string>;
}): { label: string; sublabel: string } {
  const addr = item.address || {};
  const primary =
    item.name ||
    addr.amenity ||
    addr.road ||
    addr.neighbourhood ||
    addr.suburb ||
    addr.city ||
    addr.town ||
    addr.village ||
    (item.display_name ? item.display_name.split(',')[0] : 'Position sélectionnée');

  const secondaryParts = [
    addr.suburb || addr.neighbourhood,
    addr.city || addr.town || addr.village || addr.state_district,
    addr.state,
  ]
    .filter((v): v is string => Boolean(v && v.trim() && v.trim() !== primary.trim()))
    .filter((v, idx, arr) => arr.indexOf(v) === idx);

  return {
    label: primary.trim(),
    sublabel: secondaryParts.slice(0, 2).join(', ') || 'Tunisie',
  };
}

export async function searchLocations(
  query: string,
  signal?: AbortSignal
): Promise<LocationSuggestion[]> {
  const trimmed = query.trim();
  const presetMatches = filterPresetLocations(trimmed);
  if (trimmed.length < 2) {
    return presetMatches;
  }

  try {
    const url =
      `https://nominatim.openstreetmap.org/search?format=json&addressdetails=1&limit=5&countrycodes=tn&accept-language=fr&q=${encodeURIComponent(
        trimmed
      )}`;
    const res = await fetch(url, {
      signal,
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return presetMatches;

    const rows = (await res.json()) as Array<{
      lat: string;
      lon: string;
      display_name?: string;
      name?: string;
      address?: Record<string, string>;
    }>;

    const remoteMatches: LocationSuggestion[] = rows
      .map((item) => {
        const lat = Number(parseFloat(item.lat).toFixed(5));
        const lng = Number(parseFloat(item.lon).toFixed(5));
        const { label, sublabel } = formatNominatimDisplay(item);
        return { label, sublabel, lat, lng, isPreset: false };
      })
      .filter((item) => Number.isFinite(item.lat) && Number.isFinite(item.lng));

    const combined: LocationSuggestion[] = [...presetMatches];
    for (const r of remoteMatches) {
      const duplicate = combined.some(
        (existing) =>
          Math.hypot(existing.lat - r.lat, existing.lng - r.lng) < 0.002 ||
          existing.label.toLowerCase() === r.label.toLowerCase()
      );
      if (!duplicate) combined.push(r);
    }
    return combined.slice(0, 6);
  } catch {
    return presetMatches;
  }
}

export async function reverseGeocode(lat: number, lng: number): Promise<string> {
  const key = cacheKey(lat, lng);
  if (reverseCache.has(key)) {
    return reverseCache.get(key)!;
  }

  for (const preset of TUNISIA_PRESETS) {
    if (Math.hypot(preset.lat - lat, preset.lng - lng) < 0.0025) {
      reverseCache.set(key, preset.label);
      return preset.label;
    }
  }

  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=json&addressdetails=1&accept-language=fr&lat=${encodeURIComponent(
      lat
    )}&lon=${encodeURIComponent(lng)}`;
    const res = await fetch(url, { headers: { Accept: 'application/json' } });
    if (!res.ok) {
      const fallback = guessAreaName(lat, lng);
      reverseCache.set(key, fallback);
      return fallback;
    }
    const data = (await res.json()) as {
      display_name?: string;
      name?: string;
      address?: Record<string, string>;
    };
    const { label, sublabel } = formatNominatimDisplay(data);
    const full = sublabel ? `${label}, ${sublabel}` : label;
    rememberPlaceName(lat, lng, full);
    return full;
  } catch {
    const fallback = guessAreaName(lat, lng);
    reverseCache.set(key, fallback);
    return fallback;
  }
}
