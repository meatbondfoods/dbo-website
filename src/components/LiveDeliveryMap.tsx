"use client";

import { Clock, MapPin, Navigation, Phone, Radio, Truck } from "lucide-react";

export interface LiveTrackingInfo {
  gpsStatus: "live" | "updating" | "unavailable";
  lat: number | null;
  lng: number | null;
  speedKmh: number | null;
  heading: number | null;
  lastPingAt: string | null;
  pingAgeSeconds: number | null;
  destinationLat: number;
  destinationLng: number;
  distanceRemainingKm: number | null;
  etaMinutes: number | null;
}

export interface TrackingRiderInfo {
  name?: string | null;
  phone?: string | null;
  vehicleNumber?: string | null;
  deliveryNumber?: string | null;
}

function latLngToTileCoords(lat: number, lng: number, zoom: number) {
  const n = 2 ** zoom;
  const x = ((lng + 180) / 360) * n;
  const latRad = (lat * Math.PI) / 180;
  const y = ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n;
  return { x, y };
}

export function LiveDeliveryMap({
  rider,
  live,
  area,
}: {
  rider?: TrackingRiderInfo | null;
  live: LiveTrackingInfo;
  area?: string;
}) {
  const hasLivePos = live.gpsStatus === "live" && live.lat != null && live.lng != null;
  const centerLat = hasLivePos ? (live.lat! + live.destinationLat) / 2 : live.destinationLat;
  const centerLng = hasLivePos ? (live.lng! + live.destinationLng) / 2 : live.destinationLng;
  const zoom = 14;

  const centerTile = latLngToTileCoords(centerLat, centerLng, zoom);
  const centerTileX = Math.floor(centerTile.x);
  const centerTileY = Math.floor(centerTile.y);
  const offsetX = (centerTile.x - centerTileX) * 256;
  const offsetY = (centerTile.y - centerTileY) * 256;

  const project = (lat: number, lng: number) => {
    const t = latLngToTileCoords(lat, lng, zoom);
    const dx = (t.x - centerTile.x) * 256;
    const dy = (t.y - centerTile.y) * 256;
    return {
      leftPct: Math.max(8, Math.min(92, 50 + (dx / 560) * 100)),
      topPct: Math.max(12, Math.min(88, 50 + (dy / 260) * 100)),
    };
  };

  const destPos = project(live.destinationLat, live.destinationLng);
  const riderPos = hasLivePos ? project(live.lat!, live.lng!) : null;
  const cleanPhone = rider?.phone ? rider.phone.replace(/[^\d+]/g, "") : "";

  return (
    <section
      aria-label="Live delivery tracking"
      data-testid="live-delivery-card"
      className="mt-6 overflow-hidden rounded-2xl border border-brand/25 bg-gradient-to-b from-mint-light/50 to-white shadow-soft"
    >
      {/* Rider & ETA Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-hairline bg-white px-5 py-4">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand text-white shadow-sm">
            <Truck size={20} aria-hidden />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm font-bold text-deep" data-testid="rider-name">
                {rider?.name || "MeatBond Delivery Rider"}
              </p>
              {rider?.vehicleNumber && (
                <span className="rounded-full bg-mint-light px-2 py-0.5 text-[11px] font-semibold text-brand">
                  {rider.vehicleNumber}
                </span>
              )}
            </div>
            <p className="text-xs text-ink-soft">
              {rider?.deliveryNumber ? `Dispatch ${rider.deliveryNumber} · ` : ""}
              {area ? `Delivering to ${area}` : "Chilled doorstep delivery"}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {live.etaMinutes != null && (
            <span
              data-testid="live-eta"
              className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1.5 text-xs font-bold text-deep"
            >
              <Clock size={14} aria-hidden />
              ETA ~{live.etaMinutes} min
            </span>
          )}
          {live.distanceRemainingKm != null && (
            <span
              data-testid="live-distance"
              className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-canvas px-3 py-1.5 text-xs font-semibold text-ink"
            >
              <Navigation size={13} className="text-brand" aria-hidden />
              {live.distanceRemainingKm} km away
            </span>
          )}
          {cleanPhone && (
            <a
              href={`tel:${cleanPhone}`}
              data-testid="call-rider-button"
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3.5 py-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-deep"
            >
              <Phone size={14} aria-hidden />
              <span>Call Rider</span>
            </a>
          )}
        </div>
      </div>

      {/* Live Map Viewport */}
      <div
        data-testid="live-delivery-map"
        className="relative h-64 w-full overflow-hidden bg-[#E8EFEA] select-none"
      >
        {/* 3x3 OpenStreetMap Tile Grid */}
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 grid grid-cols-3"
          style={{
            width: 768,
            height: 768,
            transform: `translate(${-256 - offsetX}px, ${-256 - offsetY}px)`,
          }}
          aria-hidden="true"
        >
          {[-1, 0, 1].flatMap((dy) =>
            [-1, 0, 1].map((dx) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={`${dx}_${dy}`}
                src={`https://tile.openstreetmap.org/${zoom}/${centerTileX + dx}/${centerTileY + dy}.png`}
                alt=""
                width={256}
                height={256}
                className="h-[256px] w-[256px] opacity-90"
              />
            )),
          )}
        </div>

        {/* Route Connector Line when rider GPS is live */}
        {riderPos && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full" aria-hidden="true">
            <line
              x1={`${riderPos.leftPct}%`}
              y1={`${riderPos.topPct}%`}
              x2={`${destPos.leftPct}%`}
              y2={`${destPos.topPct}%`}
              stroke="#124C32"
              strokeWidth="3"
              strokeDasharray="6 6"
            />
          </svg>
        )}

        {/* Destination Pin */}
        <div
          style={{ left: `${destPos.leftPct}%`, top: `${destPos.topPct}%` }}
          className="absolute -translate-x-1/2 -translate-y-full flex flex-col items-center"
        >
          <span className="rounded-md bg-deep px-2 py-0.5 text-[10px] font-bold text-white shadow">
            {area || "Your address"}
          </span>
          <span className="mt-0.5 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white bg-gold text-deep shadow-md">
            <MapPin size={15} aria-hidden />
          </span>
        </div>

        {/* Live Rider Pin */}
        {riderPos && (
          <div
            data-testid="rider-map-marker"
            style={{ left: `${riderPos.leftPct}%`, top: `${riderPos.topPct}%` }}
            className="absolute -translate-x-1/2 -translate-y-1/2 flex flex-col items-center"
          >
            <span className="mb-1 rounded-md bg-[#0084FF] px-2 py-0.5 text-[10px] font-bold text-white shadow">
              Rider
            </span>
            <span className="relative flex h-9 w-9 items-center justify-center rounded-full border-2 border-white bg-[#0084FF] text-white shadow-lg">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#0084FF]/40" />
              <Truck size={16} aria-hidden />
            </span>
          </div>
        )}

        {/* Status Pill (Live vs Stale/Updating) */}
        <div className="absolute left-3 top-3 z-10">
          {hasLivePos ? (
            <span
              data-testid="gps-status-live"
              className="inline-flex items-center gap-1.5 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-success shadow-sm backdrop-blur"
            >
              <Radio size={13} className="animate-pulse" aria-hidden />
              Live GPS{live.pingAgeSeconds != null ? ` · ${live.pingAgeSeconds}s ago` : ""}
            </span>
          ) : (
            <span
              data-testid="gps-status-updating"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50/95 border border-amber-300 px-3 py-1 text-xs font-bold text-amber-900 shadow-sm backdrop-blur"
            >
              <Radio size={13} className="animate-pulse text-amber-600" aria-hidden />
              Location updating…
            </span>
          )}
        </div>
      </div>

      {/* Footer note */}
      <div className="flex flex-wrap items-center justify-between gap-2 bg-white px-5 py-2.5 text-xs text-ink-soft border-t border-hairline">
        <span>
          {hasLivePos
            ? `Rider speed: ${Math.round(live.speedKmh ?? 0)} km/h`
            : "Waiting for fresh GPS ping from rider app (pings older than 3 min are hidden)."}
        </span>
        {cleanPhone && (
          <span className="font-medium text-deep">Rider phone: {rider?.phone}</span>
        )}
      </div>
    </section>
  );
}
