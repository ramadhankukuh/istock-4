"use client";

import { useState } from "react";
import Image from "next/image";
import { companyLogoUrl } from "@/lib/logo";

type Props = {
  symbol: string;
  name?: string;
  size?: number;
  variant?: "avatar" | "bordered";
};

export function StockLogo({
  symbol,
  name,
  size = 40,
  variant = "avatar",
}: Props) {
  const [failed, setFailed] = useState(false);
  const initials = symbol.slice(0, 2).toUpperCase();

  if (variant === "avatar") {
    const hashHue = (value: string) => {
      let hash = 0;
      for (let i = 0; i < value.length; i++) {
        hash = (hash * 31 + value.charCodeAt(i)) | 0;
      }
      return Math.abs(hash) % 360;
    };

    return (
      !symbol || failed ? (
        <span
          className="flex shrink-0 select-none items-center justify-center rounded-full font-bold text-white"
          style={{
            width: size,
            height: size,
            fontSize: Math.max(12, Math.round(size * 0.4)),
            backgroundColor: `hsl(${hashHue(symbol)} 62% 46%)`,
          }}
          aria-label={`Logo ${symbol}`}
        >
          {initials}
        </span>
      ) : (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={companyLogoUrl(symbol)}
          alt={`Logo ${symbol}`}
          width={size}
          height={size}
          loading="lazy"
          onError={() => setFailed(true)}
          className="shrink-0 rounded-full bg-(--surface-strong) object-contain"
          style={{ width: size, height: size }}
        />
      )
    );
  }

  const borderedInitials =
    symbol.slice(0, 2).toUpperCase() || (name ?? "").slice(0, 2).toUpperCase();
  if (!symbol || failed) {
    return (
      <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-(--border) bg-(--surface-strong) text-[10px] font-semibold tracking-[0.08em] text-muted">
        {borderedInitials}
      </div>
    );
  }
  return (
    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-(--border) shadow-[0_1px_2px_rgba(15,23,42,0.08)]">
      <Image
        src={companyLogoUrl(symbol)}
        alt={`${name ?? symbol} logo`}
        width={32}
        height={32}
        className="h-full w-full rounded-full object-contain"
        loading="lazy"
        unoptimized
        onError={() => setFailed(true)}
      />
    </div>
  );
}
