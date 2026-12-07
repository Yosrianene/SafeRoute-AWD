import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  Shield,
  ShieldAlert,
  Siren,
  Star,
  Users,
  XCircle,
} from 'lucide-react';
import type {
  AdminTab,
  AdminUserOverview,
  AuthConfig,
  ServicesHealth,
  SosAlert,
  SosStatus,
} from '../types/sos';
import { formatDateTime, formatRelativeTime, getStatusMeta } from '../utils/format';
import { getCachedPlaceName } from '../utils/geocoding';

interface AdminPortalViewProps {
  usersOverview: AdminUserOverview[];
  allAlerts: SosAlert[];
  auth: AuthConfig;
  health: ServicesHealth;
  isDemoMode: boolean;
  adminApiFallback: boolean;
  loading: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
  onInspectAlert: (alert: SosAlert) => void;
  onResolveAlert: (id: number) => Promise<void>;
  onCancelAlert: (id: number) => Promise<void>;
}

export const AdminPortalView: React.FC<AdminPortalViewProps> = ({
  usersOverview,
  allAlerts,
  auth,
  health,
  isDemoMode,
  adminApiFallback,
  loading,
  onRefresh,
  onOpenSettings,
  onInspectAlert,
  onResolveAlert,
  onCancelAlert,
}) => {
  const [activeTab, setActiveTab] = useState<AdminTab>('users');
  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState<'all' | 'active' | 'no-contacts'>('all');
  const [statusFilter, setStatusFilter] = useState<SosStatus | 'ALL'>('ALL');
  const [selectedUserFilter, setSelectedUserFilter] = useState<number | 'ALL'>('ALL');
  const [selectedUserId, setSelectedUserId] = useState<number | null>(
    usersOverview[0]?.userId ?? null
  );

  useEffect(() => {
    if (usersOverview.length === 0) {
      setSelectedUserId(null);
      return;
    }
    const stillExists = usersOverview.some((u) => u.userId === selectedUserId);
    if (!stillExists) {
      setSelectedUserId(usersOverview[0].userId);
    }
  }, [usersOverview, selectedUserId]);

  const stats = useMemo(() => {
    const totalUsers = usersOverview.length;
    const totalContacts = usersOverview.reduce((sum, u) => sum + u.contactsCount, 0);
    const usersWithoutContacts = usersOverview.filter((u) => u.contactsCount === 0).length;
    const totalAlerts = allAlerts.length;
    const openAlerts = allAlerts.filter(
      (a) => a.statut === 'ACTIVE' || a.statut === 'EN_COURS'
    ).length;
    return { totalUsers, totalContacts, usersWithoutContacts, totalAlerts, openAlerts };
  }, [usersOverview, allAlerts]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return usersOverview.filter((u) => {
      if (userFilter === 'active' && u.activeAlerts === 0) return false;
      if (userFilter === 'no-contacts' && u.contactsCount > 0) return false;
      if (!q) return true;
      const idMatch =
        String(u.userId).includes(q) || `citoyen #${u.userId}`.includes(q) || `user #${u.userId}`.includes(q);
      const alertMatch = u.alerts.some(
        (a) =>
          (a.message || '').toLowerCase().includes(q) ||
          getCachedPlaceName(a.latitude, a.longitude).toLowerCase().includes(q)
      );
      return idMatch || alertMatch;
    });
  }, [usersOverview, userFilter, search]);

  const selectedUser = useMemo(
    () =>
      filteredUsers.find((u) => u.userId === selectedUserId) ||
      usersOverview.find((u) => u.userId === selectedUserId) ||
      filteredUsers[0] ||
      null,
    [filteredUsers, usersOverview, selectedUserId]
  );

  const filteredAllAlerts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allAlerts.filter((a) => {
      if (statusFilter !== 'ALL' && a.statut !== statusFilter) return false;
      if (selectedUserFilter !== 'ALL' && a.userId !== selectedUserFilter) return false;
      if (!q) return true;
      const area = getCachedPlaceName(a.latitude, a.longitude).toLowerCase();
      return (
        String(a.id).includes(q) ||
        String(a.userId).includes(q) ||
        (a.message || '').toLowerCase().includes(q) ||
        area.includes(q) ||
        a.statut.toLowerCase().includes(q)
      );
    });
  }, [allAlerts, statusFilter, selectedUserFilter, search]);

  const isOnline = health.sosService === 'UP' || !isDemoMode;

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      {/* Dedicated Admin Sidebar */}
      <aside className="w-[244px] shrink-0 bg-slate-900 text-slate-100 flex flex-col justify-between min-h-screen sticky top-0 h-screen select-none z-20">
        <div>
          {/* Admin Brand Header */}
          <div className="px-4 pt-5 pb-5 flex items-center gap-3 border-b border-slate-800">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center text-white shadow-lg shadow-indigo-500/30 shrink-0">
              <Shield className="w-5 h-5 stroke-[2.3]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-1.5">
                <span className="font-extrabold text-[16px] tracking-tight text-white">
                  SafeRoute
                </span>
                <span className="px-1.5 py-[2px] rounded-full bg-indigo-500 text-white text-[9px] font-bold tracking-wider uppercase">
                  ADMIN
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-medium truncate">
                Supervision &amp; Historiques
              </p>
            </div>
          </div>

          {/* Admin Navigation */}
          <nav className="px-3 pt-4 space-y-1.5">
            <div className="px-3 mb-2 text-[10px] font-bold tracking-wider text-slate-500 uppercase">
              Console Administration
            </div>

            <button
              type="button"
              onClick={() => setActiveTab('users')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                activeTab === 'users'
                  ? 'bg-indigo-600 text-white font-semibold shadow-sm shadow-indigo-900/40'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white font-medium'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Users className="w-[17px] h-[17px]" />
                <span className="truncate">Utilisateurs &amp; Contacts</span>
              </span>
              <span className="min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-bold inline-flex items-center justify-center bg-white/15 text-white">
                {stats.totalUsers}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('alerts')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[13px] transition-all cursor-pointer ${
                activeTab === 'alerts'
                  ? 'bg-indigo-600 text-white font-semibold shadow-sm shadow-indigo-900/40'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white font-medium'
              }`}
            >
              <span className="flex items-center gap-2.5 truncate">
                <Siren className="w-[17px] h-[17px]" />
                <span className="truncate">Toutes les Alertes</span>
              </span>
              <span className="min-w-[20px] h-[20px] px-1.5 rounded-full text-[10px] font-bold inline-flex items-center justify-center bg-rose-500 text-white">
                {stats.totalAlerts}
              </span>
            </button>
          </nav>
        </div>

        {/* Bottom Status & Admin Profile */}
        <div className="p-3 space-y-3 border-t border-slate-800">
          <div className="rounded-xl bg-slate-800/80 border border-slate-700/80 p-3 space-y-1.5 text-[11px]">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">MS4 SoS Service</span>
              <span className={isOnline ? 'text-emerald-400 font-bold' : 'text-amber-400 font-bold'}>
                {isOnline ? '● En ligne' : '○ Démo'}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-400">SOS Actifs</span>
              <span className="text-rose-400 font-bold">{stats.openAlerts}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenSettings}
            className="w-full flex items-center gap-2.5 px-2 py-1.5 rounded-xl hover:bg-slate-800 transition-colors text-left cursor-pointer"
          >
            <div className="w-9 h-9 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
              AD
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[12.5px] font-bold text-white truncate">
                {auth.role === 'Administrateur' ? auth.username : 'Administrateur'}
              </p>
              <p className="text-[11px] text-slate-400 truncate">
                Console Admin • {auth.token ? 'JWT' : 'Local'}
              </p>
            </div>
          </button>
        </div>
      </aside>

      {/* Main Admin Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-10 bg-white/95 backdrop-blur-md border-b border-slate-200/80 px-6 h-[60px] flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-[400px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un utilisateur (#ID), un message ou un lieu..."
              className="w-full pl-9 pr-4 py-2 bg-[#F8FAFC] border border-slate-200/90 rounded-xl text-[12.5px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-400"
            />
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onRefresh}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-[12px] font-semibold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Actualiser</span>
            </button>
          </div>
        </header>

        {adminApiFallback && !isDemoMode && (
          <div className="mx-6 mt-4 px-4 py-2.5 rounded-xl bg-indigo-50 border border-indigo-200 text-[12px] text-indigo-800 flex items-center justify-between gap-3">
            <span className="flex items-center gap-2 font-medium">
              <AlertTriangle className="w-4 h-4 text-indigo-600 shrink-0" />
              <span>
                Redémarrez <strong>start-all.bat</strong> (ou <code>start-sos-postgres.bat</code>) pour activer
                l&apos;endpoint Admin complet <code>/sos/admin/users-overview</code> (historique &amp; contacts de tous les utilisateurs).
              </span>
            </span>
            <button
              type="button"
              onClick={onRefresh}
              className="px-3 py-1 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-[11.5px] cursor-pointer shrink-0"
            >
              Réessayer
            </button>
          </div>
        )}

        <main className="flex-1 px-6 pt-6 pb-10 max-w-[1600px] w-full mx-auto space-y-6">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h1 className="text-[22px] font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <ShieldAlert className="w-6 h-6 text-indigo-600" />
                <span>
                  {activeTab === 'users'
                    ? 'Administration — Historique & Contacts par Utilisateur'
                    : 'Administration — Supervision Globale des Alertes SOS'}
                </span>
              </h1>
              <p className="text-[13px] text-slate-500 mt-0.5">
                {activeTab === 'users'
                  ? 'Consultez pour chaque citoyen son historique complet d’alertes SOS et le nombre de contacts d’urgence enregistrés.'
                  : 'Suivez et traitez toutes les alertes SOS déclenchées par l’ensemble des utilisateurs.'}
              </p>
            </div>
          </div>

          {/* 4 Admin KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-indigo-50 border border-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-500">Utilisateurs suivis</p>
                <p className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
                  {stats.totalUsers}
                </p>
                <p className="text-[11px] font-semibold text-indigo-600 mt-0.5">
                  Profils actifs en base
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500 shrink-0">
                <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-500">Total Contacts d&apos;Urgence</p>
                <p className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
                  {stats.totalContacts}
                </p>
                <p className="text-[11px] font-semibold text-amber-600 mt-0.5">
                  {stats.usersWithoutContacts > 0
                    ? `${stats.usersWithoutContacts} utilisateur(s) sans contact`
                    : 'Tous ont au moins 1 contact'}
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-600 shrink-0">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-500">Total Alertes (Historique)</p>
                <p className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
                  {stats.totalAlerts}
                </p>
                <p className="text-[11px] font-semibold text-sky-600 mt-0.5">
                  Tous utilisateurs confondus
                </p>
              </div>
            </div>

            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0">
                <Siren className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11.5px] font-medium text-slate-500">Urgences Ouvertes</p>
                <p className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
                  {stats.openAlerts}
                </p>
                <p className="text-[11px] font-semibold text-rose-600 mt-0.5">
                  ACTIVE / EN COURS
                </p>
              </div>
            </div>
          </div>

          {/* TAB 1: USERS OVERVIEW (Per-user history + Contact counts) */}
          {activeTab === 'users' && (
            <div className="space-y-5">
              {/* Filter Bar */}
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'all' as const, label: `Tous les utilisateurs (${usersOverview.length})` },
                    {
                      id: 'active' as const,
                      label: `Avec SOS actif (${usersOverview.filter((u) => u.activeAlerts > 0).length})`,
                    },
                    {
                      id: 'no-contacts' as const,
                      label: `Sans contact d'urgence (${stats.usersWithoutContacts})`,
                    },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setUserFilter(tab.id)}
                      className={`px-3.5 py-1.5 rounded-xl text-[12px] font-semibold border transition-colors cursor-pointer ${
                        userFilter === tab.id
                          ? 'bg-indigo-50 border-indigo-200 text-indigo-700'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Users Summary Table */}
              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-3.5 px-4">Utilisateur</th>
                        <th className="py-3.5 px-4">Contacts d&apos;Urgence</th>
                        <th className="py-3.5 px-4">Total Alertes</th>
                        <th className="py-3.5 px-4">Répartition Statuts</th>
                        <th className="py-3.5 px-4">Dernière Alerte</th>
                        <th className="py-3.5 px-4 text-right">Détails</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[12.5px]">
                      {filteredUsers.map((u) => {
                        const isSelected = selectedUser?.userId === u.userId;
                        return (
                          <tr
                            key={u.userId}
                            onClick={() => setSelectedUserId(u.userId)}
                            className={`transition-colors cursor-pointer ${
                              isSelected ? 'bg-indigo-50/60' : 'hover:bg-slate-50/70'
                            }`}
                          >
                            <td className="py-3.5 px-4">
                              <div className="flex items-center gap-3">
                                <div
                                  className={`w-9 h-9 rounded-xl font-extrabold text-[12px] flex items-center justify-center shrink-0 ${
                                    isSelected
                                      ? 'bg-indigo-600 text-white'
                                      : 'bg-slate-100 text-slate-700'
                                  }`}
                                >
                                  #{u.userId}
                                </div>
                                <div>
                                  <div className="font-bold text-slate-900">
                                    Citoyen #{u.userId}
                                  </div>
                                  <div className="text-[11px] text-slate-400">
                                    ID Utilisateur : {u.userId}
                                  </div>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-bold ${
                                  u.contactsCount > 0
                                    ? 'bg-emerald-50 border border-emerald-200 text-emerald-700'
                                    : 'bg-rose-50 border border-rose-200 text-rose-600'
                                }`}
                              >
                                <Phone className="w-3 h-3" />
                                {u.contactsCount}{' '}
                                {u.contactsCount > 1 ? 'contacts' : 'contact'}
                              </span>
                            </td>

                            <td className="py-3.5 px-4 font-extrabold text-slate-800">
                              {u.totalAlerts} alerte(s)
                            </td>

                            <td className="py-3.5 px-4">
                              <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
                                {u.activeAlerts > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-600 border border-rose-200">
                                    {u.activeAlerts} active(s)
                                  </span>
                                )}
                                {u.resolvedAlerts > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                    {u.resolvedAlerts} résolue(s)
                                  </span>
                                )}
                                {u.cancelledAlerts > 0 && (
                                  <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
                                    {u.cancelledAlerts} annulée(s)
                                  </span>
                                )}
                                {u.totalAlerts === 0 && (
                                  <span className="text-slate-400 font-medium">Aucune alerte</span>
                                )}
                              </div>
                            </td>

                            <td className="py-3.5 px-4 text-slate-500 text-[12px] whitespace-nowrap">
                              {u.lastAlertDate ? (
                                <div>
                                  <div className="font-semibold text-slate-700">
                                    {formatRelativeTime(u.lastAlertDate)}
                                  </div>
                                  <div className="text-[10.5px] text-slate-400">
                                    {formatDateTime(u.lastAlertDate)}
                                  </div>
                                </div>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </td>

                            <td className="py-3.5 px-4 text-right whitespace-nowrap">
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedUserId(u.userId);
                                }}
                                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-[11.5px] font-bold transition-colors cursor-pointer ${
                                  isSelected
                                    ? 'bg-indigo-600 text-white'
                                    : 'bg-slate-100 hover:bg-indigo-50 text-slate-700 hover:text-indigo-700'
                                }`}
                              >
                                <Eye className="w-3.5 h-3.5" />
                                <span>{isSelected ? 'Affiché' : 'Voir historique'}</span>
                              </button>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredUsers.length === 0 && (
                        <tr>
                          <td colSpan={6} className="py-10 text-center text-slate-400 text-[13px]">
                            Aucun utilisateur ne correspond à votre recherche.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Selected User Detailed View: Complete Alert History (contacts count only, no personal contact info) */}
              {selectedUser && (
                <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-[15px] font-extrabold text-slate-900 flex items-center gap-2">
                        <Clock className="w-4 h-4 text-indigo-600" />
                        <span>Historique SOS de Citoyen #{selectedUser.userId}</span>
                      </h2>
                      <p className="text-[11.5px] text-slate-400 mt-0.5">
                        Toutes les alertes déclenchées par cet utilisateur (du plus récent au plus ancien)
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                          selectedUser.contactsCount > 0
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-rose-50 text-rose-600 border border-rose-200'
                        }`}
                      >
                        <Phone className="w-3 h-3" />
                        {selectedUser.contactsCount}{' '}
                        {selectedUser.contactsCount > 1 ? 'contacts enregistrés' : 'contact enregistré'}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-bold">
                        {selectedUser.totalAlerts} alerte(s)
                      </span>
                    </div>
                  </div>

                  <div className="space-y-2.5">
                    {selectedUser.alerts.map((alert) => {
                      const meta = getStatusMeta(alert.statut);
                      const isOpen = alert.statut === 'ACTIVE' || alert.statut === 'EN_COURS';

                      return (
                        <div
                          key={alert.id}
                          className="p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/75 hover:border-indigo-200 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                        >
                          <div className="min-w-0 space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-[13px] font-extrabold text-slate-900">
                                Alerte #{alert.id}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10.5px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                              >
                                <span className={`w-1.5 h-1.5 rounded-full ${meta.dotColor}`} />
                                {meta.label}
                              </span>
                              <span className="text-[11px] text-slate-400 inline-flex items-center gap-1">
                                <Calendar className="w-3 h-3" />
                                {formatDateTime(alert.date)} ({formatRelativeTime(alert.date)})
                              </span>
                            </div>

                            <p className="text-[12.5px] font-medium text-slate-700">
                              {alert.message || 'Alerte SOS sans message'}
                            </p>

                            <div className="text-[11.5px] text-slate-500 inline-flex items-center gap-1.5">
                              <MapPin className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                              <span>{getCachedPlaceName(alert.latitude, alert.longitude)}</span>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => onInspectAlert(alert)}
                              className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 text-slate-700 text-[11.5px] font-bold cursor-pointer"
                            >
                              Détails
                            </button>

                            {isOpen && (
                              <button
                                type="button"
                                onClick={() => onResolveAlert(alert.id)}
                                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11.5px] font-bold cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Résoudre</span>
                              </button>
                            )}

                            {isOpen && (
                              <button
                                type="button"
                                onClick={() => onCancelAlert(alert.id)}
                                title="Annuler l'alerte"
                                className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-500 cursor-pointer"
                              >
                                <XCircle className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {selectedUser.alerts.length === 0 && (
                      <div className="p-8 text-center text-slate-400 text-[12.5px]">
                        Aucune alerte SOS enregistrée pour Citoyen #{selectedUser.userId}.
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ALL ALERTS SUPERVISION */}
          {activeTab === 'alerts' && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex items-center gap-1 bg-white border border-slate-200 rounded-xl p-1">
                    {(['ALL', 'ACTIVE', 'EN_COURS', 'RESOLUE', 'ANNULEE'] as const).map((st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setStatusFilter(st)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                          statusFilter === st
                            ? 'bg-indigo-50 text-indigo-700'
                            : 'text-slate-500 hover:text-slate-800'
                        }`}
                      >
                        {st === 'ALL' ? 'Tous' : st === 'EN_COURS' ? 'En cours' : st}
                      </button>
                    ))}
                  </div>

                  <select
                    value={selectedUserFilter}
                    onChange={(e) =>
                      setSelectedUserFilter(
                        e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                      )
                    }
                    className="px-3 py-2 bg-white border border-slate-200 rounded-xl text-[12px] font-semibold text-slate-700 cursor-pointer"
                  >
                    <option value="ALL">Tous les utilisateurs</option>
                    {usersOverview.map((u) => (
                      <option key={u.userId} value={u.userId}>
                        Citoyen #{u.userId} ({u.totalAlerts} alertes • {u.contactsCount} contacts)
                      </option>
                    ))}
                  </select>
                </div>

                <span className="px-3 py-1.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-700 text-[12px] font-bold">
                  {filteredAllAlerts.length} alerte(s)
                </span>
              </div>

              <div className="bg-white rounded-2xl border border-slate-200/80 shadow-[0_1px_3px_rgba(15,23,42,0.04)] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/70 text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                        <th className="py-3.5 px-4">ID</th>
                        <th className="py-3.5 px-4">Citoyen</th>
                        <th className="py-3.5 px-4">Contacts</th>
                        <th className="py-3.5 px-4">Message</th>
                        <th className="py-3.5 px-4">Lieu</th>
                        <th className="py-3.5 px-4">Date</th>
                        <th className="py-3.5 px-4">Statut</th>
                        <th className="py-3.5 px-4 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-[12.5px]">
                      {filteredAllAlerts.map((alert) => {
                        const meta = getStatusMeta(alert.statut);
                        const isOpen = alert.statut === 'ACTIVE' || alert.statut === 'EN_COURS';
                        const userInfo = usersOverview.find((u) => u.userId === alert.userId);
                        const cCount = userInfo?.contactsCount ?? 0;

                        return (
                          <tr key={alert.id} className="hover:bg-slate-50/70 transition-colors">
                            <td className="py-3.5 px-4 font-bold text-slate-400">#{alert.id}</td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => {
                                  setSelectedUserId(alert.userId);
                                  setActiveTab('users');
                                }}
                                className="px-2.5 py-1 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 font-bold text-[11.5px] cursor-pointer"
                              >
                                Citoyen #{alert.userId}
                              </button>
                            </td>
                            <td className="py-3.5 px-4 whitespace-nowrap">
                              <span
                                className={`text-[11.5px] font-bold ${
                                  cCount > 0 ? 'text-emerald-600' : 'text-rose-500'
                                }`}
                              >
                                {cCount} contact(s)
                              </span>
                            </td>
                            <td className="py-3.5 px-4 font-semibold text-slate-800 max-w-[260px]">
                              <div className="truncate" title={alert.message}>
                                {alert.message || 'Alerte SOS'}
                              </div>
                            </td>
                            <td className="py-3.5 px-4 text-slate-600 whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                                {getCachedPlaceName(alert.latitude, alert.longitude)}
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
                                  className="px-2.5 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11.5px] font-bold cursor-pointer"
                                >
                                  Voir
                                </button>
                                {isOpen && (
                                  <button
                                    type="button"
                                    onClick={() => onResolveAlert(alert.id)}
                                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-[11.5px] font-bold cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-3.5 h-3.5" />
                                    <span>Résoudre</span>
                                  </button>
                                )}
                                {isOpen && (
                                  <button
                                    type="button"
                                    onClick={() => onCancelAlert(alert.id)}
                                    className="p-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-500 cursor-pointer"
                                  >
                                    <XCircle className="w-4 h-4" />
                                  </button>
                                )}
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {filteredAllAlerts.length === 0 && (
                        <tr>
                          <td colSpan={8} className="py-10 text-center text-slate-400 text-[13px]">
                            Aucune alerte trouvée.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};
