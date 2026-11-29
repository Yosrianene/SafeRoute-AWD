import React from 'react';
import {
  AlertTriangle,
  Clock,
  LayoutDashboard,
  Route,
  ShieldCheck,
  Siren,
  Star,
  Volume2,
} from 'lucide-react';
import type { ActiveView, AuthConfig, ServicesHealth } from '../types/sos';

interface SidebarProps {
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  alertsCount: number;
  contactsCount: number;
  historyCount: number;
  activeSosCount: number;
  health: ServicesHealth;
  auth: AuthConfig;
  onTestSound: () => void;
  onQuickSosModal: () => void;
  onOpenSettings: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeView,
  onSelectView,
  alertsCount,
  contactsCount,
  historyCount,
  activeSosCount,
  health,
  auth,
  onTestSound,
  onQuickSosModal,
  onOpenSettings,
}) => {
  const navItems: Array<{
    id: ActiveView;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    badgeClass?: string;
  }> = [
    {
      id: 'dashboard',
      label: 'Tableau de bord',
      icon: <LayoutDashboard className="w-[17px] h-[17px]" />,
    },
    {
      id: 'alerts',
      label: 'Alertes SOS',
      icon: <Route className="w-[17px] h-[17px]" />,
      badge: alertsCount,
      badgeClass: 'bg-[#10B981] text-white',
    },
    {
      id: 'contacts',
      label: 'Contacts Favoris',
      icon: <Star className="w-[17px] h-[17px] text-amber-400 fill-amber-400" />,
      badge: contactsCount,
      badgeClass: 'bg-amber-400 text-white',
    },
    {
      id: 'history',
      label: 'Historique',
      icon: <Clock className="w-[17px] h-[17px]" />,
      badge: historyCount,
      badgeClass: 'bg-blue-500 text-white',
    },
  ];

  const initials = auth.username
    .split(' ')
    .map((part) => part[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  return (
    <aside className="w-[232px] shrink-0 bg-white border-r border-slate-200/80 flex flex-col justify-between min-h-screen sticky top-0 h-screen select-none z-20">
      <div>
        {/* Brand Header — Identical to SafeRoute PRO */}
        <div className="px-4 pt-4 pb-5 flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#10B981] to-[#059669] flex items-center justify-center text-white shadow-md shadow-emerald-500/25 shrink-0">
            <ShieldCheck className="w-5 h-5 stroke-[2.3]" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-[17px] tracking-tight text-slate-900">
                SafeRoute
              </span>
              <span className="px-1.5 py-[2px] rounded-full bg-[#10B981] text-white text-[9px] font-bold tracking-wider uppercase">
                PRO
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium truncate">
              GPS &amp; Mobilité Sécurisée
            </p>
          </div>
        </div>

        {/* Main Nav */}
        <nav className="px-3 space-y-1">
          {navItems.map((item) => {
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectView(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                  isActive
                    ? 'bg-[#ECFDF5] text-[#059669] font-semibold'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <span className={isActive ? 'text-[#10B981]' : 'text-slate-400'}>
                    {item.icon}
                  </span>
                  <span className="truncate">{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-bold inline-flex items-center justify-center ${item.badgeClass}`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Divider + AUTRES SERVICES */}
        <div className="mt-6 px-3">
          <div className="px-3 mb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Autres Services
          </div>
          <div className="space-y-1">
            <button
              type="button"
              onClick={() => onSelectView('signalements')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                activeView === 'signalements'
                  ? 'bg-[#ECFDF5] text-[#059669] font-semibold'
                  : 'text-slate-500 hover:bg-slate-50 hover:text-slate-800 font-medium'
              }`}
            >
              <span className="flex items-center gap-2.5">
                <AlertTriangle className="w-[16px] h-[16px] text-amber-400" />
                <span>Signalements</span>
              </span>
              {activeSosCount > 0 && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-700">
                  {activeSosCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={onQuickSosModal}
              className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] font-semibold text-rose-600 bg-rose-50/70 hover:bg-rose-100/80 transition-all cursor-pointer"
            >
              <span className="flex items-center gap-2.5">
                <span className="w-[18px] h-[18px] rounded bg-rose-500 text-white inline-flex items-center justify-center">
                  <Siren className="w-3 h-3" />
                </span>
                <span>SOS &amp; Urgences</span>
              </span>
              <span className="text-[9px] font-extrabold px-1.5 py-0.5 rounded bg-rose-500 text-white uppercase tracking-wide">
                MS4
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Bottom Status Card + User Profile (Exact SafeRoute PRO match) */}
      <div className="p-3 space-y-3">
        <div className="rounded-2xl bg-[#ECFDF5] border border-[#D1FAE5] p-3 space-y-2">
          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-600 font-medium">
              <span
                className={`w-2 h-2 rounded-full ${
                  health.eureka === 'UP' ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              Eureka Server
            </span>
            <span
              className={`font-bold ${
                health.eureka === 'UP' ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {health.eureka === 'UP' ? 'En ligne' : 'Démo'}
            </span>
          </div>

          <div className="flex items-center justify-between text-[11px]">
            <span className="flex items-center gap-1.5 text-slate-600 font-medium">
              <span
                className={`w-2 h-2 rounded-full ${
                  health.sosService === 'UP' ? 'bg-emerald-500' : 'bg-amber-400'
                }`}
              />
              SoS Service
            </span>
            <span
              className={`font-bold ${
                health.sosService === 'UP' ? 'text-emerald-600' : 'text-amber-600'
              }`}
            >
              {health.sosService === 'UP' ? 'En ligne' : 'Démo'}
            </span>
          </div>

          <div className="flex items-center justify-between text-[10px] text-emerald-700/80 pt-0.5 border-t border-emerald-200/60">
            <span>Spring Boot</span>
            <span className="font-mono font-bold">v{health.springBootVersion}</span>
          </div>

          <button
            type="button"
            onClick={onTestSound}
            className="w-full mt-1 py-2 px-3 rounded-xl bg-[#059669] hover:bg-[#047857] text-white text-[11.5px] font-semibold flex items-center justify-center gap-1.5 shadow-sm transition-colors cursor-pointer"
          >
            <Volume2 className="w-3.5 h-3.5" />
            <span>Tester le Son SOS</span>
          </button>
        </div>

        {/* User Profile Row */}
        <button
          type="button"
          onClick={onOpenSettings}
          className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-slate-50 transition-colors text-left cursor-pointer"
          title="Configurer utilisateur, API Gateway et Keycloak JWT"
        >
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-slate-700 to-slate-900 text-white font-bold text-xs flex items-center justify-center ring-2 ring-emerald-100 shrink-0">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[12.5px] font-bold text-slate-800 truncate">{auth.username}</p>
            <p className="text-[11px] text-slate-400 truncate">
              {auth.role} {auth.token ? '• JWT' : `• #${auth.userId}`}
            </p>
          </div>
        </button>
      </div>
    </aside>
  );
};
