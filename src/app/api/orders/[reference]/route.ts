import { getRepositories } from "@/lib/repositories";
import { apiError, clientIp, json, rateLimited } from "@/lib/http";
import { lookupSchema } from "@/lib/validation";
import { toTracked } from "@/lib/orderView";
import { currentCustomer } from "@/lib/auth/service";
import { fetchErpLiveTracking } from "@/lib/erp-live-tracking";
import { computeLiveDeliveryMetrics } from "@/lib/area-coordinates";

export const dynamic = "force-dynamic";

async function enrichTrackedOrder(order: NonNullable<Awaited<ReturnType<ReturnType<typeof getRepositories>["orders"]["getOrderByReference"]>>>) {
  const base = toTracked(order);
  const live = await fetchErpLiveTracking(order.reference);

  const effectiveStatus = live?.status || base.status;
  const effectivePayment = live?.paymentStatus || base.paymentStatus;
  const effectiveSteps = {
    ...(base.stepTimestamps ?? {}),
    ...(live?.stepTimestamps ?? {}),
  };
  if (!effectiveSteps.pending_confirmation) {
    effectiveSteps.pending_confirmation = base.createdAt;
  }

  const rider = live?.rider
    ? {
        name: live.rider.name ?? null,
        phone: live.rider.phone ?? null,
        vehicleNumber: live.rider.vehicleNumber ?? null,
        deliveryNumber: live.rider.deliveryNumber ?? null,
      }
    : base.rider;

  const area = live?.deliveryArea || base.area;
  const metrics = computeLiveDeliveryMetrics({
    area,
    riderLat: live?.gpsStatus === "live" ? live.lat : null,
    riderLng: live?.gpsStatus === "live" ? live.lng : null,
    speedKmh: live?.speedKmh ?? null,
  });

  return {
    ...base,
    status: effectiveStatus,
    paymentStatus: effectivePayment,
    deliveryDate: live?.deliveryDate ? String(live.deliveryDate).split("T")[0] : base.deliveryDate,
    stepTimestamps: effectiveSteps,
    rider,
    area,
    liveTracking:
      effectiveStatus === "dispatched"
        ? {
            gpsStatus: live?.gpsStatus ?? (rider ? "updating" : "unavailable"),
            lat: live?.gpsStatus === "live" ? live.lat : null,
            lng: live?.gpsStatus === "live" ? live.lng : null,
            speedKmh: live?.gpsStatus === "live" ? live.speedKmh : null,
            heading: live?.gpsStatus === "live" ? live.heading : null,
            lastPingAt: live?.lastPingAt ?? null,
            pingAgeSeconds: live?.pingAgeSeconds ?? null,
            destinationLat: metrics.destinationLat,
            destinationLng: metrics.destinationLng,
            distanceRemainingKm: metrics.distanceRemainingKm,
            etaMinutes: metrics.etaMinutes,
          }
        : null,
  };
}

// Order tracking: signed-in customers can track directly from their session.
// Guests require the phone number used at checkout to prevent enumeration.
export async function GET(req: Request, { params }: { params: Promise<{ reference: string }> }) {
  if (rateLimited(`lookup:${clientIp(req)}`, 60, 60_000)) return apiError("Too many requests", 429);
  const { reference } = await params;

  const user = await currentCustomer();
  if (user) {
    const userOrders = await getRepositories().orders.listForCustomer(user.customerId, user.phone, user.email);
    const order = userOrders.find((o) => o.reference === reference);
    if (order) return json(await enrichTrackedOrder(order));
  }

  const phoneParam = new URL(req.url).searchParams.get("phone");
  const phone = lookupSchema.safeParse({ phone: phoneParam ?? "" });
  if (!phone.success) return apiError("A valid phone number is required", 400);

  const order = await getRepositories().orders.getOrderByReference(reference, phone.data.phone);
  if (!order) return apiError("Order not found", 404);
  return json(await enrichTrackedOrder(order));
}
