# Tugas AI Agent — Perbaikan Tampilan: Guest Card, Dark Mode, Chart, IHSG

Repo: `github.com/ramadhankukuh/istock-4` (StockGo). Disusun terhadap commit `cddd835`.

## 0. Aturan wajib

1. Baca `AGENTS.md` sampai habis sebelum mengubah kode.
2. Kerjakan **hanya** yang tertulis di dokumen ini.
3. **Jangan ubah:** API, Redis key/TTL, logika auth server, tampilan candle chart, header, bottom nav.
4. Tanpa dependency baru.
5. Jangan commit/push kecuali diminta.
6. Sebelum mulai, catat baseline: `npx tsc --noEmit`, `npm run lint`, `npm run build`.
7. Blok `diff` di bawah adalah perubahan persisnya. Jika isi file tidak cocok dengan baris konteks diff, berhenti dan laporkan. Jangan menebak.

Status verifikasi saat dokumen disusun: file TS/TSX lolos cek sintaks; autofill dark mode dan gradient IHSG diuji lewat replika HTML di Chromium. **`tsc`, `lint`, `build`, dan aplikasi asli belum dijalankan** (dependency tidak terpasang) — bagian Verifikasi wajib dikerjakan.

## 1. Ringkasan

| # | Tugas | File |
|---|---|---|
| 1 | Card guest mode | `profile-dialog.tsx` |
| 2 | Form login putih saat dark mode | `globals.css`, `turnstile-widget.tsx` |
| 3.1 | Tab default `/chart` = Plan | `page.tsx`, `use-chart-page.ts` |
| 3.2 | Hapus border pada Revenue vs Earnings | `keystats-tab.tsx` |
| 3.3 | Garis pada Analyst Rating & Price Target | `analysis-tab.tsx` |
| 3.4 | Chart line: garis acuan putus-putus + area hijau/merah | `baseline-options.ts`, `index.tsx`, `price-lines.ts` |
| 4 | IHSG di Home: garis & area hijau/merah | `baseline-split.ts`, `ihsg-recharts-chart.tsx`, `ihsg-chart-card.tsx` |
| D | Perbarui `AGENTS.md` | `AGENTS.md` |

Urutan: 1 → 2 → 3.1–3.4 → 4 → D → Verifikasi.

---

## 1. Card guest mode

- Hapus teks “atau masuk dengan email” dan teks persetujuan S&K / Kebijakan Privasi.
- Teks tombol “Login dengan Google” → **“Login untuk akses”**.
- Tombol sekarang membuka `/login?callbackUrl=<path sekarang>` (bukan langsung OAuth Google), supaya login email tetap bisa diakses. Ikon Google dihapus.
- Link legal di bagian “Data & Privasi” **tetap ada**.

### `src/components/layout/profile-dialog.tsx`

```diff
diff --git a/src/components/layout/profile-dialog.tsx b/src/components/layout/profile-dialog.tsx
index 1190cf4..67f9ca6 100644
--- a/src/components/layout/profile-dialog.tsx
+++ b/src/components/layout/profile-dialog.tsx
@@ -15,7 +15,6 @@ import Link from "next/link";
 import { Button } from "@/components/ui/button";
 import { useTheme } from "@/components/providers/theme-provider";
 import { ThemeToggleButton } from "@/components/ui/theme-toggle-button";
-import GoogleIcon from "@/components/icons/google-icon";
 import { authClient } from "@/lib/auth-client";
 import { useModalBehavior } from "@/hooks/use-modal-behavior";
 
@@ -44,11 +43,11 @@ export function ProfileDialog({
   const user = session?.user;
   const initials = getInitials(user?.name);
 
-  const handleGoogleSignIn = () => {
-    authClient.signIn.social({
-      provider: "google",
-      callbackURL: window.location.pathname,
-    });
+  const handleLogin = () => {
+    onClose();
+    router.push(
+      `/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`,
+    );
   };
 
   const handleSignOut = async () => {
@@ -146,41 +145,11 @@ export function ProfileDialog({
 
                   {/* Login button */}
                   <Button
-                    className="w-full gap-3 py-2.5 text-sm"
-                    onClick={handleGoogleSignIn}
+                    className="w-full py-2.5 text-sm"
+                    onClick={handleLogin}
                   >
-                    <GoogleIcon className="h-5 w-5 shrink-0" />
-                    <span>Login dengan Google</span>
+                    Login untuk akses
                   </Button>
-                  <p className="mt-3 text-center text-[11px] text-muted">
-                    atau{" "}
-                    <Link
-                      href={`/login?callbackUrl=${encodeURIComponent(window.location.pathname)}`}
-                      onClick={onClose}
-                      className="underline underline-offset-2 hover:text-foreground"
-                    >
-                      masuk dengan email
-                    </Link>
-                  </p>
-                  <p className="mt-2 text-center text-[11px] text-muted">
-                    Dengan sign in, kamu setuju dengan{" "}
-                    <Link
-                      href="/syarat-ketentuan"
-                      onClick={onClose}
-                      className="underline underline-offset-2 hover:text-foreground"
-                    >
-                      Syarat &amp; Ketentuan
-                    </Link>{" "}
-                    dan{" "}
-                    <Link
-                      href="/kebijakan-privasi"
-                      onClick={onClose}
-                      className="underline underline-offset-2 hover:text-foreground"
-                    >
-                      Kebijakan Privasi
-                    </Link>{" "}
-                    kami.
-                  </p>
                 </div>
               )}
 
```


---

## 2. Form login putih saat dark mode

- Penyebab: autofill browser memberi input latar biru muda/putih, dan `color-scheme` belum diset.
- Set `color-scheme` per tema, tutup latar autofill dengan inset `box-shadow`, pertahankan ring fokus.
- `[color-scheme:normal]` pada container Turnstile sebagai pencegahan latar putih pada iframe.

### `src/app/globals.css`

```diff
diff --git a/src/app/globals.css b/src/app/globals.css
index e91f73e..b061724 100644
--- a/src/app/globals.css
+++ b/src/app/globals.css
@@ -4,6 +4,7 @@
 @variant dark ([data-theme="dark"] &);
 
 :root {
+  color-scheme: light;
   --background: #ffffff;
   --foreground: #0f172a;
   --muted: #64748b;
@@ -27,6 +28,7 @@
 }
 
 [data-theme="dark"] {
+  color-scheme: dark;
   --background: #121212;
   --foreground: #e2e8f0;
   --muted: #94a3b8;
@@ -76,6 +78,24 @@ body {
   font-family: var(--font-space-grotesk), sans-serif;
 }
 
+/* Autofill browser menimpa background input (putih/biru muda). Latar tidak bisa
+   diganti lewat background-color, jadi ditutup dengan inset box-shadow. */
+input:-webkit-autofill,
+input:-webkit-autofill:hover {
+  -webkit-text-fill-color: var(--foreground);
+  caret-color: var(--foreground);
+  box-shadow: 0 0 0 1000px var(--background) inset;
+}
+
+/* Saat fokus, ring tetap harus terlihat (ring Tailwind juga box-shadow). */
+input:-webkit-autofill:focus {
+  -webkit-text-fill-color: var(--foreground);
+  caret-color: var(--foreground);
+  box-shadow:
+    0 0 0 1000px var(--background) inset,
+    0 0 0 2px var(--ring);
+}
+
 button:not(:disabled) {
   cursor: pointer;
 }
```

### `src/modules/auth/components/turnstile-widget.tsx`

```diff
diff --git a/src/modules/auth/components/turnstile-widget.tsx b/src/modules/auth/components/turnstile-widget.tsx
index 0e88045..aa80193 100644
--- a/src/modules/auth/components/turnstile-widget.tsx
+++ b/src/modules/auth/components/turnstile-widget.tsx
@@ -68,7 +68,12 @@ export default function TurnstileWidget({
 
   return (
     <div className="space-y-2">
-      <div ref={containerRef} className="min-h-[65px] w-full" />
+      {/* color-scheme normal: tanpa ini iframe pihak ketiga bisa diberi latar
+          putih solid oleh browser saat halaman memakai color-scheme dark. */}
+      <div
+        ref={containerRef}
+        className="min-h-[65px] w-full [color-scheme:normal]"
+      />
       {hasError && (
         <p className="text-xs text-red-500">
           Verifikasi keamanan gagal dimuat. Periksa koneksi atau pemblokir iklan,
```


---

## 3.1. Tab default `/chart` = Plan

- Ubah default di route **dan** di `parseTab`. URL dengan `?tab=...` tetap dihormati.

### `src/app/chart/page.tsx`

```diff
diff --git a/src/app/chart/page.tsx b/src/app/chart/page.tsx
index eec8b3f..ba3af95 100644
--- a/src/app/chart/page.tsx
+++ b/src/app/chart/page.tsx
@@ -9,7 +9,7 @@ type ChartRouteProps = {
 export default async function ChartRoute({ searchParams }: ChartRouteProps) {
   const params = await searchParams;
   const symbol = (params.symbol ?? "BBRI").toUpperCase();
-  const tab = params.tab ?? "keystats";
+  const tab = params.tab ?? "plan";
 
   return (
     <Suspense fallback={<ChartPageSkeleton />}>
```

### `src/modules/chart/hooks/use-chart-page.ts`

```diff
diff --git a/src/modules/chart/hooks/use-chart-page.ts b/src/modules/chart/hooks/use-chart-page.ts
index dd46356..48e3a20 100644
--- a/src/modules/chart/hooks/use-chart-page.ts
+++ b/src/modules/chart/hooks/use-chart-page.ts
@@ -30,7 +30,7 @@ function parseTab(value: string | null): ChartTab {
   if (value && (VALID_TABS as string[]).includes(value)) {
     return value as ChartTab;
   }
-  return "keystats";
+  return "plan";
 }
 
 export function useChartPage(initialSymbol: string, initialTab: string) {
```


---

## 3.2. Hapus border pada Revenue vs Earnings

- Garis tepi itu bukan class CSS di kode, melainkan *focus outline* dari accessibility layer Recharts saat chart diketuk.
- `accessibilityLayer={false}`. Konsekuensi: chart ini tidak bisa dinavigasi dengan keyboard.

### `src/modules/chart/components/tabs/keystats-tab.tsx`

```diff
diff --git a/src/modules/chart/components/tabs/keystats-tab.tsx b/src/modules/chart/components/tabs/keystats-tab.tsx
index f3b0d51..1a83931 100644
--- a/src/modules/chart/components/tabs/keystats-tab.tsx
+++ b/src/modules/chart/components/tabs/keystats-tab.tsx
@@ -149,7 +149,9 @@ export function KeystatsTab({ data }: { data: ChartData }) {
         <Section title="Revenue vs Earnings">
           <div className="h-72 w-full">
             <ResponsiveContainer width="100%" height="100%">
-              <BarChart data={chartData}>
+              {/* accessibilityLayer mati: SVG yang bisa difokus memunculkan
+                  garis tepi (focus outline) saat chart diketuk. */}
+              <BarChart data={chartData} accessibilityLayer={false}>
                 <CartesianGrid
                   strokeDasharray="3 3"
                   stroke="rgba(148, 163, 184, 0.22)"
```


---

## 3.3. Garis pada Analyst Rating & Price Target

- Track sudah ada, tetapi `bg-(--surface-strong)` sama dengan warna latar sehingga tidak terlihat.
- Ganti ke `bg-(--border)`. Penanda harga sekarang (warna foreground) dan target rata-rata (accent) sudah ada di kode.

### `src/modules/chart/components/tabs/analysis-tab.tsx`

```diff
diff --git a/src/modules/chart/components/tabs/analysis-tab.tsx b/src/modules/chart/components/tabs/analysis-tab.tsx
index b745ec6..bbca53f 100644
--- a/src/modules/chart/components/tabs/analysis-tab.tsx
+++ b/src/modules/chart/components/tabs/analysis-tab.tsx
@@ -98,7 +98,7 @@ export function AnalysisTab({ data }: { data: ChartData }) {
                   <span className="w-24 shrink-0 text-xs text-muted">
                     {segment.label}
                   </span>
-                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-(--surface-strong)">
+                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-(--border)">
                     <div
                       className="h-full rounded-full"
                       style={{
@@ -150,7 +150,7 @@ export function AnalysisTab({ data }: { data: ChartData }) {
         </div>
 
         {targetPosition !== null && (
-          <div className="relative mt-4 h-2 w-full rounded-full bg-(--surface-strong)">
+          <div className="relative mt-4 h-2 w-full rounded-full bg-(--border)">
             {meanPosition !== null && (
               <div
                 className="absolute -top-0.5 h-3 w-0.5 bg-(--accent)"
```


---

## 3.4. Chart line: garis acuan putus-putus + area hijau/merah

- `LineSeries` → `BaselineSeries`: di atas acuan hijau, di bawah acuan merah, area samar.
- Harga acuan: range 1D = previous close; range lain = titik pertama range.
- Garis acuan putus-putus tampil di semua range pada style line. Candle tidak berubah.
- `autoscaleInfoProvider` menjaga garis acuan tetap masuk layar.
- Urutan operasi di efek (createChart → setData → price lines → zone) dan dependency array **jangan diubah**.

### `src/components/charts/trading-style-chart/lib/baseline-options.ts`

```diff
diff --git a/src/components/charts/trading-style-chart/lib/baseline-options.ts b/src/components/charts/trading-style-chart/lib/baseline-options.ts
new file mode 100644
index 0000000..83bccea
--- /dev/null
+++ b/src/components/charts/trading-style-chart/lib/baseline-options.ts
@@ -0,0 +1,38 @@
+import type {
+  BaselineSeriesPartialOptions,
+  AutoscaleInfo,
+} from "lightweight-charts";
+
+/**
+ * Opsi chart line: hijau di atas harga acuan, merah di bawahnya, dengan area
+ * samar di antara garis harga dan garis acuan.
+ */
+export function buildBaselineOptions(
+  basePrice: number | null,
+): BaselineSeriesPartialOptions {
+  return {
+    baseValue: { type: "price", price: basePrice ?? 0 },
+    topLineColor: "#22c55e",
+    topFillColor1: "rgba(34, 197, 94, 0.28)",
+    topFillColor2: "rgba(34, 197, 94, 0.02)",
+    bottomLineColor: "#ef4444",
+    bottomFillColor1: "rgba(239, 68, 68, 0.02)",
+    bottomFillColor2: "rgba(239, 68, 68, 0.28)",
+    lineWidth: 3,
+    priceLineVisible: false,
+    lastValueVisible: true,
+    // Price line tidak ikut auto-scale: perluas rentang supaya garis acuan
+    // tetap terlihat walau semua harga berada di satu sisi (gap up/down).
+    autoscaleInfoProvider: (original: () => AutoscaleInfo | null) => {
+      const info = original();
+      if (!info?.priceRange || basePrice === null) return info;
+      return {
+        ...info,
+        priceRange: {
+          minValue: Math.min(info.priceRange.minValue, basePrice),
+          maxValue: Math.max(info.priceRange.maxValue, basePrice),
+        },
+      };
+    },
+  };
+}
```

### `src/components/charts/trading-style-chart/index.tsx`

```diff
diff --git a/src/components/charts/trading-style-chart/index.tsx b/src/components/charts/trading-style-chart/index.tsx
index b94c586..63f49ca 100644
--- a/src/components/charts/trading-style-chart/index.tsx
+++ b/src/components/charts/trading-style-chart/index.tsx
@@ -2,8 +2,8 @@
 
 import { useEffect, useMemo, useRef, useState } from "react";
 import {
+  BaselineSeries,
   CandlestickSeries,
-  LineSeries,
   createChart,
 } from "lightweight-charts";
 import type {
@@ -24,6 +24,7 @@ import { buildChartOptions, INTERACTION_OPTIONS } from "./lib/chart-options";
 import { formatHoverDate, formatUTCClock, formatUTCStamp } from "./lib/time-format";
 import { computeTooltipPosition } from "./lib/tooltip-position";
 import { buildSeriesInput } from "./lib/series-input";
+import { buildBaselineOptions } from "./lib/baseline-options";
 import { addPriceLines } from "./lib/price-lines";
 
 type Props = {
@@ -95,42 +96,28 @@ export default function TradingStyleChart({
     chart.applyOptions(INTERACTION_OPTIONS);
 
     // ── Siapkan data berdasarkan range & style aktif ──
-    const { activeRange, intradayPoints, useIntraday, useHourly, effectiveStyle, seriesData } =
+    const { activeRange, useIntraday, useHourly, effectiveStyle, seriesData } =
       buildSeriesInput({ candles, range, style, intraday, intradayDate, hourly });
 
-    let mainSeries: ISeriesApi<"Candlestick" | "Line">;
+    let mainSeries: ISeriesApi<"Candlestick" | "Baseline">;
     let isCandle = false;
+    // Harga acuan chart line; null untuk candle.
+    let basePrice: number | null = null;
 
     if (effectiveStyle === "line") {
-      // 1D: warna garis mengikuti arah hari — merah bila harga terakhir di
-      // bawah penutupan hari sebelumnya, hijau bila di atas. Untuk range lain
-      // (line atas candle harian) tetap hijau.
-      const lastIntradayPoint = intradayPoints[intradayPoints.length - 1];
-      const lastPrice =
-        lastIntradayPoint != null
-          ? (lastIntradayPoint.close ?? lastIntradayPoint.price ?? null)
-          : (() => {
-              const lastPoint = seriesData[seriesData.length - 1];
-              return lastPoint && "value" in lastPoint ? lastPoint.value : null;
-            })();
+      // 1D: acuan = penutupan hari sebelumnya. Range lain: titik pertama range.
       const firstPoint = seriesData[0];
-      const firstPrice =
+      basePrice =
         activeRange === "1D" && previousClose != null
           ? previousClose
           : firstPoint && "value" in firstPoint
             ? firstPoint.value
             : null;
-      const dayIsDown =
-        firstPrice != null && lastPrice != null && lastPrice < firstPrice;
-
-      const green = "#22c55e";
-      const red = "#ef4444";
-      mainSeries = chart.addSeries(LineSeries, {
-        color: dayIsDown ? red : green,
-        lineWidth: 3,
-        priceLineVisible: false,
-        lastValueVisible: true,
-      });
+
+      mainSeries = chart.addSeries(
+        BaselineSeries,
+        buildBaselineOptions(basePrice),
+      );
     } else {
       isCandle = true;
       mainSeries = chart.addSeries(CandlestickSeries, {
@@ -164,7 +151,15 @@ export default function TradingStyleChart({
       });
     }
 
-    const priceLines = addPriceLines({ series: mainSeries, tradeSetup, isCandle, dark, activeRange, previousClose });
+    const priceLines = addPriceLines({
+      series: mainSeries,
+      tradeSetup,
+      isCandle,
+      dark,
+      activeRange,
+      previousClose,
+      basePrice,
+    });
 
     // ── Blok zona teal(atas)/pink(bawah) dari SL sampai TP, terbagi persis di
     //    garis entry (BOW). Koordinat piksel TIDAK dibaca langsung setelah
```

### `src/components/charts/trading-style-chart/lib/price-lines.ts`

```diff
diff --git a/src/components/charts/trading-style-chart/lib/price-lines.ts b/src/components/charts/trading-style-chart/lib/price-lines.ts
index 2827b01..8b63950 100644
--- a/src/components/charts/trading-style-chart/lib/price-lines.ts
+++ b/src/components/charts/trading-style-chart/lib/price-lines.ts
@@ -5,8 +5,9 @@ import type { ChartRange, TradeSetupOverlay } from "@/types/chart";
 /**
  * Garis harga BOW/TP1/TP2/SL via native createPriceLine (garis solid
  * membentang penuh + label harga otomatis di axis kanan, tanpa teks title),
- * lalu previous close (garis putus-putus) hanya untuk range 1D.
- * Urutan push persis: BOW → TP1 → TP2 (bila ada) → SL → previous close.
+ * lalu garis acuan putus-putus: harga acuan chart line (semua range), atau
+ * previous close untuk candle range 1D.
+ * Urutan push persis: BOW → TP1 → TP2 (bila ada) → SL → garis acuan.
  */
 export function addPriceLines({
   series,
@@ -15,13 +16,15 @@ export function addPriceLines({
   dark,
   activeRange,
   previousClose,
+  basePrice,
 }: {
-  series: ISeriesApi<"Candlestick" | "Line">;
+  series: ISeriesApi<"Candlestick" | "Baseline">;
   tradeSetup?: TradeSetupOverlay | null;
   isCandle: boolean;
   dark: boolean;
   activeRange: ChartRange;
   previousClose?: number | null;
+  basePrice?: number | null;
 }): IPriceLine[] {
   const priceLines: IPriceLine[] = [];
 
@@ -68,11 +71,13 @@ export function addPriceLines({
     );
   }
 
-  // ── Previous close reference line (garis putus-putus) — hanya range 1D ──
-  if (activeRange === "1D" && previousClose != null) {
+  // ── Garis acuan putus-putus ──
+  const referencePrice =
+    basePrice ?? (activeRange === "1D" ? previousClose : null);
+  if (referencePrice != null) {
     priceLines.push(
       series.createPriceLine({
-        price: previousClose,
+        price: referencePrice,
         color: "#94a3b8",
         lineWidth: 1,
         lineStyle: LineStyle.Dashed,
```


---

## 4. IHSG di Home: garis & area hijau/merah

- Garis dan area terbelah tepat di previous close: atas hijau (`#14b8a6`), bawah merah (`#ef4444`).
- Area memudar ke arah garis acuan; garis putus-putus digambar di atas area, warnanya `#94a3b8` agar terlihat di dark mode.
- Rumus posisi belah = fungsi murni di `lib/baseline-split.ts`.
- Prop `positive` dan `mode` (tidak dipakai) dihapus.

### `src/modules/home/ihsg/lib/baseline-split.ts`

```diff
diff --git a/src/modules/home/ihsg/lib/baseline-split.ts b/src/modules/home/ihsg/lib/baseline-split.ts
new file mode 100644
index 0000000..f5b44dc
--- /dev/null
+++ b/src/modules/home/ihsg/lib/baseline-split.ts
@@ -0,0 +1,11 @@
+/**
+ * Posisi harga acuan di dalam rentang harga, sebagai offset gradient SVG
+ * vertikal: 0 = tepi atas (harga tertinggi), 1 = tepi bawah (terendah).
+ * `isFlat` = semua harga sama (gradient objectBoundingBox tidak tergambar).
+ */
+export function getBaselineSplit(prices: number[], basePrice: number) {
+  const max = Math.max(...prices, basePrice);
+  const min = Math.min(...prices, basePrice);
+  const isFlat = max === min;
+  return { offset: isFlat ? 1 : (max - basePrice) / (max - min), isFlat };
+}
```

### `src/modules/home/ihsg/components/ihsg-recharts-chart.tsx`

```diff
diff --git a/src/modules/home/ihsg/components/ihsg-recharts-chart.tsx b/src/modules/home/ihsg/components/ihsg-recharts-chart.tsx
index 8190b5d..93f83ef 100644
--- a/src/modules/home/ihsg/components/ihsg-recharts-chart.tsx
+++ b/src/modules/home/ihsg/components/ihsg-recharts-chart.tsx
@@ -9,6 +9,7 @@ import {
   XAxis,
   YAxis,
 } from "recharts";
+import { getBaselineSplit } from "@/modules/home/ihsg/lib/baseline-split";
 
 type DataPoint = {
   time: string;
@@ -18,19 +19,18 @@ type DataPoint = {
 type Props = {
   data: DataPoint[];
   prevClose: number | null;
-  positive?: boolean;
-  /** "stockbit" = OPSI 1, "intraday-only" = OPSI 2 */
-  mode?: "stockbit" | "intraday-only";
 };
 
-// ──────────────────────────────────────────────────
-// OPSI 1 — Meniru Stockbit
-// ──────────────────────────────────────────────────
-// Sisipkan prevClose sebagai titik "09:00" di awal
-// data intraday.  Garis grafik mulai dari ReferenceLine
-// lalu drop ke harga sesungguhnya.
-// ──────────────────────────────────────────────────
-function prepareStockbitData(
+const UP_COLOR = "#14b8a6";
+const DOWN_COLOR = "#ef4444";
+const STROKE_ID = "ihsg-stroke-gradient";
+const FILL_ID = "ihsg-fill-gradient";
+const EDGE_OPACITY = 0.3;
+const BASE_OPACITY = 0.02;
+
+// Sisipkan prevClose sebagai titik "09:00" di awal data intraday supaya garis
+// grafik mulai dari ReferenceLine (meniru Stockbit).
+function prependPrevClose(
   original: DataPoint[],
   prevClose: number | null,
 ): DataPoint[] {
@@ -40,42 +40,18 @@ function prepareStockbitData(
   return [{ time: "09:00", price: prevClose }, ...original];
 }
 
-// ──────────────────────────────────────────────────
-// OPSI 2 — Autoscale Intraday
-// ──────────────────────────────────────────────────
-// Y-Axis domain hanya dari data intraday (prevClose
-// tidak ikut skala).  ReferenceLine digambar di atas
-// area chart — mungkin terpotong tapi intraday penuh.
-// ──────────────────────────────────────────────────
-function computeIntradayDomain(prices: number[]): [number, number] {
-  const intraMin = Math.min(...prices);
-  const intraMax = Math.max(...prices);
-  const intraRange = intraMax - intraMin || 1;
-  const pad = intraRange * 0.02; // 2 % padding tipis
-  return [intraMin - pad, intraMax + pad];
+function computeDomain(prices: number[]): [number, number] {
+  const min = Math.min(...prices);
+  const max = Math.max(...prices);
+  const pad = (max - min || 1) * 0.02; // 2 % padding tipis
+  return [min - pad, max + pad];
 }
 
-export default function IHSGRechartsChart({
-  data,
-  prevClose,
-  positive = true,
-  mode = "stockbit",
-}: Props) {
-  const stroke = positive ? "#14b8a6" : "#ef4444";
-  const gradientId = "ihsg-recharts-gradient";
-
-  // ── Pilih data & domain sesuai mode ─────────────
-  const chartData = useMemo(() => {
-    if (mode === "stockbit") return prepareStockbitData(data, prevClose);
-    return data;
-  }, [data, prevClose, mode]);
-
-  const yDomain = useMemo(() => {
-    if (mode === "intraday-only")
-      return computeIntradayDomain(chartData.map((d) => d.price));
-    // stockbit mode: hitung dari data yg sudah disisipi prevClose
-    return computeIntradayDomain(chartData.map((d) => d.price));
-  }, [chartData, mode]);
+export default function IHSGRechartsChart({ data, prevClose }: Props) {
+  const chartData = useMemo(
+    () => prependPrevClose(data, prevClose),
+    [data, prevClose],
+  );
 
   if (data.length < 2) {
     return (
@@ -85,6 +61,12 @@ export default function IHSGRechartsChart({
     );
   }
 
+  const prices = chartData.map((d) => d.price);
+  const basePrice = prevClose ?? prices[0];
+  const { offset, isFlat } = getBaselineSplit(prices, basePrice);
+  const hasUp = offset > 0;
+  const hasDown = offset < 1;
+
   return (
     <div className="h-full w-full" style={{ pointerEvents: "none" }}>
       <ResponsiveContainer
@@ -96,39 +78,60 @@ export default function IHSGRechartsChart({
         <AreaChart
           data={chartData}
           margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
+          accessibilityLayer={false}
         >
           <defs>
-            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
-              <stop offset="0%" stopColor={stroke} stopOpacity={0.3} />
-              <stop offset="100%" stopColor={stroke} stopOpacity={0.02} />
+            {/* Garis: pergantian warna tegas tepat di harga acuan. */}
+            <linearGradient id={STROKE_ID} x1="0" y1="0" x2="0" y2="1">
+              {hasUp && <stop offset={0} stopColor={UP_COLOR} />}
+              {hasUp && <stop offset={offset} stopColor={UP_COLOR} />}
+              {hasDown && <stop offset={offset} stopColor={DOWN_COLOR} />}
+              {hasDown && <stop offset={1} stopColor={DOWN_COLOR} />}
+            </linearGradient>
+            {/* Area samar: memudar ke arah harga acuan. */}
+            <linearGradient id={FILL_ID} x1="0" y1="0" x2="0" y2="1">
+              {hasUp && (
+                <stop offset={0} stopColor={UP_COLOR} stopOpacity={EDGE_OPACITY} />
+              )}
+              {hasUp && (
+                <stop offset={offset} stopColor={UP_COLOR} stopOpacity={BASE_OPACITY} />
+              )}
+              {hasDown && (
+                <stop offset={offset} stopColor={DOWN_COLOR} stopOpacity={BASE_OPACITY} />
+              )}
+              {hasDown && (
+                <stop offset={1} stopColor={DOWN_COLOR} stopOpacity={EDGE_OPACITY} />
+              )}
             </linearGradient>
           </defs>
 
           {/* Hidden axes — required by Recharts for scale computation */}
           <XAxis dataKey="time" hide />
-          <YAxis hide domain={yDomain} />
-
-          {/* Reference line untuk Previous Close */}
-          {prevClose !== null && (
-            <ReferenceLine
-              y={prevClose}
-              stroke="#4B5563"
-              strokeDasharray="4 4"
-              strokeWidth={1.5}
-            />
-          )}
+          <YAxis hide domain={computeDomain(prices)} />
 
           <Area
             type="linear"
             dataKey="price"
-            stroke={stroke}
+            baseValue={basePrice}
+            stroke={isFlat ? UP_COLOR : `url(#${STROKE_ID})`}
             strokeWidth={2.5}
-            fill={`url(#${gradientId})`}
+            fill={`url(#${FILL_ID})`}
+            fillOpacity={1}
             dot={false}
             activeDot={false}
             isAnimationActive={false}
             connectNulls={false}
           />
+
+          {/* Garis putus-putus harga acuan (previous close) */}
+          {prevClose !== null && (
+            <ReferenceLine
+              y={prevClose}
+              stroke="#94a3b8"
+              strokeDasharray="4 4"
+              strokeWidth={1.5}
+            />
+          )}
         </AreaChart>
       </ResponsiveContainer>
     </div>
```

### `src/modules/home/ihsg/components/ihsg-chart-card.tsx`

```diff
diff --git a/src/modules/home/ihsg/components/ihsg-chart-card.tsx b/src/modules/home/ihsg/components/ihsg-chart-card.tsx
index 06fd2d7..ef6c31b 100644
--- a/src/modules/home/ihsg/components/ihsg-chart-card.tsx
+++ b/src/modules/home/ihsg/components/ihsg-chart-card.tsx
@@ -170,7 +170,6 @@ export default function IHSGChartCard({
                 <IHSGRechartsChart
                   data={intraday}
                   prevClose={prevClose}
-                  positive={isUp}
                 />
               </div>
             ) : null}
```


---

## D. Perbarui `AGENTS.md`

- Catat aturan baru agar tidak terulang.

### `AGENTS.md`

```diff
diff --git a/AGENTS.md b/AGENTS.md
index 205d48b..1ee0f52 100644
--- a/AGENTS.md
+++ b/AGENTS.md
@@ -342,11 +342,21 @@ Perbarui `lib/data/trade-holidays.json` **setiap tahun** sebelum Desember. Data
 - Turnstile: daftar endpoint di `CAPTCHA_ENDPOINTS`. Form yang memanggil endpoint tersebut wajib memakai `useTurnstile()` + `<TurnstileWidget key={captcha.widgetKey} …/>`, mengirim `fetchOptions: captcha.fetchOptions`, menonaktifkan tombol saat `!captcha.isReady`, dan memanggil `captcha.reset()` setelah request (token sekali pakai).
 - Error: cek `getSecurityErrorMessage()` lebih dulu, lalu `error.code`. Jangan menyimpulkan dari status 403 saja (captcha juga 403).
 - Lupa password: pesan sukses tetap sama walau email tidak terdaftar.
+- Mode guest di `ProfileDialog` hanya punya satu tombol “Login untuk akses” menuju `/login?callbackUrl=…` (pilihan email/Google ada di halaman itu).
 - Tidak ada halaman `/settings`. Logout, tema, dan link legal ada di `ProfileDialog`. Ganti password lewat lupa password.
 - Teks legal di `modules/legal/data/`; bila data yang dikumpulkan atau penyedia pihak ketiga berubah, perbarui teks **dan** tanggal di `legal-page.tsx`.
 
 - Jangan membuat primitive UI baru (`Input`, `Panel`, dst.) kecuali class-nya **identik** dengan yang sudah ada dan kamu mengganti semua pemakaian yang cocok. Primitive yang tidak dipakai = kode mati.
 
+### 8.3 Dark mode & track
+- `color-scheme` diset per tema di `globals.css`, dan autofill input ditimpa di sana. Jangan dihapus: tanpa itu input jadi putih di dark mode. Widget pihak ketiga ber-iframe diberi `[color-scheme:normal]`.
+- Track progress/range memakai `bg-(--border)`. `--surface-strong` sama dengan `--background`, jadi tidak terlihat bila dipakai sebagai track.
+
+### 8.4 Grafik
+- Tab default `/chart` = `plan` (di `app/chart/page.tsx` **dan** `parseTab` pada `use-chart-page.ts`).
+- Chart line = hijau di atas harga acuan, merah di bawahnya, area samar, dan garis acuan putus-putus. `/chart`: `BaselineSeries` (`trading-style-chart/lib/baseline-options.ts`), acuan = previous close (1D) atau titik pertama range. IHSG: gradient Recharts (`home/ihsg/lib/baseline-split.ts`), acuan = previous close.
+- Recharts: set `accessibilityLayer={false}` pada chart yang tidak boleh memunculkan garis fokus saat diketuk.
+
 ---
 
 ## 9. Dependensi & berkas
```

---

## Verifikasi

```bash
npx tsc --noEmit
npm run lint
npm run build
```

Tidak boleh ada error baru dibanding baseline. Lalu `npm run dev`, cek di lebar ±390px dan ±1280px, light & dark:

- [ ] Dialog profil (belum login): hanya judul, subjudul, tombol “Login untuk akses”; tombol membuka `/login` dan kembali ke halaman asal setelah login.
- [ ] `/login`, `/signup` dark mode: input tetap gelap saat diisi autofill/saved password (cek di Chrome Android); widget Turnstile tidak punya kotak putih.
- [ ] `/chart?symbol=BBRI` membuka tab Plan; `?tab=keystats` tetap membuka Keystats.
- [ ] Ketuk chart Revenue vs Earnings: tidak ada garis tepi; tooltip tetap muncul.
- [ ] Tab Analysis: track rating dan garis Price Target terlihat, dua penanda terlihat.
- [ ] Chart line di 1D, 1W, 1M, 1Y: garis putus-putus, hijau di atas, merah di bawah, label harga benar.
- [ ] Chart candle dan modal trade setup tidak berubah.
- [ ] IHSG: hari naik, turun, dan campuran tampil benar; garis acuan terlihat di light & dark.

## Laporan akhir

Sebutkan file yang diubah, hasil `tsc`/`lint`/`build` sebelum & sesudah, dan item checklist yang gagal atau tidak bisa diuji.
