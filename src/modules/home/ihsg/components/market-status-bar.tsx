"use client";

import { useEffect, useState } from "react";
import { CalendarOff, Moon, SunDim, Utensils } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { getMarketStatus } from "@/modules/home/ihsg/lib/market-status";

const SHOW_MS = 5000; // berapa lama tiap label tampil sebelum berganti (mobile)
const EXIT_MS = 280; // durasi animasi text keluar ke atas
const TICK_MS = 1000; // countdown live per detik

const ICONS = {
  open: SunDim,
  break: Utensils,
  weekend: CalendarOff,
  holiday: CalendarOff,
  closed: Moon,
} as const;

type StatusKind = keyof typeof ICONS;

// Warna bar per jenis status (tint latar /10 + teks berwarna)
const KIND_STYLES: Record<StatusKind, string> = {
  open: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400",
  break: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  weekend:
    "bg-indigo-500/10 text-indigo-600 dark:text-indigo-400",
  holiday:
    "bg-amber-500/10 text-amber-600 dark:text-amber-400",
  closed: "bg-rose-500/10 text-rose-600 dark:text-rose-400",
};

// Mobile: label berganti berkala status <-> countdown dengan animasi. Desktop: dua-duanya.
type Label = "status" | "countdown";

function statusKind(status: string): StatusKind {
  if (status.includes("OPEN")) return "open";
  if (status.includes("BREAK")) return "break";
  if (status.includes("WEEKEND")) return "weekend";
  if (status.includes("HOLIDAY")) return "holiday";
  return "closed";
}

export default function MarketStatusBar() {
  // null = belum dihitung di client → bar invisible (hindari flash status salah)
  const [status, setStatus] = useState<string | null>(null);
  const [countdown, setCountdown] = useState("");
  const [label, setLabel] = useState<Label>("status");
  const [isOut, setIsOut] = useState(false);

  // Tick per detik agar countdown tetap live & warna bar akurat
  useEffect(() => {
    const update = () => {
      const result = getMarketStatus(new Date());
      setStatus(result.status);
      setCountdown(result.countdown);
    };
    update();
    const interval = window.setInterval(update, TICK_MS);
    return () => window.clearInterval(interval);
  }, []);

  // Siklus: tampil SHOW_MS -> text keluar ke atas EXIT_MS -> ganti label
  useEffect(() => {
    if (isOut) {
      const timer = window.setTimeout(() => {
        setIsOut(false);
        setLabel((prev) => (prev === "status" ? "countdown" : "status"));
      }, EXIT_MS);
      return () => window.clearTimeout(timer);
    }
    const timer = window.setTimeout(() => setIsOut(true), SHOW_MS);
    return () => window.clearTimeout(timer);
  }, [isOut, label]);

  const kind = statusKind(status ?? "");
  const Icon = ICONS[kind];
  const isReady = status !== null;

  // Tinggi tetap (h-9) + overflow-hidden: tidak ada layout shift saat pergantian teks
  return (
    <div
      className={cn(
        "-mx-4 -mt-4 flex h-9 overflow-hidden sm:-mx-6 lg:-mx-8 lg:-mt-6",
        KIND_STYLES[kind],
        !isReady && "invisible",
      )}
    >
      <div className="mx-auto flex w-full max-w-7xl items-center px-4 sm:px-6 lg:px-8">
        {/* Mobile/tablet: satu teks di tengah, berganti berkala dengan animasi */}
        <div className="flex w-full items-center justify-center lg:hidden">
          {label === "status" ? (
            <span
              className={cn(
                "inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide",
                isOut ? "badge-text-out-up" : "badge-text-up",
              )}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
              {status}
            </span>
          ) : (
            <span
              className={cn(
                "inline-flex items-center font-mono text-[11px] font-semibold tracking-wide",
                isOut ? "badge-text-out-up" : "badge-text-up",
              )}
            >
              {countdown}
            </span>
          )}
        </div>

        {/* Desktop: status kiri, countdown kanan, tanpa animasi */}
        <div className="hidden w-full items-center justify-between gap-4 lg:flex">
          <span
            role="status"
            className="inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-wide"
          >
            <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden />
            {status}
          </span>
          <span className="inline-flex items-center font-mono text-[11px] font-semibold tracking-wide">
            {countdown}
          </span>
        </div>
      </div>
    </div>
  );
}
