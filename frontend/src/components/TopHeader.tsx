import React, { useEffect, useRef } from 'react';
import { Bell, CheckCircle2, Mic, Search, Volume2, WifiOff } from 'lucide-react';
import type { AuthConfig, ServicesHealth } from '../types/sos';

interface TopHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  voiceStats: { total: number; french: number };
  health: ServicesHealth;
  isDemoMode: boolean;
  auth: AuthConfig;
  onTestSound: () => void;
  onBeep: () => void;
  onVoiceStatus: () => void;
  onOpenSettings: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  searchQuery,
  onSearchChange,
  voiceStats,
  health,
  isDemoMode,
  auth,
  onTestSound,
  onBeep,
  onVoiceStatus,
  onOpenSettings,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const isOnline = health.sosService === 'UP' || !isDemoMode;
  const initials = auth.username
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-6 h-[60px] flex items-center justify-between gap-4 relative">
      {/* Left Search Input (exact SafeRoute PRO pill) */}
      <div className="relative flex-1 max-w-[330px]">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Rechercher une alerte, un contact, un lieu..."
          className="w-full pl-9 pr-14 py-2 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 transition-all"
        />
        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded-md absolute right-2.5 top-1/2 -translate-y-1/2">
          Ctrl + K
        </kbd>
      </div>

      {/* Signature Floating Dark Center Voice Pill (overlapping bottom border!) */}
      <button
        type="button"
        onClick={onVoiceStatus}
        title="Annoncer l'état du système SOS par synthèse vocale"
        className="hidden xl:flex items-center gap-2.5 px-5 py-2.5 rounded-full saferoute-voice-pill text-white text-[11px] font-bold tracking-[0.12em] uppercase absolute left-1/2 -translate-x-1/2 -bottom-[18px] hover:scale-[1.03] active:scale-[0.98] transition-transform cursor-pointer z-30"
      >
        <span className="flex items-center gap-[2px] text-cyan-400">
          <span className="w-[2px] h-2 bg-cyan-400 rounded-full" />
          <span className="w-[2px] h-3.5 bg-emerald-400 rounded-full" />
          <span className="w-[2px] h-2.5 bg-cyan-300 rounded-full" />
          <span className="w-[2px] h-3 bg-emerald-400 rounded-full" />
        </span>
        <span>GUIDAGE VOCAL SOS</span>
      </button>

      {/* Right Utility Controls — Matching all 4 screenshots */}
      <div className="flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onTestSound}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-100 text-blue-600 text-[11.5px] font-semibold transition-colors cursor-pointer"
        >
          <Volume2 className="w-3.5 h-3.5" />
          <span className="hidden md:inline">Tester le son</span>
        </button>

        <button
          type="button"
          onClick={onBeep}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-100/90 hover:bg-amber-200/80 border border-amber-200 text-amber-800 text-[11.5px] font-bold transition-colors cursor-pointer"
        >
          <Bell className="w-3.5 h-3.5" />
          <span>Beep</span>
        </button>

        <button
          type="button"
          onClick={onVoiceStatus}
          className="hidden lg:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50/70 hover:bg-emerald-100/70 border border-emerald-200/80 text-emerald-700 text-[11px] font-medium transition-colors cursor-pointer"
          title="Voix disponibles dans le navigateur"
        >
          <Mic className="w-3.5 h-3.5 text-emerald-600" />
          <span>
            {voiceStats.total > 0
              ? `${voiceStats.total} voix | ${voiceStats.french} fr | Prêt`
              : 'Synthèse vocale | Prêt'}
          </span>
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11.5px] font-semibold transition-colors cursor-pointer ${
            isOnline
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669] hover:bg-emerald-100/70'
              : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100/70'
          }`}
          title="Cliquer pour configurer API Gateway / MS4 / Keycloak"
        >
          <span
            className={`w-2 h-2 rounded-full ${isOnline ? 'bg-emerald-500' : 'bg-amber-500'}`}
          />
          <span>SafeRoute • {isOnline ? 'En ligne' : 'Mode Démo'}</span>
          {isOnline ? (
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 text-amber-600" />
          )}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          className="hidden sm:flex items-center gap-2 pl-2 pr-1 py-1 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer"
        >
          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-white text-[11px] font-bold flex items-center justify-center ring-2 ring-emerald-100">
            {initials}
          </div>
          <div className="text-left leading-tight">
            <div className="text-[12px] font-bold text-slate-800">{auth.username}</div>
            <div className="text-[10.5px] text-slate-400">{auth.role}</div>
          </div>
        </button>
      </div>
    </header>
  );
};
