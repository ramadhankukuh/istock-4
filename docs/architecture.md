# Arsitektur StockGo

## Struktur

```text
src/app/                 halaman tipis dan route API (routing saja)
src/modules/             kode domain per halaman/area produk
src/components/          layout, providers, charts (trading-style-chart: index.tsx + components/ + lib/), ui, dan icons lintas fitur
src/hooks/               hook lintas fitur
src/lib/                 idx, db, redis, server (generic), utils, constants, api, data
src/types/               tipe lintas fitur
docs/                    dokumentasi operasional
```

```text
src/modules/
├─ home/            halaman "/" (ihsg, macro, top-movers, breadth, sector, uma-suspend, news, live)
├─ explore/         halaman "/explore" (global-market, swing-screener)
├─ chart/           halaman "/chart"
├─ portfolio/       halaman "/portfolio"
├─ tools/           halaman "/tools" dan semua "/tools/<slug>" (registry.ts + satu folder per tool;
│                   kerangka halaman kalkulator memakai components/tool-page-layout.tsx)
├─ auth/            halaman "/login", "/signup", dan alur email/password
├─ legal/           halaman "/kebijakan-privasi" dan "/syarat-ketentuan"
└─ not-found/       halaman 404 (dirender app/not-found.tsx)
```

Setiap modul membawa `components/`, `hooks/`, `services/`, `lib/`, `data/`,
dan `types.ts` miliknya sendiri (colocation). `app` hanya routing: `page.tsx`
tipis merender komponen halaman dari `modules/`, dan `route.ts` tipis
mendelegasikan handler HTTP ke `modules/<modul>/services/`. Konfigurasi
segment (`dynamic`, `runtime`, `maxDuration`) tetap berada di route.
Komponen presentasi berada di `components/`, state dan request browser di
`hooks/`. `src/lib/server/` hanya untuk infrastruktur generik lintas modul
seperti proxy ImageKit.

### Aturan dependency antar modul

1. `app/**` boleh impor dari `modules/**`, `components/`, `lib/`, `hooks/`, `types/`.
2. `modules/X/**` boleh impor dari `components/`, `hooks/`, `lib/`, `types/`,
   dan dari dirinya sendiri.
3. Antar modul hanya lewat barrel `index.ts` publik (contoh: `@/modules/portfolio`),
   bukan deep import ke `modules/<x>/components/...`.
4. Sub-modul di dalam `home/` boleh impor `home/types.ts` dan `home/hooks/*`;
   sub-modul tidak impor sub-modul saudara secara langsung.
5. `components/`, `lib/`, `hooks/` tidak boleh impor dari `modules/` (arah
   dependency selalu ke bawah).
6. `*.service.ts` bersifat server-only dan tidak boleh diimpor dari file
   `"use client"`.

### Konvensi penamaan di modules/

| Hal | Aturan |
|---|---|
| Komponen | `components/<nama>.tsx`, export bernama PascalCase |
| Hook | `hooks/use-<nama>.ts` |
| Service server (query DB/scrape/upstream) | `<nama>.service.ts` |
| Fetch client ke route internal | `<nama>.client.ts` |
| Fungsi murni / konfigurasi | `lib/` |
| Data statis | `data/` atau `data.ts` |
| Type modul | `types.ts` di level modul/sub-modul |
| Barrel publik | `index.ts` hanya untuk modul yang dipakai modul lain |

### Menambah fitur baru

- Halaman baru: buat `modules/<nama>/{components,hooks,services,lib}/` dan
  `types.ts`, lalu buat `app/<route>/page.tsx` tipis yang mengimpor komponen
  halaman dari modul.
- Tool baru: buat `modules/tools/<slug>/components/<slug>-page.tsx`, daftarkan
  di `modules/tools/registry.ts`, lalu buat `app/tools/<slug>/page.tsx`.
- Endpoint baru: `app/api/<path>/route.ts` tipis memanggil `*.service.ts` di
  modul terkait; bila memakai cache, tambahkan key/TTL di `lib/redis/keys.ts`
  dan `lib/redis/ttl.ts`.

Panduan gaya kode lengkap ada di `AGENTS.md`.

## Alur data

Yahoo Finance atau IDX diambil service server, diproses, lalu disimpan ke Redis
sebagai cache baca. Histori candle Swing Screener disimpan di Turso. Route API
membaca cache/database, hook browser memanggil route, dan komponen menampilkan
payload tanpa mengubah kontrak response.

| Fitur | Halaman | API utama | Redis key |
|---|---|---|---|
| market overview | `/` | `/api/ihsg`, `/api/macro`, `/api/news`, `/api/stock-summary`, `/api/index-summary`, `/api/stock-info/*`, `/api/market-live` (realtime saat sesi buka; URL worker di `modules/home/live/constants.ts`) | `ihsgData`, `macroIndicators`, `newsItems`, `stockSummary`, `indexSummary`, `stockInfoUma:<n>`, `stockInfoSuspend:<n>:<type|all>`, `marketLive` |
| explore | `/explore` | `/api/explore`, `/api/screener/swing` (wajib login — 401 tanpa sesi) | `swingScreener`, `swingScreener:names` |
| chart | `/chart` | `/api/stock-search`, `/api/chart`, `/api/chart/intraday`, `/api/chart/hourly` | `stockSearch:<QUERY_UPPER>`, `chartIntraday:<CODE>`, `chartHourly:<CODE>` |
| auth | `/login`, `/signup`, `/forgot-password`, `/reset-password/<token>`, `/verify-email/<token>` | `/api/auth/*` (Better Auth + captcha Turnstile) | rate limit di tabel `rate_limit` DB auth |
| portfolio | `/portfolio` | `/api/portfolio` (GET/POST buy/PATCH/DELETE), `/api/portfolio/sell` (POST), `/api/portfolio/brokers` (GET/POST/PATCH/DELETE), `/api/portfolio/transactions` (GET — semua wajib login, 401 tanpa sesi; harga baca `stockSummary`) | `stockSummary` (baca), rate limit `rl:portfolio:<ip>:<window>` |
| foreign flow | `/tools/foreign-flow` | `/api/net-foreign` | `netForeign` |
| konglomerasi | `/tools/konglo-tracker` | `/api/konglo` | `kongloData` |
| news | `/` | `/api/news` | `newsItems` |
| UW tracker | `/tools/uw-tracker` | `/api/logo` and provider data | tanpa cache khusus |
| IPO performance | `/tools/uw-tracker` | `/api/ipo-performance` tidak ada (T1, ditunda oleh user) | tidak ada |
| logo proxy | dipakai lintas fitur | `/api/logo` | tidak ada |

`proxy.ts` dihapus karena gating autentikasi dilakukan client-side melalui
`authClient.useSession` (Better Auth), sementara API sensitif
(`/api/screener/swing`, `/api/portfolio`) dijaga server lewat
`lib/server/require-session.ts` (401 tanpa sesi). Redis adalah cache baca;
Turso candle DB (`TURSO_*`) menyimpan histori screener, dan DB auth terpisah
(`AUTH_TURSO_*`) menyimpan user, sesi, akun, verifikasi, rate limit Better Auth,
serta tabel portfolio per user via Drizzle (`lib/db/schema/`).
Key Redis dan response adalah kontrak.

### Tabel portfolio (DB auth)

`portfolio_broker` (maks 20 per user, unique `(user_id, name_key)`, fee beli/jual
dalam persen), `portfolio_holding` (posisi per `(user_id, symbol, broker_id)`,
kolom `cost_fee` = akumulasi fee beli posisi, FK broker `restrict`), dan
`portfolio_transaction` (riwayat BUY/SELL: snapshot `broker_name`, nominal
`fee_amount`, `avg_price_at_sell` + `realized_pnl` bersih fee hanya untuk SELL,
FK broker `set null`). Satu posisi = satu broker; jual sampai 0 lot menghapus
baris posisi (riwayat tetap).
