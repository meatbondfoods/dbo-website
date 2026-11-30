"use client";
import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { OrderStatusView, type TrackedOrder } from "./OrderStatusView";
import { rememberOrder } from "@/lib/localOrders";

const TERMINAL_STATUSES = new Set(["delivered", "cancelled", "rejected"]);

export function TrackForm({ initialReference = "", initialPhone = "" }: { initialReference?: string; initialPhone?: string }) {
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [creds, setCreds] = useState<{ reference: string; phone: string } | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const lookup = useCallback(async (reference: string, phone: string, silent = false) => {
    if (!silent) setBusy(true);
    setError("");
    try {
      const res = await fetch(
        `/api/orders/${encodeURIComponent(reference.trim())}?phone=${encodeURIComponent(phone.trim())}`,
        { cache: "no-store" },
      );
      const data = await res.json();
      if (!res.ok) {
        if (!silent) {
          setOrder(null);
          setError(res.status === 404 ? "We couldn't find an order with those details." : data.error ?? "Something went wrong.");
        }
        return;
      }
      setOrder(data);
      setCreds({ reference: reference.trim(), phone: phone.trim() });
      rememberOrder(data.reference, phone.trim());
    } catch {
      if (!silent) setError("Network problem. Please try again.");
    } finally {
      if (!silent) setBusy(false);
    }
  }, []);

  useEffect(() => {
    if (!order || !creds || TERMINAL_STATUSES.has(order.status)) return;
    const timer = setInterval(() => {
      void lookup(creds.reference, creds.phone, true);
    }, 10_000);
    return () => clearInterval(timer);
  }, [order, creds, lookup]);

  return (
    <div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          void lookup(String(f.get("ref")), String(f.get("phone")));
        }}
        className="grid gap-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"
      >
        <div><label htmlFor="ref" className="label">Order number</label><input id="ref" name="ref" required defaultValue={initialReference} placeholder="MBM-ORD-2026-000001" className="input" /></div>
        <div><label htmlFor="tp" className="label">Mobile number</label><input id="tp" name="phone" required defaultValue={initialPhone} inputMode="tel" placeholder="01XXXXXXXXX" className="input" /></div>
        <button className="btn-primary" disabled={busy}>{busy ? "Searching…" : "Track order"}</button>
      </form>
      {error && <p role="alert" className="mt-4 text-sm text-danger">{error}</p>}
      {order && (
        <div className="mt-8 space-y-3">
          {!TERMINAL_STATUSES.has(order.status) && creds && (
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span className="inline-flex items-center gap-1.5 font-semibold text-brand">
                <span className="h-1.5 w-1.5 rounded-full bg-success animate-pulse" />
                Live tracking · Auto-refreshing every 10s
              </span>
              <button
                type="button"
                onClick={() => void lookup(creds.reference, creds.phone, false)}
                className="inline-flex items-center gap-1 font-semibold text-deep hover:underline"
              >
                <RefreshCw size={12} aria-hidden /> Refresh now
              </button>
            </div>
          )}
          <OrderStatusView order={order} />
        </div>
      )}
    </div>
  );
}
