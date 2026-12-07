import React, { useEffect, useRef, useState } from 'react';
import { Crosshair, Loader2, MapPin, Search } from 'lucide-react';
import {
  filterPresetLocations,
  getCachedPlaceName,
  rememberPlaceName,
  reverseGeocode,
  searchLocations,
  type LocationSuggestion,
} from '../utils/geocoding';
import { TUNISIA_PRESETS } from '../utils/format';

interface LocationPickerProps {
  lat: number;
  lng: number;
  onChange: (lat: number, lng: number, label?: string) => void;
  label?: string;
  disabled?: boolean;
  showQuickChips?: boolean;
  compact?: boolean;
}

export const LocationPicker: React.FC<LocationPickerProps> = ({
  lat,
  lng,
  onChange,
  label = 'Lieu / Adresse',
  disabled = false,
  showQuickChips = true,
  compact = false,
}) => {
  const [query, setQuery] = useState(() => getCachedPlaceName(lat, lng));
  const [isEditing, setIsEditing] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<LocationSuggestion[]>(() =>
    filterPresetLocations('')
  );
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync human-readable label when coordinates change externally (e.g. map click)
  useEffect(() => {
    if (isEditing) return;
    let cancelled = false;
    const cached = getCachedPlaceName(lat, lng);
    setQuery(cached);

    reverseGeocode(lat, lng).then((resolved) => {
      if (!cancelled && resolved) {
        setQuery(resolved);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [lat, lng, isEditing]);

  // Close dropdown on outside click
  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
        setIsEditing(false);
        setQuery(getCachedPlaceName(lat, lng));
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [lat, lng]);

  // Debounced live address search
  useEffect(() => {
    if (!dropdownOpen || disabled) return;

    const controller = new AbortController();
    const trimmed = query.trim();

    if (trimmed.length < 2) {
      setSuggestions(filterPresetLocations(trimmed));
      setSearching(false);
      return () => controller.abort();
    }

    setSearching(true);
    const timer = setTimeout(async () => {
      const results = await searchLocations(trimmed, controller.signal);
      if (!controller.signal.aborted) {
        setSuggestions(results);
        setSearching(false);
      }
    }, 320);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, dropdownOpen, disabled]);

  const handleSelectSuggestion = (item: LocationSuggestion) => {
    const fullLabel = item.sublabel ? `${item.label}, ${item.sublabel}` : item.label;
    rememberPlaceName(item.lat, item.lng, fullLabel);
    setQuery(fullLabel);
    setIsEditing(false);
    setDropdownOpen(false);
    onChange(item.lat, item.lng, fullLabel);
  };

  const handleUseBrowserGps = () => {
    if (disabled || !navigator.geolocation) return;
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const nextLat = Number(pos.coords.latitude.toFixed(5));
        const nextLng = Number(pos.coords.longitude.toFixed(5));
        const resolved = await reverseGeocode(nextLat, nextLng);
        setQuery(resolved);
        setIsEditing(false);
        setDropdownOpen(false);
        setLocating(false);
        onChange(nextLat, nextLng, resolved);
      },
      () => {
        setLocating(false);
        const fallback = TUNISIA_PRESETS[0];
        rememberPlaceName(fallback.lat, fallback.lng, fallback.label);
        setQuery(fallback.label);
        setIsEditing(false);
        onChange(fallback.lat, fallback.lng, fallback.label);
      },
      { timeout: 8000 }
    );
  };

  return (
    <div ref={containerRef} className="space-y-2 relative">
      <label className="text-[10.5px] font-bold tracking-wider uppercase text-slate-400">
        {label}
      </label>

      <div className="flex items-center gap-2">
        <div
          className={`flex-1 flex items-center gap-2 px-3 ${
            compact ? 'py-2' : 'py-2.5'
          } bg-[#F8FAFC] border border-slate-200 rounded-xl focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-500/15 ${
            disabled ? 'opacity-60' : ''
          }`}
        >
          {searching ? (
            <Loader2 className="w-4 h-4 text-emerald-500 animate-spin shrink-0" />
          ) : (
            <MapPin className="w-4 h-4 text-emerald-500 shrink-0" />
          )}
          <input
            type="text"
            disabled={disabled}
            value={query}
            onFocus={() => {
              if (disabled) return;
              setIsEditing(true);
              setDropdownOpen(true);
              setSuggestions(filterPresetLocations(''));
            }}
            onChange={(e) => {
              setIsEditing(true);
              setDropdownOpen(true);
              setQuery(e.target.value);
            }}
            placeholder="Rechercher un lieu (ex: ESPRIT, Lac 2, Bardo...)"
            className="w-full bg-transparent text-[12.5px] font-semibold text-slate-800 placeholder:text-slate-400 placeholder:font-normal focus:outline-none"
          />
          {!disabled && (
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          )}
        </div>

        {!disabled && (
          <button
            type="button"
            onClick={handleUseBrowserGps}
            disabled={locating}
            title="Détecter ma position actuelle"
            className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[11.5px] font-bold transition-colors cursor-pointer shrink-0 disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Crosshair className="w-4 h-4" />
            )}
            <span className="hidden sm:inline">Ma position</span>
          </button>
        )}
      </div>

      {/* Autocomplete Suggestions Dropdown */}
      {dropdownOpen && !disabled && (
        <div className="absolute left-0 right-0 top-[62px] z-40 bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden max-h-56 overflow-y-auto">
          {suggestions.length > 0 ? (
            suggestions.map((item) => (
              <button
                key={`${item.label}-${item.lat}-${item.lng}`}
                type="button"
                onClick={() => handleSelectSuggestion(item)}
                className="w-full px-3 py-2.5 text-left hover:bg-emerald-50/70 flex items-start gap-2.5 border-b border-slate-100 last:border-b-0 transition-colors cursor-pointer"
              >
                <MapPin className="w-3.5 h-3.5 text-emerald-500 mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-[12.5px] font-bold text-slate-800 truncate">
                    {item.label}
                  </div>
                  {item.sublabel && (
                    <div className="text-[11px] text-slate-400 truncate">
                      {item.sublabel}
                    </div>
                  )}
                </div>
                {item.isPreset && (
                  <span className="text-[9.5px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 shrink-0">
                    Rapide
                  </span>
                )}
              </button>
            ))
          ) : (
            <div className="px-3 py-3 text-[12px] text-slate-400 text-center">
              {searching ? 'Recherche du lieu...' : 'Aucun lieu trouvé. Essayez une autre adresse ou cliquez sur la carte.'}
            </div>
          )}
        </div>
      )}

      {/* Quick Preset Pills */}
      {showQuickChips && !disabled && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {TUNISIA_PRESETS.slice(0, 4).map((p) => {
            const shortName = p.label.split(',')[0];
            const isSelected = Math.hypot(p.lat - lat, p.lng - lng) < 0.0025;
            return (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  rememberPlaceName(p.lat, p.lng, p.label);
                  setQuery(p.label);
                  setIsEditing(false);
                  setDropdownOpen(false);
                  onChange(p.lat, p.lng, p.label);
                }}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                    : 'bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600'
                }`}
              >
                📍 {shortName}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
