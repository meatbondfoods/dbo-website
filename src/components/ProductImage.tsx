"use client";
import { useState } from "react";
import Image from "next/image";
import { Utensils } from "lucide-react";

/**
 * A product picture that never crashes or shows broken icons:
 * Features loading skeleton shimmer, graceful 404 error fallback,
 * and clean placeholder state.
 */
export function ProductImage({
  src,
  alt,
  priority,
  sizes,
  className = "object-cover",
}: {
  src?: string | null;
  alt: string;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const [hasError, setHasError] = useState(false);
  const [loaded, setLoaded] = useState(false);

  if (!src || hasError) {
    return (
      <div
        role="img"
        aria-label={`${alt} (fresh cut representation)`}
        className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-gradient-to-br from-mint-light via-white to-mint/30 p-4 text-center"
      >
        <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand/10 text-brand">
          <Utensils size={22} aria-hidden />
        </span>
        <span className="text-xs font-semibold text-deep">{alt}</span>
        <span className="text-[11px] font-medium text-ink-soft">100% Halal Chilled Cut</span>
      </div>
    );
  }

  return (
    <>
      {!loaded && (
        <div
          className="absolute inset-0 animate-pulse bg-mint-light/60"
          aria-hidden="true"
        />
      )}
      <Image
        src={src}
        alt={alt}
        fill
        unoptimized
        priority={priority}
        sizes={sizes}
        className={`${className} transition-opacity duration-300 ${loaded ? "opacity-100" : "opacity-0"}`}
        onLoad={() => setLoaded(true)}
        onError={() => setHasError(true)}
      />
    </>
  );
}
