import React, { useCallback, useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Info, WifiOff, X } from 'lucide-react';
import type {
  ActiveView,
  AdminUserOverview,
  AuthConfig,
  EmergencyContact,
  PortalMode,
  ServicesHealth,
  SosAlert,
  SosStatus,
} from './types/sos';
import {
  addEmergencyContact,
  ApiError,
  buildAdminOverviewFromData,
  cancelSosAlert,
  checkServicesHealth,
  deleteEmergencyContact,
  DEMO_ALERTS,
  DEMO_CONTACTS,
  getActiveAlerts,
  getAdminAllAlerts,
  getAdminUsersOverview,
  getEmergencyContacts,
  getMyAlerts,
  patchSosAlert,
  resolveSosAlert,
  triggerSosAlert,
  updateAlertLocation,
} from './services/api';
import { Sidebar } from './components/Sidebar';
import { TopHeader } from './components/TopHeader';
import { DashboardView } from './components/DashboardView';
import { AlertsTableView } from './components/AlertsTableView';
import { ContactsView } from './components/ContactsView';
import { HistoryAdminView } from './components/HistoryAdminView';
import { AdminPortalView } from './components/AdminPortalView';
import {
  AddContactModal,
  AlertDetailModal,
  SettingsAuthModal,
  TriggerSosModal,
} from './components/Modals';

interface ToastMessage {
  id: number;
  kind: 'success' | 'error' | 'info';
  text: string;
}

function readPortalFromUrl(): PortalMode {
  if (typeof window === 'undefined') return 'user';
  const path = window.location.pathname.toLowerCase();
  return path === '/admin' || path.startsWith('/admin/') || window.location.hash === '#/admin'
    ? 'admin'
    : 'user';
}

export default function App() {
  const [portal, setPortal] = useState<PortalMode>(readPortalFromUrl);
  const [activeView, setActiveView] = useState<ActiveView>('dashboard');
  const [globalSearch, setGlobalSearch] = useState('');

  useEffect(() => {
    const syncPortal = () => {
      setPortal(readPortalFromUrl());
    };
    window.addEventListener('popstate', syncPortal);
    window.addEventListener('hashchange', syncPortal);
    return () => {
      window.removeEventListener('popstate', syncPortal);
      window.removeEventListener('hashchange', syncPortal);
    };
  }, []);

  useEffect(() => {
    document.title =
      portal === 'admin'
        ? 'SafeRoute ADMIN — Supervision & Historiques'
        : 'SafeRoute PRO — Espace Citoyen SOS';
  }, [portal]);

  const [auth, setAuth] = useState<AuthConfig>({
    mode: 'demo',
    userId: 1,
    username: 'Imen',
    role: 'Citoyen',
    token: null,
    backendTarget: 'gateway',
  });

  const [myAlerts, setMyAlerts] = useState<SosAlert[]>([]);
  const [activeAlerts, setActiveAlerts] = useState<SosAlert[]>([]);
  const [adminAllAlerts, setAdminAllAlerts] = useState<SosAlert[]>([]);
  const [adminUsersOverview, setAdminUsersOverview] = useState<AdminUserOverview[]>([]);
  const [adminApiFallback, setAdminApiFallback] = useState(false);
  const [contacts, setContacts] = useState<EmergencyContact[]>([]);
  const [isDemoMode, setIsDemoMode] = useState(false);

  const [health, setHealth] = useState<ServicesHealth>({
    eureka: 'UNKNOWN',
    sosService: 'UNKNOWN',
    apiGateway: 'UNKNOWN',
    springBootVersion: '4.0.10',
  });

  const [selectedAlert, setSelectedAlert] = useState<SosAlert | null>(null);
  const [inspectAlert, setInspectAlert] = useState<SosAlert | null>(null);
  const [pickedCoords, setPickedCoords] = useState({ lat: 36.8065, lng: 10.1815 });

  const [triggerModalOpen, setTriggerModalOpen] = useState(false);
  const [addContactOpen, setAddContactOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const pushToast = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4800);
  }, []);

  const allAlerts = React.useMemo(() => {
    const map = new Map<number, SosAlert>();
    myAlerts.forEach((a) => map.set(a.id, a));
    activeAlerts.forEach((a) => map.set(a.id, a));
    adminAllAlerts.forEach((a) => map.set(a.id, a));
    return Array.from(map.values()).sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );
  }, [myAlerts, activeAlerts, adminAllAlerts]);

  const userAlerts = React.useMemo(
    () =>
      [...myAlerts].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [myAlerts]
  );

  const effectiveAdminOverview = React.useMemo(() => {
    if (!isDemoMode && !adminApiFallback && adminUsersOverview.length > 0) {
      return adminUsersOverview;
    }
    return buildAdminOverviewFromData(allAlerts, contacts);
  }, [isDemoMode, adminApiFallback, adminUsersOverview, allAlerts, contacts]);

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const h = await checkServicesHealth(auth);
      setHealth(h);

      const [mineRes, contactsRes, activeRes, adminUsersRes, adminAllRes] =
        await Promise.allSettled([
          getMyAlerts(auth),
          getEmergencyContacts(auth),
          getActiveAlerts(auth),
          getAdminUsersOverview(auth),
          getAdminAllAlerts(auth),
        ]);

      const mineOk = mineRes.status === 'fulfilled';
      const contactsOk = contactsRes.status === 'fulfilled';
      const activeOk = activeRes.status === 'fulfilled';
      const adminUsersOk = adminUsersRes.status === 'fulfilled';
      const adminAllOk = adminAllRes.status === 'fulfilled';

      if (!mineOk && !contactsOk && !activeOk && !adminUsersOk) {
        setIsDemoMode(true);
        setAdminApiFallback(false);
        setMyAlerts((prev) => (prev.length > 0 ? prev : DEMO_ALERTS.filter((a) => a.userId === auth.userId)));
        setActiveAlerts((prev) =>
          prev.length > 0
            ? prev
            : DEMO_ALERTS.filter((a) => a.statut === 'ACTIVE' || a.statut === 'EN_COURS')
        );
        setAdminAllAlerts((prev) => (prev.length > 0 ? prev : DEMO_ALERTS));
        setContacts((prev) => (prev.length > 0 ? prev : DEMO_CONTACTS));
      } else {
        setIsDemoMode(false);
        if (mineOk) setMyAlerts(mineRes.value);
        if (contactsOk) setContacts(contactsRes.value);
        if (activeOk) {
          setActiveAlerts(activeRes.value);
        } else if (mineOk) {
          setActiveAlerts(
            mineRes.value.filter((a) => a.statut === 'ACTIVE' || a.statut === 'EN_COURS')
          );
        }
        if (adminUsersOk) {
          setAdminUsersOverview(adminUsersRes.value);
          setAdminApiFallback(false);
        } else {
          setAdminApiFallback(true);
        }
        if (adminAllOk) {
          setAdminAllAlerts(adminAllRes.value);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [auth]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  // ==================== SOS ACTIONS ====================

  const handleTriggerSos = async (data: {
    latitude: number;
    longitude: number;
    message: string;
  }) => {
    setSubmitting(true);
    try {
      if (isDemoMode) {
        const nextId = Math.max(0, ...allAlerts.map((a) => a.id)) + 1;
        const created: SosAlert = {
          id: nextId,
          userId: auth.userId,
          latitude: data.latitude,
          longitude: data.longitude,
          message: data.message,
          statut: 'ACTIVE',
          date: new Date().toISOString(),
        };
        setMyAlerts((prev) => [created, ...prev]);
        setActiveAlerts((prev) => [created, ...prev]);
        setAdminAllAlerts((prev) => [created, ...prev]);
        setSelectedAlert(created);
        pushToast('success', `Alerte SOS #${created.id} créée (Mode Démo).`);
        return;
      }

      const created = await triggerSosAlert(
        {
          userId: auth.userId,
          latitude: data.latitude,
          longitude: data.longitude,
          message: data.message,
        },
        auth
      );
      setSelectedAlert(created);
      pushToast('success', `Alerte SOS #${created.id} déclenchée avec succès !`);
      await loadAllData();
    } catch (err) {
      pushToast(
        'error',
        err instanceof ApiError ? err.message : "Erreur lors de l'envoi de l'alerte SOS."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleUpdateLocation = async (id: number, latitude: number, longitude: number) => {
    setSubmitting(true);
    try {
      if (isDemoMode) {
        const updateList = (list: SosAlert[]) =>
          list.map((a) => (a.id === id ? { ...a, latitude, longitude } : a));
        setMyAlerts(updateList);
        setActiveAlerts(updateList);
        pushToast('success', `Lieu de l'alerte #${id} mis à jour.`);
        return;
      }
      const updated = await updateAlertLocation(id, { latitude, longitude }, auth);
      setSelectedAlert(updated);
      pushToast('success', `Lieu de l'alerte #${id} mis à jour.`);
      await loadAllData();
    } catch (err) {
      pushToast(
        'error',
        err instanceof ApiError ? err.message : 'Impossible de mettre à jour la position.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handlePatchAlert = async (
    id: number,
    data: { latitude?: number; longitude?: number; message?: string; statut?: SosStatus }
  ) => {
    setSubmitting(true);
    try {
      if (isDemoMode) {
        const patchList = (list: SosAlert[]) =>
          list.map((a) => (a.id === id ? { ...a, ...data } : a));
        setMyAlerts(patchList);
        setActiveAlerts((prev) =>
          patchList(prev).filter((a) => a.statut === 'ACTIVE' || a.statut === 'EN_COURS')
        );
        pushToast('success', `Alerte #${id} modifiée.`);
        return;
      }
      const updated = await patchSosAlert(id, data, auth);
      setSelectedAlert(updated);
      pushToast('success', `Alerte #${id} mise à jour.`);
      await loadAllData();
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Erreur lors de la modification.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelAlert = async (id: number) => {
    setSubmitting(true);
    try {
      if (isDemoMode) {
        setMyAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, statut: 'ANNULEE' } : a))
        );
        setAdminAllAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, statut: 'ANNULEE' } : a))
        );
        setActiveAlerts((prev) => prev.filter((a) => a.id !== id));
        pushToast('info', `Alerte #${id} annulée.`);
        return;
      }
      await cancelSosAlert(id, auth);
      pushToast('info', `Alerte #${id} marquée comme ANNULÉE.`);
      await loadAllData();
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : "Impossible d'annuler l'alerte.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResolveAlert = async (id: number) => {
    setSubmitting(true);
    try {
      if (isDemoMode) {
        setMyAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, statut: 'RESOLUE' } : a))
        );
        setAdminAllAlerts((prev) =>
          prev.map((a) => (a.id === id ? { ...a, statut: 'RESOLUE' } : a))
        );
        setActiveAlerts((prev) => prev.filter((a) => a.id !== id));
        pushToast('success', `Alerte #${id} résolue.`);
        return;
      }
      await resolveSosAlert(id, auth);
      pushToast('success', `Alerte #${id} marquée comme RÉSOLUE.`);
      await loadAllData();
    } catch (err) {
      pushToast(
        'error',
        err instanceof ApiError ? err.message : 'Action réservée au rôle ADMIN ou alerte clôturée.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  // ==================== CONTACTS ACTIONS ====================

  const handleAddContact = async (data: { nom: string; telephone: string; relation: string }) => {
    setSubmitting(true);
    try {
      if (isDemoMode) {
        const nextId = Math.max(0, ...contacts.map((c) => c.id)) + 1;
        setContacts((prev) => [...prev, { id: nextId, userId: auth.userId, ...data }]);
        pushToast('success', `Contact "${data.nom}" ajouté.`);
        return;
      }
      const created = await addEmergencyContact({ userId: auth.userId, ...data }, auth);
      pushToast('success', `Contact "${created.nom}" ajouté.`);
      await loadAllData();
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : "Impossible d'ajouter le contact.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteContact = async (id: number) => {
    setSubmitting(true);
    try {
      if (isDemoMode) {
        setContacts((prev) => prev.filter((c) => c.id !== id));
        pushToast('info', `Contact #${id} supprimé.`);
        return;
      }
      await deleteEmergencyContact(id, auth);
      pushToast('info', `Contact #${id} supprimé.`);
      await loadAllData();
    } catch (err) {
      pushToast('error', err instanceof ApiError ? err.message : 'Erreur lors de la suppression.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleNotifyContact = (contact: EmergencyContact) => {
    pushToast('success', `Alerte envoyée à ${contact.nom} (${contact.telephone}).`);
  };

  return (
    <>
      {portal === 'admin' ? (
        <AdminPortalView
          usersOverview={effectiveAdminOverview}
          allAlerts={allAlerts}
          auth={auth}
          health={health}
          isDemoMode={isDemoMode}
          adminApiFallback={adminApiFallback}
          loading={loading}
          onRefresh={loadAllData}
          onOpenSettings={() => setSettingsOpen(true)}
          onInspectAlert={setInspectAlert}
          onResolveAlert={handleResolveAlert}
          onCancelAlert={handleCancelAlert}
        />
      ) : (
        <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
          <Sidebar
            activeView={activeView}
            onSelectView={setActiveView}
            alertsCount={userAlerts.length}
            contactsCount={contacts.length}
            historyCount={userAlerts.length}
            health={health}
            auth={auth}
            onQuickSosModal={() => setTriggerModalOpen(true)}
            onOpenSettings={() => setSettingsOpen(true)}
          />

          <div className="flex-1 min-w-0 flex flex-col">
            <TopHeader
              searchQuery={globalSearch}
              onSearchChange={setGlobalSearch}
              health={health}
              isDemoMode={isDemoMode}
              auth={auth}
              onOpenSettings={() => setSettingsOpen(true)}
            />

            {isDemoMode && (
              <div className="mx-6 mt-4 px-4 py-2.5 rounded-xl bg-amber-50 border border-amber-200/80 flex flex-wrap items-center justify-between gap-2 text-[12px] text-amber-800">
                <span className="flex items-center gap-2 font-medium">
                  <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Backend non détecté — <strong>Mode Démo</strong> actif. Lancez{' '}
                    <code className="font-mono">start-all.bat</code> pour connecter Spring Boot.
                  </span>
                </span>
                <button
                  type="button"
                  onClick={loadAllData}
                  className="px-3 py-1 rounded-lg bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11.5px] cursor-pointer"
                >
                  Reconnecter
                </button>
              </div>
            )}

            <main className="flex-1 px-6 pt-6 pb-10 max-w-[1600px] w-full mx-auto">
              {activeView === 'dashboard' && (
                <DashboardView
                  alerts={userAlerts}
                  activeAlerts={userAlerts.filter(
                    (a) => a.statut === 'ACTIVE' || a.statut === 'EN_COURS'
                  )}
                  contacts={contacts}
                  auth={auth}
                  selectedAlert={selectedAlert}
                  pickedCoords={pickedCoords}
                  onSelectAlert={setSelectedAlert}
                  onPickCoords={(lat, lng) => setPickedCoords({ lat, lng })}
                  onTriggerSos={handleTriggerSos}
                  onUpdateActiveLocation={handleUpdateLocation}
                  onNavigate={setActiveView}
                  onInspectAlert={setInspectAlert}
                  onOpenAddContact={() => setAddContactOpen(true)}
                  submitting={submitting}
                />
              )}

              {activeView === 'alerts' && (
                <AlertsTableView
                  alerts={userAlerts}
                  globalSearch={globalSearch}
                  onRefresh={loadAllData}
                  onOpenTriggerModal={() => setTriggerModalOpen(true)}
                  onInspectAlert={setInspectAlert}
                  onCancelAlert={handleCancelAlert}
                  loading={loading}
                />
              )}

              {activeView === 'contacts' && (
                <ContactsView
                  contacts={contacts}
                  globalSearch={globalSearch}
                  onOpenAddModal={() => setAddContactOpen(true)}
                  onDeleteContact={handleDeleteContact}
                  onTestNotifyContact={handleNotifyContact}
                />
              )}

              {activeView === 'history' && (
                <HistoryAdminView
                  myAlerts={userAlerts}
                  globalSearch={globalSearch}
                  onBackToMap={() => setActiveView('dashboard')}
                  onInspectAlert={setInspectAlert}
                  onCancelAlert={handleCancelAlert}
                />
              )}
            </main>
          </div>
        </div>
      )}

      {/* Modals */}
      <TriggerSosModal
        open={triggerModalOpen}
        initialCoords={pickedCoords}
        onClose={() => setTriggerModalOpen(false)}
        onSubmit={handleTriggerSos}
        submitting={submitting}
      />

      <AlertDetailModal
        alert={inspectAlert}
        onClose={() => setInspectAlert(null)}
        onUpdateLocation={handleUpdateLocation}
        onPatchAlert={handlePatchAlert}
        onCancel={handleCancelAlert}
        onResolve={handleResolveAlert}
        submitting={submitting}
      />

      <AddContactModal
        open={addContactOpen}
        onClose={() => setAddContactOpen(false)}
        onSubmit={handleAddContact}
        submitting={submitting}
      />

      <SettingsAuthModal
        open={settingsOpen}
        auth={auth}
        health={health}
        onClose={() => setSettingsOpen(false)}
        onUpdateAuth={setAuth}
        onRefreshAll={loadAllData}
      />

      {/* Toast Notifications */}
      <div className="fixed bottom-5 right-5 z-[1300] space-y-2 max-w-sm w-full pointer-events-none">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-2xl shadow-lg border text-[12.5px] font-medium bg-white ${
              t.kind === 'success'
                ? 'border-emerald-200 text-emerald-800'
                : t.kind === 'error'
                ? 'border-rose-200 text-rose-700'
                : 'border-sky-200 text-sky-800'
            }`}
          >
            {t.kind === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
            ) : t.kind === 'error' ? (
              <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
            ) : (
              <Info className="w-4 h-4 text-sky-500 shrink-0 mt-0.5" />
            )}
            <span className="flex-1 leading-snug">{t.text}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-slate-400 hover:text-slate-600 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </>
  );
}
