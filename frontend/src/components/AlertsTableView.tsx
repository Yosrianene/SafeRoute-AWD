import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  Plus,
  RefreshCw,
  Search,
  Siren,
  XCircle,
} from 'lucide-react';
import type { SosAlert, SosStatus } from '../types/sos';
import {
  formatCoord,
  formatDateTime,
  getStatusMeta,
  guessAreaName,
} from '../utils/format';

interface AlertsTableViewProps {
  alerts: SosAlert[];
  globalSearch: string;
  onRefresh: () => void;
  onOpenTriggerModal: () => void;
  onInspectAlert: (alert: SosAlert) => void;
  onCancelAlert: (id: number) => Promise<void>;
  onResolveAlert: (id: number) => Promise<void>;
  loading: boolean;
}

export const AlertsTableView: React.FC<AlertsTableViewProps> = ({
  alerts,
  globalSearch,
  onRefresh,
  onOpenTriggerModal,
  onInspectAlert,
  onCancelAlert,
  onResolveAlert,
  loading,
}) => {
  const [localSearch, setLocalSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<SosStatus | 'ALL'>('ALL');

  const combinedSearch = (localSearch || globalSearch).trim().toLowerCase();

  const filtered = useMemo(() => {
    return alerts.filter((a) => {
      if (statusFilter !== 'ALL' && a.statut !== statusFilter) return false;
      if (!combinedSearch) return true;
      const area = guessAreaName(a.latitude, a.longitude).toLowerCase();
      return (
        String(a.id).includes(combinedSearch) ||
        (a.message || '').toLowerCase().includes(combinedSearch) ||
        a.statut.toLowerCase().includes(combinedSearch) ||
        area.includes(combinedSearch)
      );
    });
  }, [alerts, statusFilter, combinedSearch]);

  return (
    <div className="space-y-5">
      {/* Header Row — Exact Screenshot 1 "Mes Itinéraires Enregistrés" */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[21px] font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <span className="w-7 h-7 rounded-lg bg-rose-50 text-rose-500 inline-flex items-center justify-center">
              <Siren className="w-4 h-4" />
            </span>
            <span>Mes Alertes SOS Enregistrées</span>
          </h1>
          <p className="text-[12.5px] text-slate-500 mt-0.5">
            Consultez, suivez, mettez à jour et gérez vos alertes d&apos;urgence protégées par SafeRoute.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12.5px] font-semibold shadow-2xs transition-colors cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Actualiser</span>
          </button>

          <button
            type="button"
            onClick={onOpenTriggerModal}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12.5px] font-bold shadow-sm shadow-emerald-500/25 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Déclencher un SOS</span>
          </button>
        </div>
      </div>

      {/* Filter Toolbar — Exact Screenshot 1 */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-[290px]">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={localSearch}
              onChange={(e) => setLocalSearch(e.target.value)}
              placeholder="Rechercher par message, zone ou statut..."
              className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-xl text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/15"
            />
          </div>

          <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
            {(['ALL', 'ACTIVE', 'EN_COURS', 'RESOLUE', 'ANNULEE'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#ECFDF5] text-[#059669]'
                    : 'text-slate-500 hover:text-slate-800'
                }`}
              >
                {st === 'ALL' ? 'Tous' : st === 'EN_COURS' ? 'En cours' : st}
              </button>
            ))}
          </div>
        </div>

        <span className="self-start md:self-auto px-3 py-1.5 rounded-xl bg-[#ECFDF5] border border-[#D1FAE5] text-[#059669] text-[12px] font-bold">
          {filtered.length} alerte(s) disponible(s)
        </span>
      </div>

      {/* Crisp Table Card — Exact Screenshot 1 */}
      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">ID</th>
                <th className="py-3.5 px-4">Message d&apos;alerte</th>
                <th className="py-3.5 px-4">Zone / Départ</th>
                <th className="py-3.5 px-4">Coordonnées GPS</th>
                <th className="py-3.5 px-4">Citoyen</th>
                <th className="py-3.5 px-4">Date</th>
                <th className="py-3.5 px-4">Statut</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-[12.5px]">
              {filtered.map((alert) => {
                const meta = getStatusMeta(alert.statut);
                const isOpen = alert.statut === 'ACTIVE' || alert.statut === 'EN_COURS';

                return (
                  <tr key={alert.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-slate-400">#{alert.id}</td>
                    <td className="py-3.5 px-4 font-bold text-slate-800 max-w-[260px]">
                      <div className="truncate" title={alert.message}>
                        {alert.message || 'Alerte SOS sans message'}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-sky-500" />
                        {guessAreaName(alert.latitude, alert.longitude)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[11.5px] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5 text-slate-600">
                        <span className="w-2 h-2 rounded-full bg-rose-400" />
                        {formatCoord(alert.latitude)}, {formatCoord(alert.longitude)}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-lg bg-blue-50 text-blue-600 font-bold text-[11.5px]">
                        User #{alert.userId}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-500 whitespace-nowrap text-[12px]">
                      {formatDateTime(alert.date)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`} />
                        {meta.label}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onInspectAlert(alert)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[11.5px] font-bold shadow-2xs transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Voir &amp; Suivre</span>
                        </button>

                        {isOpen && (
                          <button
                            type="button"
                            onClick={() => onResolveAlert(alert.id)}
                            title="Résoudre l'alerte (ADMIN)"
                            className="p-1.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 transition-colors cursor-pointer"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                          </button>
                        )}

                        <button
                          type="button"
                          disabled={!isOpen}
                          onClick={() => onCancelAlert(alert.id)}
                          title={isOpen ? "Annuler l'alerte SOS" : 'Alerte déjà clôturée'}
                          className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 disabled:opacity-35 border border-rose-200/80 text-rose-500 transition-colors cursor-pointer"
                        >
                          <XCircle className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-slate-400 text-[13px]">
                    Aucune alerte SOS ne correspond à votre filtre.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
