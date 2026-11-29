"use client";
import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { taka } from "@/lib/format";
import { PAYMENT_METHOD_LABEL, paymentText } from "@/lib/orderTracking";

export interface PlacedOrder { reference: string; total: number; paymentMethod: string; deliveryStatus?: string }

/** Shown right after a successful checkout: the order number, total, payment and a tracking link. */
export function OrderPlaced({ order }: { order: PlacedOrder }) {
  const trackHref = `/order/${encodeURIComponent(order.reference)}`;
  return (
    <div className="container-page max-w-2xl py-16" data-testid="order-confirmation">
      <div className="card p-8 text-center">
        <CheckCircle2 className="mx-auto text-brand" size={44} aria-hidden />
        <h1 className="mt-4 text-3xl">Thank you, your order is placed</h1>
        <p className="mt-2 text-sm text-ink-soft">We will confirm it shortly. Keep your order number to track it.</p>

        <div className="mt-6 rounded-xl border border-hairline bg-mint-light/40 p-4">
          <p className="text-xs uppercase tracking-wide text-ink-soft">Order number</p>
          <p className="mt-1 select-all text-2xl font-semibold text-deep" data-testid="order-number">{order.reference}</p>
        </div>

        <dl className="mt-6 space-y-2 text-left text-sm">
          <div className="flex justify-between">
            <dt>{order.deliveryStatus === "to_be_confirmed" ? "Total (excluding delivery)" : "Total"}</dt>
            <dd className="font-semibold">{taka(order.total)}</dd>
          </div>
          <div className="flex justify-between border-t border-hairline pt-2">
            <dt>Payment</dt>
            <dd data-testid="confirmation-payment">
              {PAYMENT_METHOD_LABEL[order.paymentMethod] ?? order.paymentMethod} · <span className="font-semibold">{paymentText(order.paymentMethod, "unpaid")}</span>
            </dd>
          </div>
        </dl>

        <div className="mt-8 flex flex-wrap justify-center gap-3">
          <Link href={trackHref} className="btn-primary" data-testid="track-order-link">Track your order</Link>
          <Link href="/shop" className="btn-outline">Continue shopping</Link>
        </div>
      </div>
    </div>
  );
}
