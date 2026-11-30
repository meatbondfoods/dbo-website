import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth/page";
import { getRepositories } from "@/lib/repositories";
import { toTracked } from "@/lib/orderView";
import { fetchErpLiveTracking } from "@/lib/erp-live-tracking";
import { computeLiveDeliveryMetrics } from "@/lib/area-coordinates";
import { OrderStatusView } from "@/components/OrderStatusView";

export const metadata = { title: "Order details" };
export const dynamic = "force-dynamic";

export default async function OrderDetailPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = await params;
  const user = await requireUser(`/account/orders/${reference}`);
  // Only the signed-in customer's own orders are searched, so another customer's reference is just "not found".
  const order = (await getRepositories().orders.listForCustomer(user.customerId, user.phone, user.email)).find((o) => o.reference === reference);
  if (!order) notFound();
  const { address } = order.input;
  const base = toTracked(order);
  const live = await fetchErpLiveTracking(order.reference);
  const effectiveStatus = live?.status || base.status;
  const metrics = computeLiveDeliveryMetrics({
    area: live?.deliveryArea || base.area,
    riderLat: live?.gpsStatus === "live" ? live.lat : null,
    riderLng: live?.gpsStatus === "live" ? live.lng : null,
    speedKmh: live?.speedKmh ?? null,
  });
  const tracked = {
    ...base,
    status: effectiveStatus,
    paymentStatus: live?.paymentStatus || base.paymentStatus,
    deliveryDate: live?.deliveryDate ? String(live.deliveryDate).split("T")[0] : base.deliveryDate,
    stepTimestamps: { ...(base.stepTimestamps ?? {}), ...(live?.stepTimestamps ?? {}) },
    rider: live?.rider ?? base.rider,
    liveTracking:
      effectiveStatus === "dispatched"
        ? {
            gpsStatus: live?.gpsStatus ?? (live?.rider || base.rider ? ("updating" as const) : ("unavailable" as const)),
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
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Link href="/account/orders" className="text-sm font-semibold text-brand hover:underline">← Order history</Link>
        <Link href={`/order/${encodeURIComponent(order.reference)}`} className="text-xs font-semibold text-brand hover:underline">
          Open auto-refresh live view →
        </Link>
      </div>
      <h1 className="mt-2 text-3xl">Order {order.reference}</h1>
      <div className="mt-6 space-y-6">
        <OrderStatusView order={tracked} />
        <section className="card p-5" aria-labelledby="dl"><h2 id="dl" className="text-lg">Delivery address</h2>
          <p className="mt-2 text-sm">{address.line1}<br />{address.area}, {address.city}</p>{address.notes && <p className="mt-1 text-sm text-ink-soft">Note: {address.notes}</p>}</section>
      </div>
    </div>
  );
}
