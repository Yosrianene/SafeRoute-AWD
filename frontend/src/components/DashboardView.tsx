import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BellRing,
  Car,
  Check,
  ChevronRight,
  Clock,
  Crosshair,
  Flame,
  HeartPulse,
  MapPin,
  Navigation,
  PhoneCall,
  Radio,
  Shield,
  ShieldAlert,
  Siren,
  Star,
  Volume2,
} from 'lucide-react';
import type { ActiveView, AuthConfig, EmergencyContact, SosAlert } from '../types/sos';
import {
  formatCoord,
  formatRelativeTime,
  getStatusMeta,
  guessAreaName,
  TUNISIA_PRESETS,
} from '../utils/format';
import { SosMap } from './SosMap';

interface DashboardViewProps {
  alerts: SosAlert[];
  activeAlerts: SosAlert[];
  contacts: EmergencyContact[];
  auth: AuthConfig;
  selectedAlert: SosAlert | null;
  pickedCoords: { lat: number; lng: number };
  onSelectAlert: (alert: SosAlert) => void;
  onPickCoords: (lat: number, lng: number) => void;
  onTriggerSos: (data: {
    latitude: number;
    longitude: number;
    message: string;
    useEmergencyAlias: boolean;
    playVoice: boolean;
  }) => Promise<void>;
  onUpdateActiveLocation: (alertId: number, lat: number, lng: number) => Promise<void>;
  onNavigate: (view: ActiveView) => void;
  onInspectAlert: (alert: SosAlert) => void;
  onOpenAddContact: () => void;
  submitting: boolean;
}

const EMERGENCY_TYPES = [
  {
    id: 'agression',
    label: 'Agression',
    short: 'Urgent',
    icon: ShieldAlert,
    defaultMsg: 'Alerte agression ou sentiment d’insécurité — besoin d’assistance immédiate',
  },
  {
    id: 'accident',
    label: 'Accident',
    short: 'Route',
    icon: Car,
    defaultMsg: 'Accident de la route signalé, besoin d’intervention des secours',
  },
  {
    id: 'medical',
    label: 'Médical',
    short: 'SAMU',
    icon: HeartPulse,
    defaultMsg: 'Urgence médicale sur la voie publique — demande d’ambulance',
  },
  {
    id: 'incendie',
    label: 'Incendie',
    short: 'Feu',
    icon: Flame,
    defaultMsg: 'Départ d’incendie ou danger critique détecté à proximité',
  },
  {
    id: 'danger',
    label: 'Danger',
    short: 'Zone',
    icon: AlertTriangle,
    defaultMsg: 'Zone dangereuse ou obstacle critique nécessitant une intervention',
  },
];

export const DashboardView: React.FC<DashboardViewProps> = ({
  alerts,
  activeAlerts,
  contacts,
  auth,
  selectedAlert,
  pickedCoords,
  onSelectAlert,
  onPickCoords,
  onTriggerSos,
  onUpdateActiveLocation,
  onNavigate,
  onInspectAlert,
  onOpenAddContact,
  submitting,
}) => {
  const [selectedType, setSelectedType] = useState(EMERGENCY_TYPES[0].id);
  const [message, setMessage] = useState(EMERGENCY_TYPES[0].defaultMsg);
  const [notifyContacts, setNotifyContacts] = useState(true);
  const [liveGpsTracking, setLiveGpsTracking] = useState(true);
  const [voiceAlarm, setVoiceAlarm] = useState(true);
  const [useEmergencyAlias, setUseEmergencyAlias] = useState(false);

  const openAlertsCount = useMemo(
    () =>
      alerts.filter((a) => a.statut === 'ACTIVE' || a.statut === 'EN_COURS').length,
    [alerts]
  );

  // Donut chart breakdown (exact match to Screenshot 4 "Activité communautaire")
  const chartStats = useMemo(() => {
    const total = alerts.length;
    const countActive = alerts.filter((a) => a.statut === 'ACTIVE').length;
    const countEnCours = alerts.filter((a) => a.statut === 'EN_COURS').length;
    const countResolue = alerts.filter((a) => a.statut === 'RESOLUE').length;
    const countAnnulee = alerts.filter((a) => a.statut === 'ANNULEE').length;

    const pct = (n: number) => (total > 0 ? Math.round((n / total) * 100) : 0);

    return {
      total,
      segments: [
        { label: 'Active', count: countActive, pct: pct(countActive), color: '#EF4444' },
        { label: 'En cours', count: countEnCours, pct: pct(countEnCours), color: '#F59E0B' },
        { label: 'Résolues', count: countResolue, pct: pct(countResolue), color: '#10B981' },
        { label: 'Annulées', count: countAnnulee, pct: pct(countAnnulee), color: '#3B82F6' },
      ],
    };
  }, [alerts]);

  const latestOpenAlert = useMemo(
    () =>
      alerts.find((a) => a.statut === 'ACTIVE' || a.statut === 'EN_COURS') ||
      activeAlerts[0] ||
      null,
    [alerts, activeAlerts]
  );

  const handleSelectPresetType = (typeId: string) => {
    setSelectedType(typeId);
    const found = EMERGENCY_TYPES.find((t) => t.id === typeId);
    if (found) setMessage(found.defaultMsg);
  };

  const handleUseBrowserGps = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        onPickCoords(
          Number(pos.coords.latitude.toFixed(5)),
          Number(pos.coords.longitude.toFixed(5))
        );
      },
      () => {
        // Fallback to Tunis Centre
        onPickCoords(36.8065, 10.1815);
      }
    );
  };

  const handleQuickSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    await onTriggerSos({
      latitude: pickedCoords.lat,
      longitude: pickedCoords.lng,
      message: message.trim() || 'Alerte SOS urgente déclenchée depuis SafeRoute',
      useEmergencyAlias,
      playVoice: voiceAlarm,
    });
  };

  // Compute SVG donut arc dasharrays
  const radius = 38;
  const circumference = 2 * Math.PI * radius;
  let cumulativeOffset = 0;

  return (
    <div className="space-y-5">
      {/* Greeting Header — Exact Screenshot 4 */}
      <div>
        <h1 className="text-[22px] font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
          <span>Bonjour, {auth.username} !</span>
          <span className="text-xl">👋</span>
        </h1>
        <p className="text-[13px] text-slate-500 mt-0.5">
          Voici un aperçu de la sécurité routière et des alertes SOS aujourd&apos;hui.
        </p>
      </div>

      {/* 4 KPI Stat Cards Row — Exact Screenshot 4 */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => onNavigate('alerts')}
          className="bg-white rounded-2xl border border-slate-200/75 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-emerald-200 transition-all flex items-center gap-3.5 text-left cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-sky-50 border border-sky-100 flex items-center justify-center text-sky-500 shrink-0">
            <Shield className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11.5px] font-medium text-slate-500">Alertes sécurisées</p>
            <p className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
              {alerts.length}
            </p>
            <p className="text-[11px] font-semibold text-emerald-600 mt-0.5 truncate">
              + Protection MS4 active
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('contacts')}
          className="bg-white rounded-2xl border border-slate-200/75 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-amber-200 transition-all flex items-center gap-3.5 text-left cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-amber-50 border border-amber-100 flex items-center justify-center text-amber-500 shrink-0">
            <Star className="w-5 h-5 fill-amber-400 text-amber-400" />
          </div>
          <div className="min-w-0">
            <p className="text-[11.5px] font-medium text-slate-500">Contacts d&apos;Urgence</p>
            <p className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
              {contacts.length}
            </p>
            <p className="text-[11px] font-semibold text-amber-500 mt-0.5 truncate">
              ★ Accès rapide Feign/Local
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('history')}
          className="bg-white rounded-2xl border border-slate-200/75 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-blue-200 transition-all flex items-center gap-3.5 text-left cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-pink-50 border border-pink-100 flex items-center justify-center text-pink-500 shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11.5px] font-medium text-slate-500">Supervision Active</p>
            <p className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
              {Math.max(activeAlerts.length, openAlertsCount)}
            </p>
            <p className="text-[11px] font-semibold text-blue-600 mt-0.5 truncate">
              📡 Alertes ouvertes / en cours
            </p>
          </div>
        </button>

        <button
          type="button"
          onClick={() => handleQuickSubmit()}
          className="bg-white rounded-2xl border border-slate-200/75 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] hover:shadow-md hover:border-rose-200 transition-all flex items-center gap-3.5 text-left cursor-pointer"
        >
          <div className="w-11 h-11 rounded-2xl bg-rose-50 border border-rose-100 flex items-center justify-center text-rose-500 shrink-0">
            <Siren className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-[11.5px] font-medium text-slate-500">SOS envoyés</p>
            <p className="text-[22px] font-extrabold text-slate-900 leading-tight mt-0.5">
              {openAlertsCount}
            </p>
            <p className="text-[11px] font-semibold text-rose-600 mt-0.5 truncate">
              Alerte secours immédiate
            </p>
          </div>
        </button>
      </div>

      {/* Main 2-Column Workspace — Exact 70% / 30% Split from Screenshot 4 */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* LEFT COLUMN (8 cols) */}
        <div className="lg:col-span-8 space-y-5">
          {/* Interactive Map */}
          <SosMap
            alerts={alerts}
            selectedAlert={selectedAlert}
            pickedCoords={pickedCoords}
            onSelectAlert={onSelectAlert}
            onPickCoords={onPickCoords}
            onQuickTrigger={() => handleQuickSubmit()}
          />

          {/* Bottom 2 Cards under Map — Exact Screenshot 4 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Card 1: Alertes récentes (Incidents récents layout) */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[14.5px] font-bold text-slate-900">Alertes récentes</h2>
                <button
                  type="button"
                  onClick={() => onNavigate('alerts')}
                  className="text-[12px] font-semibold text-slate-500 hover:text-emerald-600 inline-flex items-center gap-0.5 cursor-pointer"
                >
                  <span>Voir tout</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-3">
                {alerts.slice(0, 3).map((alert) => {
                  const meta = getStatusMeta(alert.statut);
                  return (
                    <button
                      key={alert.id}
                      type="button"
                      onClick={() => {
                        onSelectAlert(alert);
                        onInspectAlert(alert);
                      }}
                      className="w-full flex items-center justify-between gap-3 p-2.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200/70 transition-all text-left cursor-pointer"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                            alert.statut === 'ACTIVE'
                              ? 'bg-rose-50 text-rose-500'
                              : alert.statut === 'EN_COURS'
                              ? 'bg-amber-50 text-amber-500'
                              : 'bg-emerald-50 text-emerald-600'
                          }`}
                        >
                          <Siren className="w-4 h-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[12.5px] font-bold text-slate-800 truncate">
                            {alert.message || `Alerte SOS #${alert.id}`}
                          </p>
                          <p className="text-[11px] text-slate-400 truncate">
                            {guessAreaName(alert.latitude, alert.longitude)}
                          </p>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                        >
                          {meta.label}
                        </span>
                        <p className="text-[10.5px] text-slate-400 mt-1">
                          {formatRelativeTime(alert.date)}
                        </p>
                      </div>
                    </button>
                  );
                })}
                {alerts.length === 0 && (
                  <p className="text-[12.5px] text-slate-400 text-center py-6">
                    Aucune alerte SOS enregistrée pour le moment.
                  </p>
                )}
              </div>
            </div>

            {/* Card 2: Activité SOS Donut Chart (Exact Screenshot 4 "Activité communautaire") */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-[0_1px_3px_rgba(15,23,42,0.04)]">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-[14.5px] font-bold text-slate-900">Activité SOS</h2>
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-500 text-[11px] font-semibold">
                  Temps réel
                </span>
              </div>

              <div className="flex items-center gap-5">
                {/* SVG Donut Chart */}
                <div className="relative w-[108px] h-[108px] shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      fill="transparent"
                      stroke="#F1F5F9"
                      strokeWidth="12"
                    />
                    {chartStats.total > 0 &&
                      chartStats.segments.map((seg) => {
                        if (seg.count === 0) return null;
                        const length = (seg.count / chartStats.total) * circumference;
                        const dashArray = `${length} ${circumference - length}`;
                        const dashOffset = -cumulativeOffset;
                        cumulativeOffset += length;
                        return (
                          <circle
                            key={seg.label}
                            cx="50"
                            cy="50"
                            r={radius}
                            fill="transparent"
                            stroke={seg.color}
                            strokeWidth="12"
                            strokeDasharray={dashArray}
                            strokeDashoffset={dashOffset}
                            strokeLinecap="butt"
                          />
                        );
                      })}
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="text-[20px] font-extrabold text-slate-900 leading-none">
                      {chartStats.total}
                    </span>
                    <span className="text-[10px] font-medium text-slate-400 mt-0.5">
                      Alertes
                    </span>
                  </div>
                </div>

                {/* Legend */}
                <div className="flex-1 space-y-2">
                  {chartStats.segments.map((seg) => (
                    <div key={seg.label} className="flex items-center justify-between text-[12px]">
                      <span className="flex items-center gap-2 text-slate-600 font-medium">
                        <span
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: seg.color }}
                        />
                        {seg.label}
                      </span>
                      <span className="font-bold text-slate-800">{seg.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN (4 cols) — Exact Screenshot 4 Control Panel */}
        <div className="lg:col-span-4 space-y-4">
          {/* Card 1: Quick SOS Trigger Panel */}
          <form
            onSubmit={handleQuickSubmit}
            className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3.5"
          >
            {/* 5 Category Tabs (Exact match to Screenshot 4's 5 transport pills!) */}
            <div className="grid grid-cols-5 gap-1.5">
              {EMERGENCY_TYPES.map((item) => {
                const Icon = item.icon;
                const active = selectedType === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleSelectPresetType(item.id)}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-xl border text-center transition-all cursor-pointer ${
                      active
                        ? 'bg-sky-50/80 border-sky-300 text-sky-700 shadow-xs'
                        : 'bg-slate-50/70 border-slate-200/60 text-slate-500 hover:bg-slate-100/70'
                    }`}
                  >
                    <Icon className={`w-4 h-4 mb-1 ${active ? 'text-rose-500' : 'text-slate-500'}`} />
                    <span className="text-[10px] font-bold leading-tight">{item.short}</span>
                  </button>
                );
              })}
            </div>

            {/* GPS Coordinates Inputs (Départ / Destination visual twin!) */}
            <div className="space-y-2.5 pt-1">
              <div>
                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                  Latitude GPS (Position)
                </label>
                <div className="mt-1 flex items-center gap-2">
                  <div className="flex-1 flex items-center gap-2 px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-500/15">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <input
                      type="number"
                      step="0.0001"
                      value={pickedCoords.lat}
                      onChange={(e) =>
                        onPickCoords(parseFloat(e.target.value) || 0, pickedCoords.lng)
                      }
                      className="w-full bg-transparent text-[12.5px] font-semibold text-slate-800 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleUseBrowserGps}
                    title="Utiliser ma position GPS"
                    className="p-2.5 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-600 transition-colors cursor-pointer"
                  >
                    <Crosshair className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                  Longitude GPS &amp; Zone
                </label>
                <div className="mt-1 flex items-center gap-2 px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl focus-within:border-emerald-400 focus-within:ring-2 focus-within:ring-emerald-500/15">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                  <input
                    type="number"
                    step="0.0001"
                    value={pickedCoords.lng}
                    onChange={(e) =>
                      onPickCoords(pickedCoords.lat, parseFloat(e.target.value) || 0)
                    }
                    className="w-full bg-transparent text-[12.5px] font-semibold text-slate-800 focus:outline-none"
                  />
                  <select
                    aria-label="Choisir une zone en Tunisie"
                    onChange={(e) => {
                      const preset = TUNISIA_PRESETS[Number(e.target.value)];
                      if (preset) onPickCoords(preset.lat, preset.lng);
                    }}
                    defaultValue=""
                    className="text-[11px] bg-white border border-slate-200 rounded-lg px-1.5 py-1 text-slate-600 focus:outline-none cursor-pointer max-w-[115px]"
                  >
                    <option value="" disabled>
                      Lieu rapide...
                    </option>
                    {TUNISIA_PRESETS.map((p, idx) => (
                      <option key={p.label} value={idx}>
                        {p.label.split(',')[0]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                  Message d&apos;alerte
                </label>
                <textarea
                  rows={2}
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  placeholder="Décrivez brièvement la situation d'urgence..."
                  className="mt-1 w-full px-3 py-2 bg-[#F8FAFC] border border-slate-200 rounded-xl text-[12px] text-slate-700 placeholder:text-slate-400 focus:outline-none focus:border-emerald-400 focus:ring-2 focus:ring-emerald-500/15 resize-none"
                />
              </div>
            </div>

            {/* 2x2 Secure Options Grid (Exact Screenshot 4 "OPTIONS DE CONDUITE SÉCURISÉE") */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-bold tracking-wider uppercase text-slate-400">
                  Options de secours sécurisé
                </span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10px] font-bold">
                  {[notifyContacts, liveGpsTracking, voiceAlarm, useEmergencyAlias].filter(Boolean)
                    .length}{' '}
                  actif(s)
                </span>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setNotifyContacts((v) => !v)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    notifyContacts
                      ? 'bg-sky-50/70 border-sky-300 text-slate-800'
                      : 'bg-white border-slate-200/80 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-bold flex items-center gap-1">
                      <BellRing className="w-3.5 h-3.5 text-sky-500" />
                      Contacts SOS
                    </span>
                    {notifyContacts && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">Via OpenFeign/Local</p>
                </button>

                <button
                  type="button"
                  onClick={() => setLiveGpsTracking((v) => !v)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    liveGpsTracking
                      ? 'bg-emerald-50/70 border-emerald-300 text-slate-800'
                      : 'bg-white border-slate-200/80 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-bold flex items-center gap-1">
                      <Radio className="w-3.5 h-3.5 text-emerald-500" />
                      RabbitMQ Event
                    </span>
                    {liveGpsTracking && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">Diffusion temps réel</p>
                </button>

                <button
                  type="button"
                  onClick={() => setVoiceAlarm((v) => !v)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    voiceAlarm
                      ? 'bg-amber-50/70 border-amber-300 text-slate-800'
                      : 'bg-white border-slate-200/80 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-bold flex items-center gap-1">
                      <Volume2 className="w-3.5 h-3.5 text-amber-500" />
                      Alerte Vocale
                    </span>
                    {voiceAlarm && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">Confirmation sonore</p>
                </button>

                <button
                  type="button"
                  onClick={() => setUseEmergencyAlias((v) => !v)}
                  className={`p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                    useEmergencyAlias
                      ? 'bg-rose-50/70 border-rose-300 text-slate-800'
                      : 'bg-white border-slate-200/80 text-slate-500 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[11.5px] font-bold flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      Alias /emergency
                    </span>
                    {useEmergencyAlias && <Check className="w-3.5 h-3.5 text-emerald-600" />}
                  </div>
                  <p className="text-[10px] text-slate-400 mt-0.5">
                    {useEmergencyAlias ? 'POST /emergency/sos' : 'POST /sos'}
                  </p>
                </button>
              </div>
            </div>

            {/* Primary Green Action Button + Secondary Outline Button (Exact Screenshot 4!) */}
            <div className="space-y-2 pt-1">
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-xl bg-[#10B981] hover:bg-[#059669] disabled:opacity-60 text-white text-[13px] font-bold shadow-sm shadow-emerald-500/20 flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <span>{submitting ? 'Envoi en cours...' : 'Déclencher une alerte SOS'}</span>
                <ArrowRight className="w-4 h-4" />
              </button>

              <button
                type="button"
                disabled={!latestOpenAlert || submitting}
                onClick={() => {
                  if (latestOpenAlert) {
                    onUpdateActiveLocation(latestOpenAlert.id, pickedCoords.lat, pickedCoords.lng);
                  }
                }}
                className="w-full py-2.5 px-4 rounded-xl bg-white hover:bg-emerald-50/70 disabled:opacity-50 border border-emerald-200 text-emerald-700 text-[12.5px] font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Navigation className="w-3.5 h-3.5" />
                <span>
                  {latestOpenAlert
                    ? `Maj GPS Alerte #${latestOpenAlert.id} en direct`
                    : 'Aucune alerte ouverte à actualiser'}
                </span>
              </button>
            </div>
          </form>

          {/* Card 2: Contacts d'urgence / Indice de sécurité (Exact Screenshot 4 bottom-right card!) */}
          <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-[0_1px_3px_rgba(15,23,42,0.04)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[13.5px] font-bold text-slate-900">Contacts suggérés</h3>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-bold">
                Prêts à alerter
              </span>
            </div>

            <div className="p-3 rounded-xl bg-slate-50/80 border border-slate-100 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="w-7 h-7 rounded-lg bg-rose-50 text-rose-500 flex items-center justify-center shrink-0">
                    <PhoneCall className="w-3.5 h-3.5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[12.5px] font-bold text-slate-800 truncate">
                      {contacts[0] ? contacts[0].nom : 'Aucun contact configuré'}
                    </p>
                    <p className="text-[11px] text-slate-400 truncate">
                      {contacts[0]
                        ? `${contacts[0].relation || 'Proche'} • ${contacts[0].telephone}`
                        : 'Ajoutez un proche d’urgence'}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-bold text-emerald-600 shrink-0">
                  {contacts.length} actif(s)
                </span>
              </div>

              <div>
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide mb-1">
                  <span className="text-slate-400">Indice de réactivité SOS</span>
                  <span className="text-emerald-600">{contacts.length > 0 ? '98%' : '50%'}</span>
                </div>
                <div className="h-2 rounded-full bg-slate-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-[#10B981] to-[#059669] transition-all"
                    style={{ width: contacts.length > 0 ? '98%' : '50%' }}
                  />
                </div>
              </div>

              <div className="flex items-center justify-between pt-1 gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-600 text-[10.5px] font-semibold">
                  🛡️ 100% Sécurisé
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onNavigate('contacts')}
                    className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-[11px] font-semibold text-slate-700 cursor-pointer"
                  >
                    Détails
                  </button>
                  <button
                    type="button"
                    onClick={onOpenAddContact}
                    className="px-2.5 py-1 rounded-lg bg-sky-50 border border-sky-200 hover:bg-sky-100 text-[11px] font-semibold text-sky-700 cursor-pointer"
                  >
                    + Ajouter
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
