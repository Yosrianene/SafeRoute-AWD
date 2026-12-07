import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  MapPin,
  ShieldCheck,
  Siren,
  User,
  XCircle,
} from 'lucide-react';
import type { SosAlert } from '../types/sos';
import {
  formatDateTime,
  formatRelativeTime,
  getStatusMeta,
} from '../utils/format';
import { getCachedPlaceName } from '../utils/geocoding';

interface HistoryAdminViewProps {
  myAlerts: SosAlert[];
  activeAlerts: SosAlert[];
  globalSearch: string;
  onBackToMap: () => void;
  onInspectAlert: (alert: SosAlert) => void;
  onResolveAlert: (id: number) => Promise<void>;
  onCancelAlert: (id: number) => Promise<void>;
}

export const HistoryAdminView: React.FC<HistoryAdminViewProps> = ({
  myAlerts,
  activeAlerts,
  globalSearch,
  onBackToMap,
  onInspectAlert,
  onResolveAlert,
  onCancelAlert,
}) => {
  const [scope, setScope] = useState<'all' | 'active' | 'mine'>('all');

  const items = useMemo(() => {
    const map = new Map<number, SosAlert>();
    if (scope === 'all' || scope === 'mine') {
      myAlerts.forEach((a) => map.set(a.id, a));
    }
    if (scope === 'all' || scope === 'active') {
      activeAlerts.forEach((a) => map.set(a.id, a));
    }
    const q = globalSearch.trim().toLowerCase();
    return Array.from(map.values())
      .filter(
        (a) =>
          !q ||
          (a.message || '').toLowerCase().includes(q) ||
          a.statut.toLowerCase().includes(q) ||
          String(a.id).includes(q)
      )
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [myAlerts, activeAlerts, scope, globalSearch]);

  return (
    <div className="space-y-5">
      {/* Header Row — Exact Screenshot 3 "Historique des Déplacements" */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[21px] font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <Clock className="w-5 h-5 text-slate-700" />
            <span>Historique &amp; Supervision SOS</span>
          </h1>
          <p className="text-[12.5px] text-slate-500 mt-0.5">
            Journal complet des alertes récentes avec lieux, statuts et actions d&apos;intervention (Citoyen &amp; Admin).
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToMap}
          className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12.5px] font-bold shadow-sm shadow-emerald-500/25 transition-colors cursor-pointer self-start sm:self-auto"
        >
          <span>Retour à la carte</span>
        </button>
      </div>

      {/* Scope Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setScope('all')}
          className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors cursor-pointer ${
            scope === 'all'
              ? 'bg-[#ECFDF5] border-[#A7F3D0] text-[#059669]'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Journal complet
        </button>
        <button
          type="button"
          onClick={() => setScope('active')}
          className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors cursor-pointer ${
            scope === 'active'
              ? 'bg-rose-50 border-rose-200 text-rose-600'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Alertes Actives ADMIN (/sos/active) • {activeAlerts.length}
        </button>
        <button
          type="button"
          onClick={() => setScope('mine')}
          className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors cursor-pointer ${
            scope === 'mine'
              ? 'bg-sky-50 border-sky-200 text-sky-600'
              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
          }`}
        >
          Mes alertes (/sos/me) • {myAlerts.length}
        </button>
      </div>

      {/* Horizontal Stacked Cards — Exact Screenshot 3 */}
      <div className="space-y-3">
        {items.map((alert, idx) => {
          const meta = getStatusMeta(alert.statut);
          const isOpen = alert.statut === 'ACTIVE' || alert.statut === 'EN_COURS';

          return (
            <div
              key={alert.id}
              className="bg-white rounded-2xl border border-slate-200/80 px-4 py-3.5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:border-emerald-200 hover:shadow-sm transition-all flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              {/* Left numbered badge + info */}
              <div className="flex items-center gap-4 min-w-0">
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 border border-slate-200/70 flex items-center justify-center text-rose-500">
                    <Siren className="w-4 h-4" />
                  </div>
                  <span className="text-[14px] font-bold text-slate-700 w-5 text-center">
                    {idx + 1}
                  </span>
                </div>

                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5 text-[13.5px] font-bold text-slate-900">
                    <span>Alerte #{alert.id}</span>
                    <span className="text-slate-400">→</span>
                    <span className="text-[#0284C7] truncate max-w-[460px]">
                      {alert.message || getCachedPlaceName(alert.latitude, alert.longitude)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 mt-1.5 text-[11.5px] text-slate-500">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-slate-400" />
                      {formatRelativeTime(alert.date)}
                    </span>

                    <span className="inline-flex items-center gap-1 text-[11.5px] font-medium text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                      {getCachedPlaceName(alert.latitude, alert.longitude)}
                    </span>

                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                    >
                      <ShieldCheck className="w-3 h-3" />
                      {meta.label}
                    </span>

                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Citoyen #{alert.userId}
                    </span>
                  </div>
                </div>
              </div>

              {/* Right date + Blue primary button + Soft Pink secondary button (Exact Screenshot 3!) */}
              <div className="flex items-center justify-end gap-2.5 shrink-0">
                <span className="inline-flex items-center gap-1.5 text-[11.5px] text-slate-400 font-medium mr-1">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateTime(alert.date)}
                </span>

                {isOpen ? (
                  <button
                    type="button"
                    onClick={() => onResolveAlert(alert.id)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-[12px] font-bold shadow-2xs transition-colors cursor-pointer"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Résoudre</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onInspectAlert(alert)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0284C7] hover:bg-[#0369A1] text-white text-[12px] font-bold shadow-2xs transition-colors cursor-pointer"
                  >
                    <MapPin className="w-3.5 h-3.5" />
                    <span>Détails</span>
                  </button>
                )}

                <button
                  type="button"
                  disabled={!isOpen}
                  onClick={() => onCancelAlert(alert.id)}
                  title={isOpen ? "Annuler l'alerte" : 'Déjà clôturée'}
                  className="p-2 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-35 border border-rose-200/80 text-rose-500 transition-colors cursor-pointer"
                >
                  <XCircle className="w-4 h-4" />
                </button>
              </div>
            </div>
          );
        })}

        {items.length === 0 && (
          <div className="bg-white rounded-2xl border border-slate-200/80 p-10 text-center text-slate-400 text-[13px]">
            Aucune entrée dans l&apos;historique pour ce filtre.
          </div>
        )}
      </div>
    </div>
  );
};
