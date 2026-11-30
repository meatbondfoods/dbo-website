"use client";
import { Check } from "lucide-react";
import type { CartLine } from "@/lib/domain/types";
import { useCatalog } from "@/lib/useCatalog";
import { taka } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, TRACKING_STEPS, paymentText, trackingIndex } from "@/lib/orderTracking";
import { LiveDeliveryMap, type LiveTrackingInfo, type TrackingRiderInfo } from "./LiveDeliveryMap";
import { ReorderButton } from "./ReorderButton";

export interface TrackedOrder {
  reference: string;
  status: string;
  createdAt: string;
  subtotal: number;
  deliveryCharge: number;
  total: number;
  lines: CartLine[];
  paymentMethod: string;
  paymentStatus?: string;
  deliveryStatus?: string;
  deliveryDate?: string;
  area?: string;
  city?: string;
  stepTimestamps?: Record<string, string>;
  rider?: TrackingRiderInfo | null;
  liveTracking?: LiveTrackingInfo | null;
}

const STEPS = TRACKING_STEPS;

function formatStepTime(iso?: string): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }) +
    " · " +
    d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
}

export function OrderStatusView({ order }: { order: TrackedOrder }) {
  const { products } = useCatalog();
  const stopped = ["cancelled", "rejected", "on_hold"].includes(order.status);
  const idx = trackingIndex(order.status);
  const stepsMap = order.stepTimestamps ?? {};
  const isPaid = order.paymentStatus === "paid";
  const isCodDue = order.paymentMethod === "cod" && !isPaid;

  return (
    <div className="card p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-2xl" data-testid="tracked-order-ref">{order.reference}</h2>
          <p className="text-sm text-ink-soft">Placed {new Date(order.createdAt).toLocaleString("en-GB")}</p>
        </div>
        <div className="flex items-center gap-2">
          <span
            data-testid="payment-pill"
            className={`rounded-full px-3 py-1 text-xs font-bold ${
              isPaid
                ? "bg-emerald-100 text-emerald-800"
                : isCodDue
                ? "bg-amber-100 text-amber-900"
                : "bg-mint-light text-deep"
            }`}
          >
            {isPaid
              ? `Paid · ${taka(order.total)}`
              : isCodDue
              ? `COD Due: ${taka(order.total)}`
              : paymentText(order.paymentMethod, order.paymentStatus)}
          </span>
        </div>
      </div>

      {stopped ? (
        <p role="status" className="mt-5 rounded-lg border border-danger/30 bg-danger/5 p-3 text-sm font-medium text-danger">
          {order.status === "rejected"
            ? "We could not accept this order. Please contact us for help."
            : order.status === "on_hold"
            ? "Your order is on hold. Our team will contact you."
            : "This order was cancelled."}
        </p>
      ) : (
        <ol className="mt-6 grid gap-3 sm:grid-cols-3 lg:grid-cols-6" aria-label="Order progress" data-testid="tracking-timeline">
          {STEPS.map((s, n) => {
            const reached = n <= idx;
            const rawTs = stepsMap[s.key] || (s.key === "pending_confirmation" ? stepsMap.accepted || order.createdAt : undefined);
            const tsLabel = reached ? formatStepTime(rawTs) : null;
            return (
              <li
                key={s.key}
                className="flex items-start gap-2.5 sm:flex-col sm:items-start"
                aria-current={n === idx ? "step" : undefined}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs ${
                    reached ? "bg-brand text-white" : "border border-hairline text-ink-soft"
                  }`}
                >
                  {reached ? <Check size={14} /> : n + 1}
                </span>
                <div>
                  <span className={`block text-sm ${reached ? "font-semibold text-deep" : "text-ink-soft"}`}>
                    {s.label}
                  </span>
                  {tsLabel && (
                    <span className="block text-[11px] text-ink-soft" data-testid={`step-time-${s.key}`}>
                      {tsLabel}
                    </span>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      {order.status === "dispatched" && order.liveTracking && (
        <LiveDeliveryMap rider={order.rider} live={order.liveTracking} area={order.area} />
      )}

      <ul className="mt-6 divide-y divide-hairline border-y border-hairline text-sm">
        {order.lines.map((l) => {
          const p = products?.find((x) => x.id === l.productId);
          const o = p?.options.find((x) => x.id === l.optionId);
          return (
            <li key={l.productId + l.optionId} className="flex justify-between py-2.5">
              <span>
                {p?.name ?? "Product"} <span className="text-ink-soft">({o?.label}) × {l.quantity}</span>
              </span>
              <span>{o ? taka(o.price * l.quantity) : ""}</span>
            </li>
          );
        })}
      </ul>

      <dl className="mt-4 space-y-1 text-sm">
        <div className="flex justify-between"><dt>Subtotal</dt><dd>{taka(order.subtotal)}</dd></div>
        <div className="flex justify-between">
          <dt>Delivery</dt>
          <dd>{order.deliveryStatus === "to_be_confirmed" ? "To be confirmed" : order.deliveryCharge ? taka(order.deliveryCharge) : "Free"}</dd>
        </div>
        {order.deliveryDate ? (
          <div className="flex justify-between border-t border-hairline pt-2">
            <dt className="font-medium text-brand">Scheduled Delivery</dt>
            <dd className="font-semibold text-brand">
              {new Date(order.deliveryDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}
            </dd>
          </div>
        ) : null}
        <div className="flex justify-between pt-2 text-base font-semibold">
          <dt>{order.deliveryStatus === "to_be_confirmed" ? "Total (excluding delivery)" : "Total"}</dt>
          <dd>{taka(order.total)}</dd>
        </div>
        {order.paymentStatus && (
          <div className="flex justify-between border-t border-hairline pt-2">
            <dt>Payment</dt>
            <dd data-testid="payment-status">
              {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod} ·{" "}
              <span className="font-semibold">{paymentText(order.paymentMethod, order.paymentStatus)}</span>
            </dd>
          </div>
        )}
      </dl>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-hairline pt-4">
        <ReorderButton lines={order.lines} label="Reorder these items" />
      </div>
    </div>
  );
}
