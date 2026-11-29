import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crosshair,
  KeyRound,
  LogOut,
  MapPin,
  Navigation,
  Save,
  Server,
  ShieldCheck,
  Siren,
  UserPlus,
  X,
  XCircle,
} from 'lucide-react';
import type {
  AuthConfig,
  BackendTarget,
  ServicesHealth,
  SosAlert,
  SosStatus,
} from '../types/sos';
import { formatDateTime, getStatusMeta, TUNISIA_PRESETS } from '../utils/format';

// ==================== TRIGGER SOS MODAL ====================

interface TriggerSosModalProps {
  open: boolean;
  initialCoords: { lat: number; lng: number };
  onClose: () => void;
  onSubmit: (data: {
    latitude: number;
    longitude: number;
    message: string;
    useEmergencyAlias: boolean;
    playVoice: boolean;
  }) => Promise<void>;
  submitting: boolean;
}

export const TriggerSosModal: React.FC<TriggerSosModalProps> = ({
  open,
  initialCoords,
  onClose,
  onSubmit,
  submitting,
}) => {
  const [lat, setLat] = useState(initialCoords.lat);
  const [lng, setLng] = useState(initialCoords.lng);
  const [message, setMessage] = useState("Urgence SOS : besoin d'assistance immédiate");
  const [useAlias, setUseAlias] = useState(false);

  useEffect(() => {
    if (open) {
      setLat(initialCoords.lat);
      setLng(initialCoords.lng);
    }
  }, [open, initialCoords]);

  if (!open) return null;

  const handleLocate = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition((pos) => {
      setLat(Number(pos.coords.latitude.toFixed(5)));
      setLng(Number(pos.coords.longitude.toFixed(5)));
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-rose-50/50">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-rose-500 text-white flex items-center justify-center shadow-sm">
              <Siren className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-slate-900">
                Déclencher une Alerte SOS
              </h2>
              <p className="text-[11.5px] text-slate-500">
                MS4 SoS Service • Notification temps réel + Contacts d&apos;urgence
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSubmit({
              latitude: lat,
              longitude: lng,
              message,
              useEmergencyAlias: useAlias,
              playVoice: true,
            });
            onClose();
          }}
          className="p-5 space-y-4"
        >
          <div className="flex flex-wrap gap-1.5">
            {TUNISIA_PRESETS.slice(0, 4).map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => {
                  setLat(p.lat);
                  setLng(p.lng);
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-emerald-50 hover:text-emerald-700 text-slate-600 text-[11px] font-semibold transition-colors cursor-pointer"
              >
                📍 {p.label.split(',')[0]}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Latitude (-90 à 90)
              </label>
              <input
                type="number"
                step="0.00001"
                required
                min={-90}
                max={90}
                value={lat}
                onChange={(e) => setLat(parseFloat(e.target.value))}
                className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] font-semibold focus:outline-none focus:border-emerald-400"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Longitude (-180 à 180)
              </label>
              <div className="mt-1 flex gap-1.5">
                <input
                  type="number"
                  step="0.00001"
                  required
                  min={-180}
                  max={180}
                  value={lng}
                  onChange={(e) => setLng(parseFloat(e.target.value))}
                  className="w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] font-semibold focus:outline-none focus:border-emerald-400"
                />
                <button
                  type="button"
                  onClick={handleLocate}
                  title="Position GPS navigateur"
                  className="px-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-600 hover:bg-emerald-100 cursor-pointer"
                >
                  <Crosshair className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Message / Détails de l&apos;urgence
            </label>
            <textarea
              rows={3}
              maxLength={1000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] focus:outline-none focus:border-emerald-400"
            />
          </div>

          <label className="flex items-center gap-2 text-[12px] text-slate-600 cursor-pointer">
            <input
              type="checkbox"
              checked={useAlias}
              onChange={(e) => setUseAlias(e.target.checked)}
              className="rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
            />
            <span>
              Utiliser l&apos;endpoint alias <code className="font-mono text-emerald-700">POST /emergency/sos</code>
            </span>
          </label>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-[12.5px] font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-[12.5px] font-bold shadow-sm inline-flex items-center gap-1.5 cursor-pointer"
            >
              <Siren className="w-4 h-4" />
              <span>{submitting ? 'Envoi...' : 'Envoyer Alerte SOS'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== ALERT DETAIL / EDIT MODAL ====================

interface AlertDetailModalProps {
  alert: SosAlert | null;
  onClose: () => void;
  onUpdateLocation: (id: number, lat: number, lng: number) => Promise<void>;
  onPatchAlert: (
    id: number,
    data: { latitude?: number; longitude?: number; message?: string; statut?: SosStatus }
  ) => Promise<void>;
  onCancel: (id: number) => Promise<void>;
  onResolve: (id: number) => Promise<void>;
  submitting: boolean;
}

export const AlertDetailModal: React.FC<AlertDetailModalProps> = ({
  alert,
  onClose,
  onUpdateLocation,
  onPatchAlert,
  onCancel,
  onResolve,
  submitting,
}) => {
  const [lat, setLat] = useState(0);
  const [lng, setLng] = useState(0);
  const [message, setMessage] = useState('');
  const [statut, setStatut] = useState<SosStatus>('ACTIVE');

  useEffect(() => {
    if (alert) {
      setLat(alert.latitude);
      setLng(alert.longitude);
      setMessage(alert.message || '');
      setStatut(alert.statut);
    }
  }, [alert]);

  if (!alert) return null;

  const meta = getStatusMeta(alert.statut);
  const isOpen = alert.statut === 'ACTIVE' || alert.statut === 'EN_COURS';

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-[15px] font-extrabold text-slate-900">
                  Alerte SOS #{alert.id}
                </h2>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                >
                  {meta.label}
                </span>
              </div>
              <p className="text-[11.5px] text-slate-400">
                Citoyen #{alert.userId} • {formatDateTime(alert.date)}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Latitude GPS
              </label>
              <input
                type="number"
                step="0.00001"
                value={lat}
                disabled={!isOpen}
                onChange={(e) => setLat(parseFloat(e.target.value))}
                className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] font-semibold disabled:opacity-60"
              />
            </div>
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Longitude GPS
              </label>
              <input
                type="number"
                step="0.00001"
                value={lng}
                disabled={!isOpen}
                onChange={(e) => setLng(parseFloat(e.target.value))}
                className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] font-semibold disabled:opacity-60"
              />
            </div>
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Message d&apos;alerte (PATCH /sos/{alert.id})
            </label>
            <textarea
              rows={2}
              value={message}
              disabled={!isOpen}
              onChange={(e) => setMessage(e.target.value)}
              className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] disabled:opacity-60"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Statut
            </label>
            <select
              value={statut}
              disabled={!isOpen}
              onChange={(e) => setStatut(e.target.value as SosStatus)}
              className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] font-semibold disabled:opacity-60"
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="EN_COURS">EN_COURS</option>
              <option value="RESOLUE">RESOLUE</option>
              <option value="ANNULEE">ANNULEE</option>
            </select>
          </div>

          {!isOpen && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-[12px] text-slate-500">
              Cette alerte est déjà clôturée ({alert.statut}). Le backend MS4 protège les alertes clôturées contre toute modification (HTTP 409 RFC 9457).
            </div>
          )}

          {isOpen && (
            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  await onUpdateLocation(alert.id, lat, lng);
                  onClose();
                }}
                className="py-2 px-3 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>PUT /location</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  await onPatchAlert(alert.id, {
                    latitude: lat,
                    longitude: lng,
                    message,
                    statut,
                  });
                  onClose();
                }}
                className="py-2 px-3 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                <span>PATCH /sos/{alert.id}</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  await onResolve(alert.id);
                  onClose();
                }}
                className="py-2 px-3 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-700 text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Résoudre (ADMIN)</span>
              </button>

              <button
                type="button"
                disabled={submitting}
                onClick={async () => {
                  await onCancel(alert.id);
                  onClose();
                }}
                className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 border border-rose-200 text-rose-600 text-[12px] font-bold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <XCircle className="w-3.5 h-3.5" />
                <span>Annuler l&apos;alerte</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ==================== ADD CONTACT MODAL ====================

interface AddContactModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (data: { nom: string; telephone: string; relation: string }) => Promise<void>;
  submitting: boolean;
}

export const AddContactModal: React.FC<AddContactModalProps> = ({
  open,
  onClose,
  onSubmit,
  submitting,
}) => {
  const [nom, setNom] = useState('');
  const [telephone, setTelephone] = useState('+216 ');
  const [relation, setRelation] = useState('Famille');

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <UserPlus className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-slate-900">
                Ajouter un contact d&apos;urgence
              </h2>
              <p className="text-[11.5px] text-slate-400">POST /emergency/contacts</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={async (e) => {
            e.preventDefault();
            await onSubmit({ nom: nom.trim(), telephone: telephone.trim(), relation: relation.trim() });
            setNom('');
            setTelephone('+216 ');
            setRelation('Famille');
            onClose();
          }}
          className="p-5 space-y-4"
        >
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Nom complet *
            </label>
            <input
              type="text"
              required
              maxLength={120}
              placeholder="Ex: Ahmed Trabelsi"
              value={nom}
              onChange={(e) => setNom(e.target.value)}
              className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Téléphone *
            </label>
            <input
              type="tel"
              required
              pattern="^[+0-9\s\-()]{6,25}$"
              placeholder="+216 98 123 456"
              value={telephone}
              onChange={(e) => setTelephone(e.target.value)}
              className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] focus:outline-none focus:border-emerald-400"
            />
          </div>

          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
              Relation
            </label>
            <select
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[13px] focus:outline-none focus:border-emerald-400"
            >
              <option value="Père">Père</option>
              <option value="Mère">Mère</option>
              <option value="Soeur">Soeur</option>
              <option value="Frère">Frère</option>
              <option value="Conjoint">Conjoint</option>
              <option value="Ami(e)">Ami(e)</option>
              <option value="Famille">Famille</option>
              <option value="Secours">Secours</option>
            </select>
          </div>

          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 text-[12.5px] font-semibold cursor-pointer"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-white text-[12.5px] font-bold cursor-pointer"
            >
              {submitting ? 'Ajout...' : 'Enregistrer'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

// ==================== SETTINGS & KEYCLOAK JWT MODAL ====================

interface SettingsAuthModalProps {
  open: boolean;
  auth: AuthConfig;
  health: ServicesHealth;
  onClose: () => void;
  onUpdateAuth: (next: AuthConfig) => void;
  onKeycloakLogin: (username: string, password: string) => Promise<void>;
  onKeycloakLogout: () => void;
  onRefreshAll: () => void;
}

export const SettingsAuthModal: React.FC<SettingsAuthModalProps> = ({
  open,
  auth,
  health,
  onClose,
  onUpdateAuth,
  onKeycloakLogin,
  onKeycloakLogout,
  onRefreshAll,
}) => {
  const [kcUser, setKcUser] = useState('admin');
  const [kcPass, setKcPass] = useState('admin123');
  const [kcLoading, setKcLoading] = useState(false);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/45 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Server className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-[15px] font-extrabold text-slate-900">
                Connexion Backend &amp; Keycloak JWT
              </h2>
              <p className="text-[11.5px] text-slate-400">
                Spring Boot {health.springBootVersion} • API Gateway (8080) • MS4 (8084)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          {/* Health Badges */}
          <div className="grid grid-cols-3 gap-2">
            {[
              { label: 'Eureka :8761', status: health.eureka },
              { label: 'Gateway :8080', status: health.apiGateway },
              { label: 'MS4 SoS :8084', status: health.sosService },
            ].map((svc) => (
              <div
                key={svc.label}
                className={`p-2.5 rounded-xl border text-center ${
                  svc.status === 'UP'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    : 'bg-slate-50 border-slate-200 text-slate-500'
                }`}
              >
                <div className="text-[11px] font-bold">{svc.label}</div>
                <div className="text-[10.5px] font-semibold mt-0.5">
                  {svc.status === 'UP' ? '● En ligne' : '○ Arrêté'}
                </div>
              </div>
            ))}
          </div>

          {/* Backend Routing Target & User ID */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Point d&apos;entrée API
              </label>
              <select
                value={auth.backendTarget}
                onChange={(e) =>
                  onUpdateAuth({ ...auth, backendTarget: e.target.value as BackendTarget })
                }
                className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[12.5px] font-semibold"
              >
                <option value="gateway">API Gateway (localhost:8080)</option>
                <option value="direct">MS4 SoS direct (localhost:8084)</option>
              </select>
            </div>

            <div>
              <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                X-User-Id actif
              </label>
              <input
                type="number"
                min={1}
                value={auth.userId}
                onChange={(e) =>
                  onUpdateAuth({ ...auth, userId: Math.max(1, Number(e.target.value) || 1) })
                }
                className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[12.5px] font-semibold"
              />
            </div>
          </div>

          {/* Keycloak OIDC Login Section (S8) */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[12.5px] font-bold text-slate-800 flex items-center gap-1.5">
                <KeyRound className="w-4 h-4 text-emerald-600" />
                Authentification Keycloak (Mode Sécurisé / Docker)
              </span>
              {auth.token && (
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 text-[10px] font-bold inline-flex items-center gap-1">
                  <ShieldCheck className="w-3 h-3" /> JWT Actif
                </span>
              )}
            </div>

            {auth.token ? (
              <div className="flex items-center justify-between gap-3">
                <p className="text-[12px] text-slate-600">
                  Connecté en tant que <strong>{auth.username}</strong> ({auth.role}).
                </p>
                <button
                  type="button"
                  onClick={onKeycloakLogout}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-600 text-[12px] font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  Déconnexion
                </button>
              </div>
            ) : (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    value={kcUser}
                    onChange={(e) => setKcUser(e.target.value)}
                    placeholder="user ou admin"
                    className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-[12.5px]"
                  />
                  <input
                    type="password"
                    value={kcPass}
                    onChange={(e) => setKcPass(e.target.value)}
                    placeholder="user123 / admin123"
                    className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-[12.5px]"
                  />
                </div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        setKcUser('user');
                        setKcPass('user123');
                      }}
                      className="text-[11px] px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Citoyen (user)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setKcUser('admin');
                        setKcPass('admin123');
                      }}
                      className="text-[11px] px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 cursor-pointer"
                    >
                      Admin (admin)
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={kcLoading}
                    onClick={async () => {
                      setKcLoading(true);
                      try {
                        await onKeycloakLogin(kcUser, kcPass);
                      } finally {
                        setKcLoading(false);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12px] font-bold cursor-pointer"
                  >
                    {kcLoading ? 'Connexion...' : 'Obtenir JWT'}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                onRefreshAll();
                onClose();
              }}
              className="px-4 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12.5px] font-bold cursor-pointer"
            >
              Appliquer &amp; Recharger
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
