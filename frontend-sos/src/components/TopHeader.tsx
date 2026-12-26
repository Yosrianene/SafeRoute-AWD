import React, { useEffect, useRef } from 'react';
import { CheckCircle2, Search, WifiOff } from 'lucide-react';
import type { AuthConfig, ServicesHealth } from '../types/sos';

interface TopHeaderProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  health: ServicesHealth;
  isDemoMode: boolean;
  auth: AuthConfig;
  onOpenSettings: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  searchQuery,
  onSearchChange,
  health,
  isDemoMode,
  auth,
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
    <header className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-6 h-[60px] flex items-center justify-between gap-4">
      {/* Left Search Input */}
      <div className="relative flex-1 max-w-[360px]">
        <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Rechercher une alerte ou un contact..."
          className="w-full pl-9 pr-14 py-2 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-400 transition-all"
        />
        <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded-md absolute right-2.5 top-1/2 -translate-y-1/2">
          Ctrl + K
        </kbd>
      </div>

      {/* Right Status + Profile */}
      <div className="flex items-center gap-2.5 shrink-0">
        <button
          type="button"
          onClick={onOpenSettings}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11.5px] font-semibold transition-colors cursor-pointer ${
            isOnline
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669] hover:bg-emerald-100/70'
              : 'bg-amber-50 border-amber-200 text-amber-700 hover:bg-amber-100/70'
          }`}
          title="Configurer API Gateway / Keycloak"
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
