import { haversineKm } from "./geocode.ts";

export interface LatLng {
  lat: number;
  lng: number;
}

/** MeatBond Foods processing facility in Chandgaon, Chattagram. */
export const FACILITY_COORDS: LatLng = { lat: 22.3698, lng: 91.8551 };

const AREA_COORDS: Record<string, LatLng> = {
  chandgaon: { lat: 22.3698, lng: 91.8551 },
  bahaddarhat: { lat: 22.3676, lng: 91.8427 },
  muradpur: { lat: 22.3674, lng: 91.8334 },
  panchlaish: { lat: 22.3619, lng: 91.8256 },
  chawkbazar: { lat: 22.3574, lng: 91.8351 },
  sholashahar: { lat: 22.3652, lng: 91.8245 },
  nasirabad: { lat: 22.3656, lng: 91.8152 },
  "gec circle": { lat: 22.3592, lng: 91.8215 },
  bakalia: { lat: 22.3468, lng: 91.8511 },
  mehedibag: { lat: 22.3526, lng: 91.8254 },
  oxygen: { lat: 22.3927, lng: 91.8221 },
  bayezid: { lat: 22.3879, lng: 91.8129 },
  khulshi: { lat: 22.3612, lng: 91.8065 },
  "lalkhan bazar": { lat: 22.3497, lng: 91.8178 },
  kotwali: { lat: 22.3372, lng: 91.8342 },
  "new market": { lat: 22.3347, lng: 91.8308 },
  agrabad: { lat: 22.3237, lng: 91.8118 },
  pahartali: { lat: 22.3642, lng: 91.7785 },
  halishahar: { lat: 22.3358, lng: 91.7804 },
  patenga: { lat: 22.2485, lng: 91.7975 },
};

export function resolveAreaCoordinates(area?: string | null): LatLng {
  const key = (area ?? "").trim().toLowerCase();
  return AREA_COORDS[key] ?? { lat: 22.3569, lng: 91.8325 };
}

export interface LiveDeliveryMetrics {
  destinationLat: number;
  destinationLng: number;
  distanceRemainingKm: number | null;
  etaMinutes: number | null;
}

/**
 * Estimates road distance remaining (with 1.25x urban road factor) and ETA
 * from the rider's current GPS position to the customer's delivery area.
 */
export function computeLiveDeliveryMetrics(params: {
  area?: string | null;
  riderLat?: number | null;
  riderLng?: number | null;
  speedKmh?: number | null;
}): LiveDeliveryMetrics {
  const dest = resolveAreaCoordinates(params.area);
  const hasRider =
    typeof params.riderLat === "number" &&
    Number.isFinite(params.riderLat) &&
    typeof params.riderLng === "number" &&
    Number.isFinite(params.riderLng);

  if (!hasRider) {
    return {
      destinationLat: dest.lat,
      destinationLng: dest.lng,
      distanceRemainingKm: null,
      etaMinutes: null,
    };
  }

  const straightKm = haversineKm(params.riderLat!, params.riderLng!, dest.lat, dest.lng);
  const roadKm = Math.round(straightKm * 1.25 * 10) / 10;
  const effectiveSpeed = params.speedKmh && params.speedKmh >= 8 ? Math.min(params.speedKmh, 60) : 22;
  const etaMinutes = roadKm < 0.2 ? 2 : Math.max(3, Math.round((roadKm / effectiveSpeed) * 60));

  return {
    destinationLat: dest.lat,
    destinationLng: dest.lng,
    distanceRemainingKm: roadKm,
    etaMinutes,
  };
}
