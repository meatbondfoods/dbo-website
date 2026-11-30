"use client";
import { use, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bell, CheckCircle2, RefreshCw } from "lucide-react";
import { getLocalOrders } from "@/lib/localOrders";
import { TrackForm } from "@/components/TrackForm";
import { OrderStatusView, type TrackedOrder } from "@/components/OrderStatusView";

const TERMINAL_STATUSES = new Set(["delivered", "cancelled", "rejected"]);

const HEADLINE_BY_STATUS: Record<string, { title: string; subtitle: string }> = {
  confirmed: {
    title: "Order Confirmed",
    subtitle: "Your order has been confirmed by our team and is scheduled for preparation.",
  },
  processing: {
    title: "Preparing Your Cuts",
    subtitle: "Our team is freshly cutting, weighing, and vacuum-sealing your order.",
  },
  ready: {
    title: "Ready for Dispatch",
    subtitle: "Your chilled order is packed and awaiting rider pickup.",
  },
  dispatched: {
    title: "Out for Delivery",
    subtitle: "Your rider is on the way! Follow live rider location and ETA below.",
  },
  delivered: {
    title: "Order Delivered",
    subtitle: "Your order has been delivered. Thank you for choosing MeatBond Foods!",
  },
};

export default function OrderPage({ params }: { params: Promise<{ reference: string }> }) {
  const { reference } = use(params);
  const [state, setState] = useState<"loading" | "found" | "ask">("loading");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [alertsEnabled, setAlertsEnabled] = useState(false);
  const prevStatusRef = useRef<string | null>(null);

  const loadOrder = useCallback(async (isPoll = false) => {
    const localPhone = getLocalOrders().find((o) => o.reference === reference)?.phone;
    const url = localPhone
      ? `/api/orders/${reference}?phone=${encodeURIComponent(localPhone)}`
      : `/api/orders/${reference}`;

    if (isPoll) setRefreshing(true);
    try {
      const r = await fetch(url, { cache: "no-store" });
      if (!r.ok) {
        if (!isPoll) setState("ask");
        return;
      }
      const d = (await r.json()) as TrackedOrder;

      // Fire optional browser push notification when live status advances
      if (
        prevStatusRef.current &&
        prevStatusRef.current !== d.status &&
        typeof window !== "undefined" &&
        "Notification" in window &&
        Notification.permission === "granted"
      ) {
        const label = HEADLINE_BY_STATUS[d.status]?.title ?? d.status;
        new Notification(`MeatBond Order ${d.reference}`, { body: `Status updated: ${label}` });
      }
      prevStatusRef.current = d.status;

      setOrder(d);
      setState("found");
    } catch {
      if (!isPoll) setState("ask");
    } finally {
      if (isPoll) setRefreshing(false);
    }
  }, [reference]);

  useEffect(() => {
    void loadOrder(false);
  }, [loadOrder]);

  useEffect(() => {
    if (state !== "found" || !order || TERMINAL_STATUSES.has(order.status)) return;
    const timer = setInterval(() => {
      void loadOrder(true);
    }, 10_000);
    return () => clearInterval(timer);
  }, [state, order, loadOrder]);

  useEffect(() => {
    if (typeof window !== "undefined" && "Notification" in window) {
      setAlertsEnabled(Notification.permission === "granted");
    }
  }, []);

  const enableAlerts = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    const perm = await Notification.requestPermission();
    setAlertsEnabled(perm === "granted");
  };

  const headline = order ? HEADLINE_BY_STATUS[order.status] : undefined;

  return (
    <div className="container-page max-w-3xl py-12">
      {state === "loading" && <p role="status" className="text-sm text-ink-soft">Loading your order…</p>}
      {state === "found" && order && (
        <>
          <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <CheckCircle2 className="mt-1 text-brand shrink-0" aria-hidden />
              <div>
                <h1 className="text-3xl">{headline?.title ?? "We’ve received your order"}</h1>
                <p className="mt-1 text-sm text-ink-soft">
                  {order.status === "confirmed" && order.deliveryDate
                    ? `Your order has been confirmed! Delivery is scheduled for ${new Date(order.deliveryDate).toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric" })}.`
                    : headline?.subtitle ??
                      "It is now pending confirmation by our team. We’ll confirm before dispatch. Keep your order number to track it."}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {!TERMINAL_STATUSES.has(order.status) && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-mint-light px-3 py-1 text-xs font-semibold text-brand">
                  <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                  Live · Auto-updates
                </span>
              )}
              <button
                type="button"
                onClick={() => void loadOrder(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-hairline bg-white px-3 py-1.5 text-xs font-semibold text-deep hover:bg-mint-light"
                disabled={refreshing}
              >
                <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} aria-hidden />
                <span>Refresh</span>
              </button>
              {typeof window !== "undefined" && "Notification" in window && !alertsEnabled && (
                <button
                  type="button"
                  onClick={() => void enableAlerts()}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-brand/30 bg-white px-3 py-1.5 text-xs font-semibold text-brand hover:bg-mint-light"
                >
                  <Bell size={13} aria-hidden />
                  <span>Notify me</span>
                </button>
              )}
            </div>
          </div>

          <OrderStatusView order={order} />

          <div className="mt-8 flex gap-3">
            <Link href="/shop" className="btn-primary">Continue shopping</Link>
            <Link href="/account/orders" className="btn-outline">My orders</Link>
          </div>
        </>
      )}
      {state === "ask" && (
        <>
          <h1 className="text-3xl">Find your order</h1>
          <p className="mt-2 text-sm text-ink-soft">
            Confirm the mobile number used at checkout to view this order.
          </p>
          <div className="my-5 p-4 rounded-xl bg-mint-light/60 border border-hairline flex flex-wrap items-center justify-between gap-3 text-sm">
            <span className="text-deep font-medium">Logged in to your account? View all your orders directly without entering any order numbers:</span>
            <Link href="/account/orders" className="btn-primary text-xs py-2 px-4 whitespace-nowrap">
              View My Orders
            </Link>
          </div>
          <TrackForm initialReference={reference} />
        </>
      )}
    </div>
  );
}
