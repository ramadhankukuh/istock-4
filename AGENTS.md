# AGENTS.md — Panduan Wajib untuk AI Agent & Developer StockGo

> Dokumen ini adalah **sumber kebenaran** untuk struktur, arsitektur, penamaan, dan gaya kode StockGo.
> Baca seluruhnya sebelum menyentuh kode. Jika permintaan user bertentangan dengan dokumen ini, **jalankan permintaannya, tapi sebutkan konflik dan catat di PR**.
> Dokumen lain: `docs/architecture.md`, `docs/conventions.md`, `docs/data-pipeline.md`, `docs/how-to/*.md`.

---

## Tentang produk

**StockGo** (dulu iStock) adalah dashboard investasi saham Indonesia di
`https://www.stockgo.web.id`: Home (IHSG, makro, movers, berita), Chart,
Explore (pasar global + Swing Trade Screener, wajib login), Tools, dan
Portfolio (wajib login). Nama merek ditulis `StockGo`; identifier `stockgo`.

Pengecualian yang **sengaja** masih memakai nama lama: folder ImageKit
`kuh/istock` (`lib/server/imagekit-proxy.ts`). Jangan diganti sebelum folder di
ImageKit dipindahkan, atau semua logo saham hilang.

---

## 0. TL;DR (10 aturan emas)

1. **Satu area produk = satu modul** di `src/modules/<nama-modul>/`. Jangan menaruh kode modul di `components/`, `lib/`, atau `app/`.
2. **`app/` hanya routing.** `page.tsx` = merender 1 komponen halaman dari modul. `route.ts` = delegasi 1 handler (≤ ~40 baris).
3. **Layering searah:** `app → modules → components/hooks/lib/types`. Dilarang sebaliknya. Modul **tidak boleh** mengimpor modul lain kecuali lewat `modules/<x>/index.ts`.
4. **Client tidak boleh mengimpor file server** (`*.service.ts`, `lib/db`, `lib/redis`, `lib/idx`, `lib/server`). Client → hook → `*.client.ts` → `/api/*`.
5. **Redis key, TTL, URL, header, dan UA tidak boleh ditulis literal.** Pakai `REDIS_KEYS`, `REDIS_TTL`, `lib/constants/*`.
6. **Jangan ubah `className`/DOM/teks UI** saat refactor. Mengekstrak komponen = salin class **persis**.
7. **Penamaan: `kebab-case` untuk file & folder**, `PascalCase` komponen, `camelCase` fungsi, `UPPER_SNAKE_CASE` konstanta. Identifier = Inggris, teks UI = Indonesia.
8. **Tidak ada `any` baru, tidak ada `console.log` debug, tidak ada dependency baru tanpa persetujuan user.**
9. **Rumus/logika bisnis = fungsi murni di `modules/<m>/lib/`.** Komponen hanya menampilkan.
10. **Sebelum selesai: `npx tsc --noEmit`, `npm run lint`, `npm run build` harus tidak menambah error.** Jangan menyatakan “selesai” bila belum dijalankan.

---

## 1. Stack & fakta teknis

| Hal | Detail |
|---|---|
| Framework | **Next.js 16** (App Router). `params`/`searchParams` adalah **Promise**. `middleware.ts` → `proxy.ts` (proyek ini **tidak memakai** proxy; gating login dilakukan di client lewat `authClient.useSession`, dan API sensitif dijaga server lewat `lib/server/require-session.ts`) |
| React | **19** dengan **React Compiler aktif** (`babel-plugin-react-compiler`). Jangan menambah `useMemo/useCallback` “asal”, jangan mutasi nilai saat render, jangan membaca `ref.current` saat render |
| Styling | **Tailwind v4** + CSS variable token (lihat bagian 8) |
| Auth | **Better Auth** (email+password + Google, verifikasi email wajib) — `src/auth.ts`, `app/api/auth/[...all]`, client `lib/auth-client.ts`; email via **Resend** (`lib/email/`) |
| Data | Yahoo Finance (`yahoo-finance2`), IDX (Trading Summary, Index Summary, UMA, Suspend), RSS, JSON GitHub |
| Penyimpanan | **Redis** = cache baca untuk FE. **Turso (libSQL)** = histori candle IDX (±250 hari/ticker) untuk Swing Screener & Foreign Flow **+ DB auth & portfolio terpisah** (`AUTH_TURSO_*`, akses via Drizzle ORM, schema di `lib/db/schema/`) |
| Grafik | `lightweight-charts` (chart trading), `recharts` (grafik lain) |
| Animasi/Ikon | `framer-motion`, `lucide-react` |
| Validasi | `zod` |
| Deploy | Vercel + Vercel Cron (`vercel.json`) |

**Wajib:** sebelum memakai API Next.js yang tidak kamu yakini, baca `node_modules/next/dist/docs/`. Jangan mengandalkan pengetahuan Next 13/14/15.

---

## 2. Peta folder

```
src/
├─ app/                         ROUTING SAJA
│  ├─ api/<endpoint>/route.ts   tipis: segment config + `export const GET = handler`
│  ├─ <halaman>/page.tsx        merender 1 komponen fitur
│  ├─ tools/<slug>/page.tsx     merender 1 komponen tool
│  ├─ layout.tsx  loading.tsx  globals.css
├─ auth.ts                      konfigurasi Better Auth (tanpa "server-only": CLI memuatnya)
├─ components/                  SHARED, tidak tahu domain fitur
│  ├─ layout/                   site-shell (header + bottom nav), profile-dialog
│  ├─ providers/                theme-provider
│  ├─ icons/                    google-icon
│  ├─ charts/                   mini-sparkline, trading-style-chart/
│  └─ ui/                       accordion, button, card, section-heading,
│                               prompt-state, skeleton, stock-logo, tab-bar,
│                               theme-toggle-button
├─ modules/                    1 folder = 1 area produk (lihat 2.1)
├─ hooks/                       hook generik lintas modul (use-api-resource, use-modal-behavior)
├─ lib/                         utilitas lintas modul (lihat 2.2)
└─ types/                       tipe lintas modul (chart.ts)
docs/                           dokumentasi (jangan taruh doc di root)
```

### 2.1 Daftar modul & kepemilikan

| Modul | Halaman | Catatan |
|---|---|---|
| `home` | `/` | Dashboard Home. Sub-modul: `ihsg`, `macro`, `top-movers`, `breadth`, `sector`, `uma-suspend`, `news`. Container: `home/components/home-dashboard.tsx`; hook & service level halaman di `home/hooks/` + `home/services/`; tipe bersama di `home/types.ts` |
| `explore` | `/explore` | Sub-modul: `global-market` (Global/Komoditas/Mata Uang) dan `swing-screener` (Public API: `index.ts` → `SwingTradePreview`) |
| `chart` | `/chart` | Detail saham (6 tab) |
| `portfolio` | `/portfolio` | Public API: `index.ts` → `PortfolioPage`, `PortfolioSymbolSection` |
| `tools` | `/tools` + `/tools/<slug>` | `registry.ts` (daftar tool), `ToolHeaderCard`, `ToolPageLayout`; Public API: `index.ts`. Sub-folder per tool: `foreign-flow`, `konglo-tracker`, `uw-tracker`, dan 7 kalkulator |
| `auth` | `/login`, `/signup`, `/forgot-password`, `/reset-password/<token>`, `/verify-email/<token>` | Semua memakai `AuthSplitLayout` (berisi `AuthHeader`). Lihat bagian 8.2 |
| `legal` | `/kebijakan-privasi`, `/syarat-ketentuan` | `legal-page.tsx` + `data/` |
| `not-found` | URL tak dikenal (404) | `components/not-found-page.tsx`, dirender `app/not-found.tsx` |

> **Nama sub-modul = domain, bukan URL.** Contoh: kode IHSG ada di `modules/home/ihsg/`, kode Swing Screener ada di `modules/explore/swing-screener/` — bukan tersebar di `components/` atau `lib/`.

### 2.2 Isi `src/lib/` (hanya hal LINTAS modul)

| Path | Isi |
|---|---|
| `lib/redis/` | `redis.ts` (client), `keys.ts` (`REDIS_KEYS`), `ttl.ts` (`REDIS_TTL`), `cache.ts` (`readThrough`) |
| `lib/db/` | `turso.ts` (DB candle), `candles.repository.ts`, `auth-db.ts` (Drizzle client DB auth), `schema/` (tabel Better Auth + portfolio) |
| `lib/email/` | `resend.ts` (client Resend), `auth-emails.ts` (verifikasi & reset), `auth-links.ts` (URL di email), `templates.ts` (template HTML murni) |
| `lib/idx/` | `idx-client.ts` (fetch & mapping IDX Trading Summary), `types.ts` |
| `lib/server/` | **Infrastruktur generik server saja:** `cron-auth.ts`, `trading-day-guard.ts`, `imagekit-proxy.ts`, `require-session.ts` (sesi Better Auth untuk route API). **Bukan** tempat handler modul |
| `lib/api/client.ts` | `getJson<T>()` untuk fetch dari client |
| `lib/constants/` | `http.ts` (User-Agent), `idx.ts` (URL & header IDX), `site-info.ts` (nama & URL produk), `captcha.ts` (endpoint & header Turnstile) |
| `lib/data/` | `trade-holidays.json` (data libur bursa) |
| `lib/utils/` | `cn`, `date`, `format`, `symbol`, `trading-day`, `wib` |
| `lib/` (root) | `auth-client.ts`, `env.ts`, `env.client.ts`, `logo.ts`, `rate-limit.ts`, `site.ts`, `yahoo-finance.ts` |

Aturan: bila sebuah file di `lib/` mengimpor dari `modules/`, atau hanya dipakai satu modul → **pindahkan ke modul itu**.

---

## 3. Anatomi sebuah modul

```
modules/<nama-modul>/
├─ components/        React. 1 komponen utama per file. Sub-komponen privat → subfolder
├─ hooks/             use-*.ts   (gunakan .tsx HANYA jika ada JSX)
├─ services/
│   ├─ <x>.client.ts      dipanggil dari CLIENT (fetch ke /api/*)
│   └─ <x>.service.ts     SERVER-ONLY (Redis/Turso/Yahoo/IDX/HTTP handler). Baris 1: import "server-only"
├─ lib/               fungsi MURNI (tanpa I/O, tanpa React): kalkulasi, formatter, mapper
├─ data/              data statis (json/ts)
├─ constants.ts       konstanta modul
├─ types.ts           tipe modul (JANGAN impor dari file *.service.ts)
└─ index.ts           HANYA bila modul dipakai modul lain (public API)
```

Hanya buat subfolder yang dipakai. Jangan membuat folder/file kosong atau “untuk nanti”.

### Tabel keputusan: “kode ini taruh di mana?”

| Jenis kode | Lokasi |
|---|---|
| Komponen UI umum (tombol, kartu, input, ikon) tanpa pengetahuan domain | `components/ui/` atau `components/icons/` |
| Komponen yang dipakai ≥ 2 modul & generik | `components/…` |
| Komponen milik satu modul | `modules/<m>/components/` |
| Rumus, parser, formatter spesifik satu modul | `modules/<m>/lib/` |
| Formatter/utility yang dipakai ≥ 2 modul | `lib/utils/` |
| Fetch dari browser ke API sendiri | `modules/<m>/services/<x>.client.ts` (pakai `getJson`) atau hook |
| Akses Redis/Turso/Yahoo/IDX, logika handler HTTP | `modules/<m>/services/<x>.service.ts` |
| Handler/service yang dipakai banyak modul & generik | `lib/server/` (jarang!) |
| Tipe satu modul | `modules/<m>/types.ts` |
| Tipe dipakai ≥ 2 modul/komponen shared | `types/<nama>.ts` |
| State + request di browser | `modules/<m>/hooks/use-*.ts` |
| Hook generik | `hooks/` |
| Data statis modul | `modules/<m>/data/` |

---

## 4. Aturan dependensi (layering)

```
app  ──►  modules  ──►  components/ui · hooks · lib · types
                 ✗  modul lain       (kecuali via modules/<x>/index.ts)
components ✗ modules      lib ✗ components/modules      client ✗ file server
```

Contoh benar / salah:

```ts
// ✅ lewat public API
import { ToolHeaderCard } from "@/modules/tools";
import { AddToPortfolioButton } from "@/modules/portfolio";

// ❌ import dalam modul lain (deep path)
import ToolHeaderCard from "@/modules/tools/components/tool-header-card";

// ❌ komponen shared mengimpor modul
import { formatNumber } from "@/modules/chart/lib/formatters"; // di dalam components/charts/*
```

Jika dua modul butuh hal yang sama: (a) pindahkan ke `components/`/`lib/`/`types/` bila generik, atau (b) ekspor lewat `index.ts` modul pemilik. **Jangan** menyalin file antar modul.

`index.ts` modul hanya mengekspor yang memang dipakai modul lain. Jangan membuat barrel `index.ts` untuk semua file.

---

## 5. Penamaan

| Hal | Aturan | Contoh |
|---|---|---|
| File & folder | `kebab-case` (termasuk `.json`) | `trade-holidays.json`, `stock-summary-board.tsx` |
| Komponen React | file kebab-case, export `PascalCase` | `stock-logo.tsx` → `StockLogo` |
| Halaman modul | `<modul>-page.tsx` | `dividend-calculator-page.tsx` |
| Hook | `use-*.ts`, export `useXxx` | `use-macro.ts` |
| Service server | `<nama>.service.ts` | `net-foreign.service.ts` |
| Fetcher client | `<nama>.client.ts` | `macro.client.ts` |
| Fungsi murni | di `lib/`, nama = kata kerja | `simulateARA`, `calculateVar` |
| Konstanta | `UPPER_SNAKE_CASE` | `REDIS_TTL`, `ROW_LIMIT` |
| Tipe | `PascalCase`, tanpa prefix `I`, tanpa suffix `Type` | `SwingScreenerPayload` |
| Route handler (di service) | `get<Nama>` / `post<Nama>` | `getIhsg`, `getHourlyChart` |
| Folder modul | domain/area produk, singular/jelas, kebab-case | `konglo-tracker` |
| Bahasa | identifier **Inggris**; teks UI **Indonesia**; komentar boleh Indonesia | — |
| URL route | **jangan diubah** (campur ID/EN sudah kontrak) | `/kebijakan-privasi` |

`*.service.ts` = server-only (baris 1 `import "server-only"`); fungsi murni tidak boleh memakai suffix `.service`.

Dilarang: `utils2.ts`, `helpers.ts` (terlalu generik), `new-`/`old-`/`copy`/`final`, nama folder `New folder`, file huruf besar/kecil yang hanya beda kapital (`IHSGChartCard.tsx` vs `ihsg-chart-card.tsx` — rusak di Windows/macOS).

---

## 6. Konvensi kode

### 6.1 TypeScript
- `strict`; tidak ada `any` baru. Gunakan `unknown` + penyempitan tipe, atau tipe eksplisit. `catch (error: unknown)`.
- Gunakan `import type { … }` untuk impor tipe saja.
- Impor memakai alias `@/…`. Relatif: `./x` untuk file di folder yang sama; `../x` satu level boleh hanya di dalam modul/sub-modul yang sama; `../../` atau lebih dilarang — pakai alias. Lintas modul selalu alias dan hanya lewat `index.ts`.
- Satu tanggung jawab per file. **Batas lunak 250 baris/file**; di atas itu pertimbangkan memecah.
- Hindari `enum`; pakai union literal (`"1D" | "1W"`).
- Hindari angka/string ajaib → konstanta bernama di atas file atau `constants.ts`.

### 6.2 React / Next
- Default **Server Component**. Tambah `"use client"` hanya jika perlu state/effect/event/browser API, dan sedekat mungkin ke daun pohon.
- `page.tsx` tipis:
  ```tsx
  import DividendCalculatorPage from "@/modules/tools/dividend-calculator/components/dividend-calculator-page";
  export default function DividendCalculatorRoute() { return <DividendCalculatorPage />; }
  ```
- Komponen: props bertipe eksplisit, satu komponen utama per file, tidak mendefinisikan komponen **di dalam** komponen lain (menyebabkan re-mount).
- Data dari API di client → hook di `modules/<m>/hooks/` yang memakai `useApiResource` (`hooks/use-api-resource.ts`) bila pola fetch-sekali; hook khusus bila ada interval/dependensi/paralel.
- Memanggil hook data **sekali** di container (mis. `HomeDashboard`) lalu oper hasilnya ke komponen presentasional. Jangan memanggil hook yang sama di beberapa komponen anak (request ganda).
- `useEffect` + `setState`: pola `Promise.resolve().then(() => setState(...))` sengaja dipakai agar lolos `react-hooks/set-state-in-effect`. Pertahankan di dalam hook generik; jangan disebar.
- Modal: pakai `useModalBehavior(open, onClose, { lockScroll })`. Jangan menulis ulang lock-scroll/Escape manual.
- Gambar: `next/image` bila memungkinkan; `<img>` hanya bila ada alasan (beri komentar `eslint-disable` + alasan).

### 6.3 Route API (`app/api/**/route.ts`)
Route **hanya**: segment config + delegasi. Segment config (`dynamic`, `runtime`, `maxDuration`) **harus literal di file route** (tidak boleh re-export).

```ts
// app/api/ihsg/route.ts
import { getIhsg } from "@/modules/home/ihsg/services/ihsg.service";

export const dynamic = "force-dynamic";
export const GET = getIhsg;
```

Handler di `modules/<m>/services/<x>.service.ts` (baris 1 `import "server-only"`), urutan: rate-limit (bila memanggil pihak ketiga) → validasi param → ambil data (cache → sumber) → bentuk `NextResponse`. Logika data (transformasi, loop, fetch ke pihak ketiga) sebaiknya fungsi terpisah, bukan inline di handler.

**Kontrak:** bentuk response, status code, header cache, dan URL **tidak boleh berubah** tanpa persetujuan user.

### 6.4 Redis / cache
```ts
import { REDIS_KEYS } from "@/lib/redis/keys";
import { REDIS_TTL } from "@/lib/redis/ttl";
import { readThrough } from "@/lib/redis/cache";

const data = await readThrough(REDIS_KEYS.stockSearch(q), REDIS_TTL.stockSearch, () => load(q));
```
- Key/TTL baru **wajib** ditambahkan ke `keys.ts` / `ttl.ts`, dan didokumentasikan di `docs/data-pipeline.md`.
- **Mengubah nilai key/TTL yang sudah ada dilarang** (cache production akan putus).
- Key tanpa TTL (`indexSummary`, `stockSummary`, `netForeign`, `kongloData`, `swingScreener:names`) sengaja: ditulis cron, bukan kedaluwarsa.

### 6.5 Cron
```ts
import { isCronAuthorized, unauthorizedResponse } from "@/lib/server/cron-auth";
import { tradingDayGuard } from "@/lib/server/trading-day-guard";

export const GET = handle; export const POST = handle;   // bila memang dipakai keduanya
async function handle(req: Request) {
  if (!isCronAuthorized(req)) return unauthorizedResponse();
  const skip = tradingDayGuard(req, "<alasan>"); if (skip) return skip;
  // …
}
```
- Cron baru: route `.../update/route.ts` + daftarkan di `vercel.json` + dokumentasikan di `docs/data-pipeline.md` (jadwal UTC **dan** WIB, serta ketergantungan urutan).
- `CRON_SECRET` kosong = endpoint terbuka. Pastikan terisi di production.

### 6.6 Waktu & simbol
- Semua perhitungan jam bursa memakai `lib/utils/wib.ts` (`toWIB`, `formatDateWIB`, `isIdxSessionTime`). **Jangan** memakai `new Date().getHours()` (jam lokal browser).
- Simbol IDX: `lib/utils/symbol.ts` (`normalizeIdxSymbol`, `stripJk`). Jangan menulis ulang `.toUpperCase() + ".JK"`.
- Libur bursa: `lib/data/trade-holidays.json` + `lib/utils/trading-day.ts`.

### 6.7 Error & logging
- Jangan menelan error diam-diam. Server: kembalikan response error yang jelas + `console.error` operasional (boleh). Client: tampilkan state error (bukan layar kosong).
- Dilarang `console.log` debug, kode di-comment-out, dan `TODO` tanpa konteks. Gunakan `// TODO(<nama>): <alasan>` bila benar-benar perlu.
- Jangan pernah log secret / token / email user.

### 6.8 Environment
- Env server dibaca lewat `lib/env.ts`; env publik `NEXT_PUBLIC_*` lewat `lib/env.client.ts` (harus ditulis literal agar disisipkan Next.js). Jangan `process.env.X` tersebar. Env baru → tambahkan di `env.ts` **dan** dokumentasikan di `README.md`.

### 6.9 Komentar & dokumentasi kode
- Komentar menjelaskan **kenapa**, bukan **apa**. Hapus komentar yang basi.
- Fungsi/service publik yang punya efek samping (tulis Redis/Turso, fetch eksternal) diberi JSDoc 1–3 baris: tujuan, input, efek samping.

---

## 7. Resep (ikuti persis)

### 7.1 Tool baru (kalkulator/tracker)
1. `modules/tools/<slug>/lib/<rumus>.ts` — fungsi murni.
2. `modules/tools/<slug>/components/<slug>-page.tsx` — UI. Halaman kalkulator **WAJIB** memakai `ToolPageLayout` dari `@/modules/tools` (header + kartu "Tentang" + accordion); tracker dengan kerangka berbeda boleh menyusun sendiri.
3. `app/tools/<slug>/page.tsx` — render komponen (1 baris isi).
4. Tambah entri di `modules/tools/registry.ts` (`slug`, `title`, `description`, `category`, `icon`).
5. Butuh data server → lihat 7.2.

### 7.2 Endpoint API baru
1. Tambah key/TTL (bila pakai cache) di `lib/redis/{keys,ttl}.ts`.
2. `modules/<m>/services/<x>.service.ts` (`import "server-only"` di baris 1) → `export async function getX(req)`.
3. `app/api/<x>/route.ts` → segment config + `export const GET = getX`.
4. `modules/<m>/services/<x>.client.ts` → `getJson<T>("/api/<x>", { errorMessage })`.
5. `modules/<m>/hooks/use-<x>.ts` → `useApiResource(...)`.
6. Dokumentasikan di `docs/architecture.md` (tabel modul → API → Redis key).

### 7.3 Section baru di Home
Komponen di `modules/home/<sub-modul>/components/`, data lewat hook dipanggil di `HomeDashboard` (sekali), header memakai `SectionHeading` (`components/ui`).

### 7.4 Halaman baru
`app/<url>/page.tsx` (tipis) + `modules/<modul>/components/<domain>-page.tsx` + (opsional) `loading.tsx`. Tambah link nav di `components/layout/site-shell.tsx` bila perlu (jumlah item nav harus cocok dengan `grid-cols-5` di bottom nav — jangan ubah tampilan tanpa izin).

### 7.5 Menambah/ubah data tahunan
Perbarui `lib/data/trade-holidays.json` **setiap tahun** sebelum Desember. Data saat ini berakhir **2026-12-31**; setelah itu semua hari kerja dianggap hari bursa.

---

## 8. UI & styling

- **Token warna lewat CSS variable**, bukan hex: `bg-(--surface)`, `bg-(--surface-strong)`, `border-(--border)`, `ring-(--ring)`, `text-(--accent)`, `shadow-(--shadow-soft)`, `text-foreground`, `text-muted`. Dark mode lewat variable di `globals.css` — jangan tulis `dark:` untuk warna yang sudah ada token-nya.
- Sintaks Tailwind v4: `bg-(--surface)` (kurung), bukan `bg-[var(--surface)]`.
- Gabungkan class kondisional dengan `cn()` (`lib/utils/cn.ts`).
- Pola yang sering muncul — **pakai class persis ini bila membuat yang serupa**:
  - Kartu: `rounded-2xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow-soft)`
  - Input: `mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)`
  - Label: `block text-xs font-medium text-muted`
- Ukuran, spacing, dan urutan DOM komponen yang sudah ada **tidak boleh diubah** kecuali diminta.
- Mobile-first; cek lebar ±390px dan ±1280px, light & dark.
- Teks UI Bahasa Indonesia; angka/mata uang/tanggal pakai `id-ID` (`Intl`/`toLocaleString("id-ID")`).
### 8.1 Liquid glass (bottom nav)
- Pakai class `.liquid-glass` (`globals.css`); token `--glass-nav-*` untuk light & dark.
- Nilai `blur()` ditulis literal, `-webkit-backdrop-filter` **sebelum** `backdrop-filter`, di dalam `@supports`. Tanpa dukungan → latar hampir solid.
- Jangan memberi `transform`, `filter`, `opacity` < 1, atau `overflow: hidden` pada induk nav: blur berhenti menembus konten.
- Jangan memakai filter SVG di `backdrop-filter` (hanya jalan di Chromium).
- `--glass` (header) berbeda dan sengaja solid.
- Bottom nav hanya tampil di path yang persis sama dengan navItems (`lib/site.ts`).

### 8.2 Autentikasi & keamanan
- Halaman: `/login` dan `/signup` terpisah; `callbackUrl` diteruskan antar keduanya dan selalu lewat `sanitizeCallbackUrl`.
- Halaman auth baru: tambahkan ke `AUTH_ROUTES` (`site-shell.tsx`) dan bungkus dengan `AuthSplitLayout`. Header hanya logo (tengah) + toggle tema (kanan).
- Link email dibuat `buildAuthLink()` → `<BETTER_AUTH_URL>/verify-email/<token>` dan `/reset-password/<token>`. **Jangan** mengirim URL `/api/auth/...` ke user.
- Turnstile: daftar endpoint di `CAPTCHA_ENDPOINTS`. Form yang memanggil endpoint tersebut wajib memakai `useTurnstile()` + `<TurnstileWidget key={captcha.widgetKey} …/>`, mengirim `fetchOptions: captcha.fetchOptions`, menonaktifkan tombol saat `!captcha.isReady`, dan memanggil `captcha.reset()` setelah request (token sekali pakai).
- Error: cek `getSecurityErrorMessage()` lebih dulu, lalu `error.code`. Jangan menyimpulkan dari status 403 saja (captcha juga 403).
- Lupa password: pesan sukses tetap sama walau email tidak terdaftar.
- Mode guest di `ProfileDialog` hanya punya satu tombol “Login untuk akses” menuju `/login?callbackUrl=…` (pilihan email/Google ada di halaman itu).
- Tidak ada halaman `/settings`. Logout, tema, dan link legal ada di `ProfileDialog`. Ganti password lewat lupa password.
- Teks legal di `modules/legal/data/`; bila data yang dikumpulkan atau penyedia pihak ketiga berubah, perbarui teks **dan** tanggal di `legal-page.tsx`.

- Jangan membuat primitive UI baru (`Input`, `Panel`, dst.) kecuali class-nya **identik** dengan yang sudah ada dan kamu mengganti semua pemakaian yang cocok. Primitive yang tidak dipakai = kode mati.

### 8.3 Dark mode & track
- `color-scheme` diset per tema di `globals.css`, dan autofill input ditimpa di sana. Jangan dihapus: tanpa itu input jadi putih di dark mode. Widget pihak ketiga ber-iframe diberi `[color-scheme:normal]`.
- Track progress/range memakai `bg-(--border)`. `--surface-strong` sama dengan `--background`, jadi tidak terlihat bila dipakai sebagai track.

### 8.4 Grafik
- Tab default `/chart` = `plan` (di `app/chart/page.tsx` **dan** `parseTab` pada `use-chart-page.ts`).
- Chart line = hijau di atas harga acuan, merah di bawahnya, area samar, dan garis acuan putus-putus. `/chart`: `BaselineSeries` (`trading-style-chart/lib/baseline-options.ts`), acuan = previous close (1D) atau titik pertama range. IHSG: gradient Recharts (`home/ihsg/lib/baseline-split.ts`), acuan = previous close.
- Recharts: set `accessibilityLayer={false}` pada chart yang tidak boleh memunculkan garis fokus saat diketuk.

---

## 9. Dependensi & berkas

- **Dilarang menambah dependency** (`npm i`) tanpa persetujuan eksplisit user. Cek dulu apakah `lucide-react`, `zod`, `recharts`, `framer-motion`, atau utilitas bawaan sudah cukup.
- Jangan commit: `.env*`, `.refactor-*`, screenshot, salinan folder (`New folder/`, `*-copy`, `*.bak`), build output.
- Pindah/rename file pakai `git mv` agar history terjaga.
- Hapus file yang tidak terpakai **setelah** `grep -rn "<nama>" src` membuktikan tidak ada importer (cek juga `next/dynamic`).
- Jangan membuat folder/file kosong, placeholder, atau duplikat “versi lama”.

---

## 10. Quality gates (wajib sebelum menyatakan selesai)

```bash
npx tsc --noEmit
npm run lint
npm run build
```

- Tidak boleh menambah error lint/TS baru. Catat angka sebelum & sesudah.
- Perubahan UI: bandingkan visual halaman terkait (light/dark, mobile/desktop) dengan sebelum perubahan.
- Perubahan API: pastikan JSON response, status code, dan header tetap sama (curl/`/api/...` sebelum vs sesudah).
- Perubahan cache: verifikasi key & TTL tidak berubah.
- Hook data baru: di tab Network, setiap endpoint dipanggil **tepat 1 kali** saat halaman dimuat (bukan berulang).

### Commit
- Satu perubahan logis = satu commit. Format: `type(scope): ringkasan`, tipe: `feat`, `fix`, `refactor`, `chore`, `docs`.
- Jangan campur refactor besar dengan fitur baru dalam satu commit.

---

## 11. Anti-pola (jangan lakukan; jangan ditiru dari kode lama)

| ❌ Jangan | ✅ Lakukan |
|---|---|
| Logika bisnis/rumus di dalam komponen | Fungsi murni di `modules/<m>/lib/` |
| Fetch ke pihak ketiga langsung di `route.ts` | Service di `modules/<m>/services/` |
| `process.env.X` langsung | `lib/env.ts` |
| Literal `"ihsgData"`, `300`, `"Mozilla/5.0 …"` | `REDIS_KEYS`, `REDIS_TTL`, `lib/constants/http.ts` |
| Menyalin helper (`toWIB`, `normalizeSymbol`, `GoogleIcon`, `StockLogo`) | Impor yang sudah ada |
| Komponen didefinisikan di dalam komponen lain | File/top-level sendiri |
| `generateX()` dipanggil di dalam `.map` | Hitung sekali di luar loop |
| Memanggil hook data yang sama di banyak anak | Panggil di container, oper via props |
| Menambah kategori/fitur “untuk jaga-jaga” | Bangun hanya yang diminta |
| Import deep ke modul lain | `modules/<x>/index.ts` |
| `any`, `// @ts-ignore`, `eslint-disable` tanpa alasan | Tipe benar; bila terpaksa beri komentar alasan |
| Membaca `ref.current` / `Date.now()` saat render | Hitung di effect/handler atau lewat state |
| Mengubah Redis key, URL API, bentuk response “sekalian rapikan” | Tanyakan user dulu |

---

## 12. Utang teknis yang diketahui (jangan dijadikan contoh)

File besar yang **sebaiknya dipecah** bila disentuh (tanpa mengubah tampilan):

| File | Baris | Rencana |
|---|---:|---|
| `modules/chart/services/chart-data.service.ts` | ±350 | `mappers/*` + `lib/parsers.ts`; jangan ubah `validateResult:false` |
| `modules/explore/swing-screener/services/screener-update.service.ts` | ±275 | `ingestion.service.ts`, `screener-publish.service.ts`; satukan handler `GET`/`POST` |
| `modules/explore/global-market/services/explore-data.service.ts` | ±290 | kategori `indonesia` tidak ditampilkan (cek konsumen `/api/explore` sebelum menghapus) |

`components/charts/trading-style-chart/` sudah dipecah (lib + overlay JSX), tetapi **efek tunggal di `index.tsx` sengaja dipertahankan**: urutan operasi (createChart → setData → price lines → computeZone → double rAF) dan array dependency `[candles, dark, range, style, intraday, intradayDate, hourly, previousClose, tradeSetup]` **jangan diubah**.

Masalah fungsional yang diketahui (jangan “diam-diam diperbaiki”; tanyakan user):

- `/api/ipo-performance` **tidak ada**, padahal dipanggil FE (bagian Performa IPO di UW Tracker). Ditunda oleh user.
- `trade-holidays.json` berakhir 2026-12-31; diisi manual oleh user.
- Status pasar di `modules/home/ihsg/lib/market-status.ts` memakai jam **browser**, bukan WIB.
- Di lebar 768–1023px header mobile dan desktop tampil bersamaan (`md:block` vs `lg:hidden` di `site-shell.tsx`).
- Judul/badge “2016–2026” di panel makro hard-coded untuk semua indikator.
- `stock-summary`, `index-summary`, `konglo` (cron) tidak punya guard hari bursa.
- Lint: 59 masalah legacy (52 `no-explicit-any` + 5 `react-hooks/set-state-in-effect` + 2 warning `no-img-element`). Jangan menambah; boleh dikurangi saat file tersebut memang sedang diubah.

---

## 13. Checklist PR (salin ke deskripsi)

```
- [ ] Lokasi file sesuai bagian 2–3 (kode modul di modules/, bukan di components/lib)
- [ ] Layering aman (tidak ada client→server, modul→modul deep import, lib→modules)
- [ ] Penamaan sesuai bagian 5
- [ ] Tidak ada literal Redis key/TTL/URL/UA; env lewat lib/env.ts
- [ ] Tidak ada any/console.log/kode mati/file kosong baru
- [ ] Tidak ada dependency baru (atau sudah disetujui user)
- [ ] className & DOM komponen lama tidak berubah (atau perubahan disengaja dicatat)
- [ ] tsc, lint, build tidak menambah error (angka sebelum/sesudah dicatat)
- [ ] Visual dicek (light/dark, mobile/desktop) bila menyentuh UI
- [ ] Response API/Redis key/TTL tidak berubah (atau disetujui user)
- [ ] Dokumentasi diperbarui (docs/architecture.md, docs/data-pipeline.md, README bila env baru)
```

---

## 14. Bila ragu

1. Cari pola serupa yang sudah ada di repo dan ikuti — **kecuali** itu tercantum di bagian 11–12 (utang teknis).
2. Pilih opsi yang **tidak mengubah tampilan/perilaku**.
3. Tidak yakin apakah perubahan memengaruhi tampilan/kontrak API/cache → **jangan lakukan**, catat sebagai catatan/pertanyaan untuk user.
4. Jangan mengarang endpoint, tabel, atau field yang tidak ada di kode. Jika data yang dibutuhkan tidak ada, tanyakan.
