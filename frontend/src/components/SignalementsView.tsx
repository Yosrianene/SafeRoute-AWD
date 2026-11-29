import React from 'react';
import {
  Activity,
  AlertTriangle,
  CheckCircle2,
  Cpu,
  Database,
  ExternalLink,
  Lock,
  Radio,
  Server,
} from 'lucide-react';
import type { ServicesHealth, SosAlert } from '../types/sos';
import { formatCoord, formatRelativeTime, getStatusMeta, guessAreaName } from '../utils/format';

interface SignalementsViewProps {
  activeAlerts: SosAlert[];
  health: ServicesHealth;
  onInspectAlert: (alert: SosAlert) => void;
  onBackToDashboard: () => void;
}

export const SignalementsView: React.FC<SignalementsViewProps> = ({
  activeAlerts,
  health,
  onInspectAlert,
  onBackToDashboard,
}) => {
  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[21px] font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-500" />
            <span>Signalements &amp; Observabilité Microservices</span>
          </h1>
          <p className="text-[12.5px] text-slate-500 mt-0.5">
            Vue temps réel des urgences ouvertes et état de l&apos;architecture distribuée SafeRoute (MS4 SoS).
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToDashboard}
          className="px-4 py-2.5 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12.5px] font-bold shadow-sm cursor-pointer self-start sm:self-auto"
        >
          Retour au tableau de bord
        </button>
      </div>

      {/* Microservices Architecture Status Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Cpu className="w-4 h-4" />
            </span>
            <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 text-[10.5px] font-bold">
              v{health.springBootVersion}
            </span>
          </div>
          <p className="text-[13px] font-bold text-slate-900">Spring Boot 4.0.10</p>
          <p className="text-[11.5px] text-slate-400">Spring Cloud 2025.1.4 • Java 17</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
              <Server className="w-4 h-4" />
            </span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10.5px] font-bold ${
                health.eureka === 'UP'
                  ? 'bg-emerald-50 text-emerald-700'
                  : 'bg-amber-50 text-amber-700'
              }`}
            >
              {health.eureka === 'UP' ? 'UP' : 'LOCAL'}
            </span>
          </div>
          <p className="text-[13px] font-bold text-slate-900">Eureka &amp; API Gateway</p>
          <p className="text-[11.5px] text-slate-400">Ports 8761 &amp; 8080 (Load-Balanced)</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Radio className="w-4 h-4" />
            </span>
            <span className="px-2 py-0.5 rounded-full bg-sky-50 text-sky-700 text-[10.5px] font-bold">
              AMQP + Feign
            </span>
          </div>
          <p className="text-[13px] font-bold text-slate-900">RabbitMQ &amp; OpenFeign</p>
          <p className="text-[11.5px] text-slate-400">sos.events.exchange • Fallback MS1</p>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-4 space-y-1.5">
          <div className="flex items-center justify-between">
            <span className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Lock className="w-4 h-4" />
            </span>
            <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 text-[10.5px] font-bold">
              OIDC / JWT
            </span>
          </div>
          <p className="text-[13px] font-bold text-slate-900">Keycloak RBAC &amp; Actuator</p>
          <p className="text-[11.5px] text-slate-400">Realm saferoute • RFC 9457</p>
        </div>
      </div>

      {/* Quick External Links */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-[13px] font-bold text-slate-800">
          <Activity className="w-4 h-4 text-emerald-600" />
          <span>Consoles d&apos;administration locales</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Swagger UI (MS4)', url: 'http://localhost:8084/swagger-ui/index.html' },
            { label: 'Eureka Dashboard', url: 'http://localhost:8761' },
            { label: 'Actuator Health', url: 'http://localhost:8084/actuator/health' },
            { label: 'Console H2', url: 'http://localhost:8084/h2-console' },
          ].map((link) => (
            <a
              key={link.label}
              href={link.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-50 hover:bg-emerald-50 border border-slate-200 hover:border-emerald-200 text-[12px] font-semibold text-slate-700 hover:text-emerald-700 transition-colors"
            >
              <Database className="w-3.5 h-3.5" />
              <span>{link.label}</span>
              <ExternalLink className="w-3 h-3 opacity-60" />
            </a>
          ))}
        </div>
      </div>

      {/* Active Alerts Feed */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-3">
        <h2 className="text-[14.5px] font-bold text-slate-900 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-rose-500" />
          <span>Alertes actives nécessitant une vigilance ({activeAlerts.length})</span>
        </h2>

        {activeAlerts.length === 0 ? (
          <p className="text-[13px] text-slate-400 py-6 text-center">
            Aucune alerte critique active en ce moment.
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {activeAlerts.map((alert) => {
              const meta = getStatusMeta(alert.statut);
              return (
                <div
                  key={alert.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-[13px] text-slate-900">
                        Alerte #{alert.id}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${meta.badgeBg} ${meta.badgeText}`}
                      >
                        {meta.label}
                      </span>
                    </div>
                    <p className="text-[12.5px] text-slate-600 mt-0.5">{alert.message}</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      {guessAreaName(alert.latitude, alert.longitude)} ({formatCoord(alert.latitude)},{' '}
                      {formatCoord(alert.longitude)}) • {formatRelativeTime(alert.date)}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onInspectAlert(alert)}
                    className="px-3.5 py-2 rounded-xl bg-[#10B981] hover:bg-[#059669] text-white text-[12px] font-bold cursor-pointer self-start sm:self-auto"
                  >
                    Ouvrir le suivi
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};
