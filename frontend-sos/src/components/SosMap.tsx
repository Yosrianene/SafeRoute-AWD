import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { Crosshair, Layers, Minus, Plus, Siren } from 'lucide-react';
import type { SosAlert } from '../types/sos';
import { formatRelativeTime, getStatusMeta } from '../utils/format';
import { getCachedPlaceName } from '../utils/geocoding';

interface SosMapProps {
  alerts: SosAlert[];
  selectedAlert: SosAlert | null;
  pickedCoords: { lat: number; lng: number };
  onSelectAlert: (alert: SosAlert) => void;
  onPickCoords: (lat: number, lng: number) => void;
  onQuickTrigger: () => void;
}

export const SosMap: React.FC<SosMapProps> = ({
  alerts,
  selectedAlert,
  pickedCoords,
  onSelectAlert,
  onPickCoords,
  onQuickTrigger,
}) => {
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<L.Map | null>(null);
  const tileLayerRef = useRef<L.TileLayer | null>(null);
  const markersLayerRef = useRef<L.LayerGroup | null>(null);
  const pickerMarkerRef = useRef<L.Marker | null>(null);

  const [satellite, setSatellite] = useState(false);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!mapContainerRef.current || mapInstanceRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [36.8065, 10.1815],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    tileLayerRef.current = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
    }).addTo(map);

    markersLayerRef.current = L.layerGroup().addTo(map);

    map.on('click', (e: L.LeafletMouseEvent) => {
      onPickCoords(Number(e.latlng.lat.toFixed(5)), Number(e.latlng.lng.toFixed(5)));
    });

    mapInstanceRef.current = map;

    return () => {
      map.remove();
      mapInstanceRef.current = null;
    };
  }, []);

  // Switch between Map and Satellite tiles
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (tileLayerRef.current) {
      map.removeLayer(tileLayerRef.current);
    }

    const url = satellite
      ? 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}'
      : 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

    tileLayerRef.current = L.tileLayer(url, { maxZoom: 19 }).addTo(map);
  }, [satellite]);

  // Render SOS alert markers
  useEffect(() => {
    const layer = markersLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    alerts.forEach((alert) => {
      const meta = getStatusMeta(alert.statut);
      const isSelected = selectedAlert?.id === alert.id;
      const isLive = alert.statut === 'ACTIVE' || alert.statut === 'EN_COURS';

      const iconHtml = `
        <div style="
          width:${isSelected ? 34 : 28}px;
          height:${isSelected ? 34 : 28}px;
          border-radius:9999px;
          background:${meta.markerColor};
          border:3px solid #ffffff;
          box-shadow:0 4px 12px rgba(15,23,42,0.28);
          display:flex;
          align-items:center;
          justify-content:center;
          color:#ffffff;
          font-weight:800;
          font-size:10px;
          font-family:Inter,sans-serif;
        " class="${isLive ? 'sos-marker-pulse' : ''}">
          #${alert.id}
        </div>
      `;

      const icon = L.divIcon({
        html: iconHtml,
        className: 'custom-sos-pin',
        iconSize: [isSelected ? 34 : 28, isSelected ? 34 : 28],
        iconAnchor: [isSelected ? 17 : 14, isSelected ? 17 : 14],
      });

      const marker = L.marker([alert.latitude, alert.longitude], { icon });
      marker.on('click', () => onSelectAlert(alert));
      marker.bindPopup(`
        <div style="min-width:190px;padding:4px 2px;">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:4px;">
            <strong style="font-size:12px;color:#0F172A;">Alerte SOS #${alert.id}</strong>
            <span style="font-size:10px;font-weight:700;padding:2px 7px;border-radius:999px;background:${meta.markerColor}20;color:${meta.markerColor};">${meta.label}</span>
          </div>
          <p style="font-size:11.5px;color:#475569;margin:0 0 6px 0;line-height:1.35;">${alert.message || 'Alerte d’urgence'}</p>
          <div style="font-size:10.5px;color:#64748B;">
            📍 ${getCachedPlaceName(alert.latitude, alert.longitude)} • ${formatRelativeTime(alert.date)}
          </div>
        </div>
      `);
      marker.addTo(layer);
    });
  }, [alerts, selectedAlert, onSelectAlert]);

  // Render picked coordinates pin
  useEffect(() => {
    const map = mapInstanceRef.current;
    if (!map) return;

    if (pickerMarkerRef.current) {
      map.removeLayer(pickerMarkerRef.current);
    }

    const icon = L.divIcon({
      html: `
        <div style="
          width:18px;height:18px;border-radius:9999px;
          background:#10B981;border:3px solid #ffffff;
          box-shadow:0 0 0 4px rgba(16,185,129,0.28);
        "></div>
      `,
      className: 'picked-coord-pin',
      iconSize: [18, 18],
      iconAnchor: [9, 9],
    });

    pickerMarkerRef.current = L.marker([pickedCoords.lat, pickedCoords.lng], { icon })
      .addTo(map)
      .bindTooltip(getCachedPlaceName(pickedCoords.lat, pickedCoords.lng), {
        direction: 'top',
        offset: [0, -10],
      });

    map.panTo([pickedCoords.lat, pickedCoords.lng], { animate: true });
  }, [pickedCoords]);

  // Pan to selected alert
  useEffect(() => {
    if (selectedAlert && mapInstanceRef.current) {
      mapInstanceRef.current.flyTo([selectedAlert.latitude, selectedAlert.longitude], 14, {
        duration: 0.7,
      });
    }
  }, [selectedAlert]);

  const handleZoomIn = () => mapInstanceRef.current?.zoomIn();
  const handleZoomOut = () => mapInstanceRef.current?.zoomOut();
  const handleLocateMe = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = Number(pos.coords.latitude.toFixed(5));
          const lng = Number(pos.coords.longitude.toFixed(5));
          onPickCoords(lat, lng);
          mapInstanceRef.current?.flyTo([lat, lng], 14, { duration: 0.7 });
        },
        () => {
          mapInstanceRef.current?.flyTo([36.8065, 10.1815], 13, { duration: 0.6 });
        }
      );
    } else {
      mapInstanceRef.current?.flyTo([36.8065, 10.1815], 13, { duration: 0.6 });
    }
  };

  const focusAlert = selectedAlert || alerts[0] || null;

  return (
    <div className="relative isolate z-0 rounded-2xl overflow-hidden border border-slate-200/90 bg-slate-100 shadow-sm h-[370px]">
      <div ref={mapContainerRef} className="w-full h-full" />

      {/* Floating Info Bubble (matching Screenshot 4's '9 min / 4.7 km' floating pill!) */}
      {focusAlert && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-[400] bg-white/95 backdrop-blur-sm border border-slate-200/90 shadow-lg rounded-2xl px-3.5 py-2 flex items-center gap-2.5 pointer-events-none">
          <span
            className={`w-2.5 h-2.5 rounded-full ${getStatusMeta(focusAlert.statut).dotColor}`}
          />
          <div className="leading-tight">
            <div className="text-[12px] font-bold text-slate-800 flex items-center gap-1.5">
              <span>Alerte #{focusAlert.id}</span>
              <span className="text-[10px] font-semibold text-slate-400">•</span>
              <span className={getStatusMeta(focusAlert.statut).badgeText}>
                {getStatusMeta(focusAlert.statut).label}
              </span>
            </div>
            <div className="text-[10.5px] text-slate-500">
              📍 {getCachedPlaceName(focusAlert.latitude, focusAlert.longitude)}
            </div>
          </div>
        </div>
      )}

      {/* Prominent Centered Blue Floating CTA (Exact Screenshot 4 signature button!) */}
      <button
        type="button"
        onClick={onQuickTrigger}
        className="absolute bottom-5 left-1/2 -translate-x-1/2 z-[400] px-6 py-3 rounded-full bg-gradient-to-r from-[#2563EB] to-[#3B82F6] hover:from-[#1D4ED8] hover:to-[#2563EB] text-white text-[13px] font-bold shadow-[0_10px_25px_rgba(37,99,235,0.42)] flex items-center gap-2 transition-all hover:scale-[1.03] active:scale-[0.98] cursor-pointer whitespace-nowrap"
      >
        <Siren className="w-4 h-4" />
        <span>Déclencher une Alerte SOS</span>
      </button>

      {/* Bottom-Left Satellite Toggle Thumbnail (Exact Screenshot 4 detail!) */}
      <button
        type="button"
        onClick={() => setSatellite((s) => !s)}
        className="absolute bottom-4 left-4 z-[400] w-[58px] h-[54px] rounded-xl overflow-hidden border-2 border-white shadow-md bg-gradient-to-br from-emerald-700 via-teal-800 to-slate-900 flex flex-col items-center justify-end p-1 text-white hover:scale-105 transition-transform cursor-pointer"
        title="Basculer Plan / Satellite"
      >
        <Layers className="w-4 h-4 mb-0.5 opacity-90" />
        <span className="text-[9.5px] font-bold bg-black/55 px-1.5 py-[1px] rounded w-full text-center">
          {satellite ? 'Plan' : 'Satellite'}
        </span>
      </button>

      {/* Right Map Zoom & Locate Controls (Exact Screenshot 4 detail!) */}
      <div className="absolute right-3.5 bottom-5 z-[400] flex flex-col gap-2">
        <div className="bg-white rounded-xl shadow-md border border-slate-200/80 flex flex-col overflow-hidden">
          <button
            type="button"
            onClick={handleZoomIn}
            className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            title="Zoomer"
          >
            <Plus className="w-4 h-4" />
          </button>
          <div className="h-[1px] bg-slate-100" />
          <button
            type="button"
            onClick={handleZoomOut}
            className="p-2 text-slate-600 hover:bg-slate-50 hover:text-slate-900 transition-colors cursor-pointer"
            title="Dézoomer"
          >
            <Minus className="w-4 h-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleLocateMe}
          className="p-2.5 bg-white rounded-xl shadow-md border border-slate-200/80 text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
          title="Ma position GPS actuelle"
        >
          <Crosshair className="w-4 h-4" />
        </button>
      </div>

      {/* Subtle hint top-left */}
      <div className="absolute top-3 left-3 z-[400] bg-white/90 backdrop-blur-sm border border-slate-200/80 rounded-lg px-2.5 py-1 text-[10.5px] font-medium text-slate-600 shadow-sm">
        Cliquez sur la carte pour choisir le lieu
      </div>
    </div>
  );
};
