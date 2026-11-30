"use client";

import { useState } from "react";
import { RotateCcw, Check } from "lucide-react";
import type { CartLine } from "@/lib/domain/types";
import { useCatalog } from "@/lib/useCatalog";
import { useCart } from "@/store/cart";
import { useUI } from "@/store/ui";

export function ReorderButton({
  lines,
  label = "Reorder",
  className = "inline-flex items-center gap-1.5 rounded-lg border border-brand bg-white px-3.5 py-2 text-xs font-bold text-brand transition-colors hover:bg-mint-light",
}: {
  lines: CartLine[];
  label?: string;
  className?: string;
}) {
  const { products } = useCatalog();
  const add = useCart((s) => s.add);
  const openDrawer = useUI((s) => s.openDrawer);
  const [done, setDone] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const handleReorder = () => {
    if (!lines || lines.length === 0) return;
    let addedCount = 0;
    let skippedCount = 0;

    for (const line of lines) {
      if (products && products.length > 0) {
        const prod = products.find((p) => p.id === line.productId);
        const opt = prod?.options.find((o) => o.id === line.optionId) ?? prod?.options[0];
        if (!prod || prod.availability === "out_of_stock" || !opt || opt.isAvailable === false) {
          skippedCount += 1;
          continue;
        }
        add({ productId: prod.id, optionId: opt.id, quantity: line.quantity });
        addedCount += 1;
      } else {
        add({ productId: line.productId, optionId: line.optionId, quantity: line.quantity });
        addedCount += 1;
      }
    }

    if (addedCount > 0) {
      setDone(true);
      setNotice(skippedCount > 0 ? `${skippedCount} unavailable item(s) skipped.` : null);
      openDrawer();
      setTimeout(() => setDone(false), 2500);
    } else {
      setNotice("These items are currently out of stock.");
    }
  };

  return (
    <div className="inline-flex flex-col items-start gap-1">
      <button type="button" onClick={handleReorder} className={className} data-testid="reorder-button">
        {done ? <Check size={14} aria-hidden /> : <RotateCcw size={14} aria-hidden />}
        <span>{done ? "Added to cart" : label}</span>
      </button>
      {notice && <span className="text-[11px] text-amber-700">{notice}</span>}
    </div>
  );
}
