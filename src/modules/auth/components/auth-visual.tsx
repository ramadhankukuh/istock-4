import { BarChart3, ShieldCheck } from "lucide-react";
import { features } from "@/modules/auth/data";

// Panel ilustrasi kiri — dekoratif saja, semua angka bukan data asli.
// Selalu gelap, jadi warna statis (zinc/white) sengaja dipakai di sini.
export default function AuthVisual() {
  return (
    <div className="relative hidden flex-col justify-between overflow-hidden bg-zinc-950 p-10 text-white lg:flex">
      <div aria-hidden className="auth-grid pointer-events-none absolute inset-0" />
      <div
        aria-hidden
        className="absolute -left-24 top-1/4 h-72 w-72 rounded-full bg-(--accent)/30 blur-3xl"
      />
      <div
        aria-hidden
        className="absolute -right-20 bottom-10 h-72 w-72 rounded-full bg-sky-500/20 blur-3xl"
      />

      <div className="relative flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/10 bg-white/10">
          <BarChart3 className="h-4 w-4" />
        </div>
        <span className="text-xs font-semibold uppercase tracking-[0.25em]">
          iStock
        </span>
      </div>

      <div className="relative mx-auto w-full max-w-sm space-y-5 py-12">
        {/* Kartu 1: nilai portofolio */}
        <div className="float-a rounded-2xl border border-white/10 bg-white/[.07] p-4 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-400">Nilai portofolio</p>
              <p className="mt-1 text-xl font-semibold tracking-tight">
                Rp128,4 jt
              </p>
            </div>
            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-semibold text-emerald-400">
              +12,4%
            </span>
          </div>
          <svg
            aria-hidden
            viewBox="0 0 120 32"
            className="mt-3 h-8 w-full"
            fill="none"
          >
            <path
              d="M2 26 L14 22 L26 24 L38 16 L50 19 L62 12 L74 15 L86 8 L98 11 L118 3"
              stroke="var(--accent)"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>

        {/* Kartu 2: watchlist */}
        <div className="float-b rounded-2xl border border-white/10 bg-white/[.07] p-4 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-400">Watchlist</p>
              <p className="mt-1 text-sm font-semibold">4 saham dipantau</p>
            </div>
            <div className="flex -space-x-2">
              {["B", "T", "A", "G"].map((letter) => (
                <div
                  key={letter}
                  className="flex h-7 w-7 items-center justify-center rounded-full border border-zinc-950 bg-white/15 text-[10px] font-semibold backdrop-blur-md"
                >
                  {letter}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Kartu 3: target tercapai */}
        <div className="float-a rounded-2xl border border-white/10 bg-white/[.07] p-4 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-xs text-zinc-400">Target tercapai</p>
              <p className="mt-1 text-sm font-semibold">75% dari target bulan ini</p>
            </div>
            <svg aria-hidden viewBox="0 0 48 48" className="h-11 w-11 -rotate-90">
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke="currentColor"
                strokeWidth="5"
                className="text-white/15"
              />
              <circle
                cx="24"
                cy="24"
                r="20"
                fill="none"
                stroke="var(--accent)"
                strokeWidth="5"
                strokeLinecap="round"
                pathLength={100}
                strokeDasharray="75 100"
              />
            </svg>
          </div>
        </div>
      </div>

      <div className="relative space-y-3">
        <p className="text-2xl font-semibold tracking-tight">
          Pantau saham dengan tenang.
        </p>
        <p className="text-sm text-zinc-400">
          Harga, grafik, dan indikator dalam satu tempat.
        </p>
        <ul className="space-y-2 pt-2">
          {features.map((item) => (
            <li key={item} className="flex items-center gap-2 text-sm text-zinc-400">
              <ShieldCheck className="h-4 w-4 shrink-0 text-(--accent)" />
              {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
