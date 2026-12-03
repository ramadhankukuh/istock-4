# Live Market (TradingView Worker) — Brief untuk AI Agent

> Baca `AGENTS.md` dulu. Dokumen ini hanya menambah satu fitur dan **tunduk pada AGENTS.md**.
> Bila ada konflik: jalankan permintaan user, sebut konfliknya, catat di PR.
> **Jangan commit / push / buat PR** sampai user menginstruksikan sendiri.

## 1. Tujuan

Saat **market buka**, dua bagian di Home memakai data realtime dari Cloudflare Worker milik user
(sumber: scanner TradingView, tidak resmi):

| Bagian Home | Sumber saat market buka | Endpoint worker |
|---|---|---|
| Top Movers (Top Gainer, Top Loser, Top Value, Top Volume) | TradingView | `GET {TV_WORKER_URL}/dashboard?limit=5` |
| Stock Breadth (naik / tetap / turun) | TradingView | `GET {TV_WORKER_URL}/summary` |

**Di luar itu, tidak ada yang berubah.** Saat market tutup / libur / TradingView error / worker tidak
dikonfigurasi, semuanya tetap memakai jalur lama (IDX → Redis `stockSummary` lewat `/api/stock-summary`),
persis seperti sekarang. TradingView hanya untuk realtime.

## 2. Kondisi saat ini (hasil membaca repo)

```
Cron 19:05 WIB ─► fetchAndCacheStockSummary()
                    ├─ baca Redis idx:latest-trading-summary (diisi screener/swing/update)
                    └─ tulis Redis `stockSummary` (tanpa TTL)
GET /api/stock-summary ─► baca Redis `stockSummary` (fallback fetch IDX; ?force=1)
HomeDashboard ─► useStockSummary() (1x)
                  ├─ generateLeaderboards(items)  → 7 tab Top Movers
                  └─ <StockBreadthBoard items />  → hitung naik/tetap/turun dari items[].changePct
```

File yang relevan:

- `src/modules/home/components/home-dashboard.tsx` — container; satu-satunya pemanggil `useStockSummary`.
- `src/modules/home/top-movers/lib/stock-summary-leaderboards.ts` — `generateLeaderboards` (top 5).
- `src/modules/home/top-movers/services/stock-summary.service.ts` — `fetchAndCacheStockSummary`.
- `src/modules/home/breadth/components/stock-breadth-board.tsx` — hitung breadth di dalam komponen.
- `src/modules/home/ihsg/lib/market-status.ts` — jam sesi + libur (dipakai UI; lihat §5).
- `src/lib/redis/{keys,ttl}.ts`, `src/lib/env.ts`, `src/lib/rate-limit.ts`, `src/lib/utils/{trading-day,wib,date,format}.ts`.

Tipe yang sudah ada (`modules/home/types.ts`): `StockSummaryItem`, `StockSummaryPayload`.
7 tab Top Movers: `topValue, topGainer, topLoser, topFreq, topVolume, netForeignBuy, netForeignSell`.

> **Redis key `stockSummary` juga dibaca Portfolio untuk harga.** Jangan pernah menulis data TradingView
> ke `stockSummary` atau `idx:latest-trading-summary` (field-nya tidak lengkap dan key itu tanpa TTL).

## 3. Kontrak worker (diturunkan dari kode worker; **verifikasi dulu**, lihat §4)

Semua response sukses: `{ "ok": true, "fetched_at": "<ISO UTC>", ... }`.
Error: `{ "ok": false, "error": "<pesan>" }` dengan status 4xx/5xx (TradingView gagal → 502).
Cache worker 60 detik (`Cache-Control: public, max-age=60`). CORS `*`, hanya GET.

### `/dashboard?limit=5`

```jsonc
{
  "ok": true, "fetched_at": "2026-12-03T03:10:00.000Z",
  "gainers": [Row], "losers": [Row], "value": [Row], "volume": [Row]   // masing-masing ≤ limit
}
```

`Row` (field yang dipakai fitur ini; sisanya abaikan):

| Field Row | Arti | Catatan |
|---|---|---|
| `code` | kode saham, mis. `BBCA` | → `stockCode` |
| `name` | nama perusahaan (deskripsi TradingView, bahasa Inggris) | → `stockName` |
| `change_pct` | persen perubahan | sudah persen; `number \| null` |
| `value` | nilai transaksi (Rp) | `number \| null` |
| `volume` | volume (lembar) | `number \| null` |
| `update_mode` | mode data TradingView | lihat §7 (kemungkinan delayed) |

Filter bawaan worker: `gainers` hanya `change > 0`, `losers` hanya `change < 0`. Tidak ada filter nilai minimum
(sama seperti jalur IDX; jangan menambah `min_value` tanpa persetujuan user).

**Tidak tersedia di worker:** frekuensi transaksi dan foreign buy/sell → tab `topFreq`, `netForeignBuy`,
`netForeignSell` **tidak bisa** diisi dari TradingView.

### `/summary`

```jsonc
{
  "ok": true, "fetched_at": "...",
  "data": { "stocks": 950, "up": 310, "down": 280, "unchanged": 300,
            "total_volume": 0, "total_value": 0, "avg_change_pct": 0.12 }
}
```

Catatan: worker mengabaikan baris dengan `change_pct === null` saat menghitung `up/down/unchanged`,
tetapi `stocks` tetap menghitung semuanya. Maka `up + down + unchanged` bisa **< `stocks`**.

## 4. Langkah 0 — verifikasi kontrak (wajib, sebelum menulis kode)

```bash
curl -s "$TV_WORKER_URL/dashboard?limit=5" | head -c 2000
curl -s "$TV_WORKER_URL/summary"
```

Cocokkan dengan §3. Bila ada perbedaan (nama field, satuan, `change_pct` ternyata desimal bukan persen,
`value` bukan Rupiah), **berhenti dan tanyakan user**. Jangan menebak.

## 5. Desain

### 5.1 Env & konfigurasi

- Tambah `TV_WORKER_URL` (opsional, default `""`) di `lib/env.ts` (`env.tvWorkerUrl`) dan dokumentasikan di `README.md`.
- Kosong = fitur mati, selalu jalur lama. **Jangan menulis URL worker sebagai literal di kode.**
- Konstanta baru (di `modules/home/live/constants.ts`): timeout fetch (mis. 4000 ms), jumlah item (5),
  batas minimum jumlah saham valid (mis. `stocks >= 300`), interval polling FE.

### 5.2 Menentukan "market buka"

Fungsi **murni** `isIdxSessionOpen(now: Date): boolean` di `modules/home/live/lib/`:

- Hari bursa: `isTradingDay(toWIBDateString(now))` dari `lib/utils/trading-day.ts` (Intl, bukan offset manual).
- Jam (WIB, ambil dari `toWIB`):
  - Senin–Kamis: 09:00–12:00 dan 13:30–16:00
  - Jumat: 09:00–11:30 dan 14:00–16:00
- Jam istirahat = **tidak buka** (ikut aturan user: "saat market buka").
- Jangan mengimpor `home/ihsg/lib/market-status.ts` dari sub-modul lain (aturan layering §4 AGENTS).
  Boleh meniru logika sesinya; angkanya harus sama.

### 5.3 Endpoint baru `GET /api/market-live` (kontrak lama tidak disentuh)

`/api/stock-summary` **tidak diubah** (bentuk response & key adalah kontrak).

Resep AGENTS §7.2:

1. `app/api/market-live/route.ts` — tipis: `export const dynamic = "force-dynamic"; export const GET = getMarketLive;`
2. `modules/home/live/services/market-live.service.ts` (baris 1 `import "server-only"`):
   1. `rateLimit` (`prefix: "rl:market-live"`, mis. 30/60 dtk) seperti `ihsg.service.ts`.
   2. `env.tvWorkerUrl` kosong → `{ live: false, reason: "disabled" }`.
   3. `!isIdxSessionOpen(new Date())` → `{ live: false, reason: "market-closed" }`.
   4. (Opsional, disarankan) baca cache Redis `marketLive` (TTL ≈ 30 dtk) agar banyak user tidak memanggil worker berulang.
   5. `Promise.all` fetch `/dashboard?limit=5` dan `/summary`, masing-masing dengan `AbortSignal.timeout(...)`.
   6. Validasi (zod): `ok === true`, array ada, `summary.data.stocks >= MIN`, dan `up + down > 0`
      (belum ada transaksi = data belum valid → fallback). Gagal salah satu → `{ live: false, reason: "tv-error" }`.
   7. Sukses → `{ live: true, ... }` (bentuk di §5.4), tulis cache `marketLive`.
   - **Selalu HTTP 200** untuk kasus `live: false` (FE tidak boleh menampilkan error untuk fallback).
   - `console.error` operasional boleh (tanpa data sensitif). **Jangan** meneruskan pesan error upstream ke client.
3. `modules/home/live/services/market-live.client.ts` — `getJson<MarketLivePayload>("/api/market-live", …)`.
4. Key/TTL baru: `REDIS_KEYS.marketLive = "marketLive"`, `REDIS_TTL.marketLive = 30` + catat di `docs/data-pipeline.md`
   dan `docs/architecture.md`. Jangan mengubah key/TTL yang ada.

### 5.4 Bentuk payload

```ts
// modules/home/live/types.ts
export type LiveMoverItem = {
  stockCode: string;
  stockName: string;
  changePct: number | null;
  value: number | null;
  volume: number | null;
};

export type MarketLivePayload =
  | { live: false; reason: "disabled" | "market-closed" | "tv-error" }
  | {
      live: true;
      source: "tradingview";
      fetchedAt: string;           // fetched_at dari worker (ISO)
      fetchedAtFormatted: string;  // formatWIB(new Date(fetchedAt))
      movers: {
        gainers: LiveMoverItem[];
        losers: LiveMoverItem[];
        value: LiveMoverItem[];
        volume: LiveMoverItem[];
      };
      breadth: { total: number; advancing: number; declining: number; unchanged: number };
    };
```

Pemetaan (fungsi murni, di `lib/` masing-masing sub-modul):

- `breadth`: `total = data.stocks`, `advancing = data.up`, `declining = data.down`,
  `unchanged = data.stocks - data.up - data.down` (baris `change_pct` null dihitung "tetap", sama seperti jalur
  Redis di mana `previous = 0` menghasilkan `changePct = 0`; dengan begitu ketiga persentase tetap berjumlah 100%).
- `changePct`: bulatkan 2 desimal (`Number(x.toFixed(2))`) agar konsisten dengan jalur Redis.
- Baris dengan `code` kosong dibuang.

### 5.5 Frontend

Aturan AGENTS: hook data dipanggil **sekali** di container, hasil dioper via props. React Compiler aktif.

- Hook baru `modules/home/live/hooks/use-market-live.ts` (hook khusus karena ada polling):
  fetch saat mount; bila `live: true`, ulangi tiap ±60 dtk (selaras cache worker) dan **berhenti** saat tab tidak
  terlihat (`document.visibilityState`) atau saat respons `live: false`. Abort saat unmount. Error jaringan = anggap `live: false`.
- `HomeDashboard` memanggil `useMarketLive()` sekali, di samping `useStockSummary()` (yang tetap dipanggil persis seperti sekarang).
- Top Movers saat `live: true`:
  - `topGainer`, `topLoser`, `topValue`, `topVolume` ← `movers.*`, dipetakan ke shape `StockSummaryBoard`
    (`valueLabel` memakai `formatPercent`, `formatCompactRupiah`, `formatCompactId` dari `lib/utils/format`;
    `valueClassName` hijau/merah sama seperti `generateLeaderboards`).
  - `topFreq`, `netForeignBuy`, `netForeignSell` ← tetap dari Redis (`generateLeaderboards`). **Lihat §6 keputusan #1.**
  - `SectionHeading updatedAt` ← `fetchedAtFormatted` saat live; selain itu `stockSummary.lastUpdateFormatted` seperti biasa.
- Breadth: ekstrak penghitungan dari `StockBreadthBoard` ke fungsi murni `breadth/lib/count-breadth.ts`
  (`items → { advancing, unchanged, declining, total }`). Komponen menerima counts; jalur Redis memakai
  `countBreadth(items)`, jalur live memakai `payload.breadth`. **className / DOM / teks UI tidak boleh berubah.**
- Selama `useMarketLive` masih loading, tampilkan data Redis seperti biasa (tanpa skeleton tambahan);
  ganti ke live begitu `live: true` datang. Hindari berkedip: jangan mengosongkan board saat polling berikutnya.
- Tidak menambah badge "LIVE"/elemen UI baru kecuali user setuju (§6 #2).

## 6. Keputusan terbuka — tanyakan ke user, jangan putuskan sendiri

| # | Pertanyaan | Default bila user tidak menjawab |
|---|---|---|
| 1 | Tab `topFreq`, `netForeignBuy`, `netForeignSell` tidak ada di TradingView. Saat live: tetap tampil dari Redis (data penutupan sebelumnya, ada campuran kesegaran), atau disembunyikan? | Tetap dari Redis, tanpa perubahan UI |
| 2 | Perlu penanda visual "LIVE / delayed" di section heading? | Tidak |
| 3 | Jam istirahat (12:00–13:30, Jumat 11:30–14:00) dan setelah tutup 16:00 sampai cron 19:05: data Redis masih kemarin, data TradingView sudah hari ini. Mau tetap pakai Redis (sesuai aturan "hanya saat buka") atau live juga di jam itu? | Hanya saat sesi buka |
| 3b | Tambahkan `min_value` di `/dashboard` agar gainer/loser tidak didominasi saham tidak likuid? | Tidak (sama dengan jalur IDX) |

## 7. Risiko & catatan yang harus diketahui

- **"Realtime" belum tentu realtime.** Scanner TradingView untuk bursa tertentu bisa tertunda (cek `update_mode`
  pada Row, mis. `delayed_streaming_*`). Laporkan nilainya ke user setelah verifikasi §4.
- Endpoint scanner **tidak resmi** dan bisa berubah/diblokir sewaktu-waktu; itu sebabnya fallback Redis wajib selalu jalan.
- Worker publik tanpa autentikasi (CORS `*`). Siapa pun bisa memicu panggilan ke TradingView lewat worker itu.
  Panggil worker hanya dari server (`market-live.service.ts`), jangan dari browser, supaya URL tidak terekspos di bundle.
  Menambah secret header di worker = keputusan user.
- Sepengetahuan penulis, Cache API Cloudflare tidak aktif di domain `*.workers.dev`; bila benar, cache 60 dtk di worker
  tidak bekerja dan setiap hit memicu 1–4 panggilan ke TradingView (`/summary` mengambil sampai 2000 baris).
  Karena itu cache Redis `marketLive` (§5.3 poin 4) disarankan. Bila perlu, rekomendasikan custom domain ke user.
- `lib/data/trade-holidays.json` **berakhir 2026-12-31**; tanggal 2027 belum ada. Setelah itu semua hari kerja
  dianggap hari bursa dan live mode akan aktif di hari libur (TradingView mengembalikan data hari bursa terakhir).
  Ingatkan user untuk mengisi data 2027 (AGENTS §7.5).
- `netForeign` yang dioper ke `IHSGChartCard` dihitung dari `stockSummary` (Redis). Biarkan; di luar lingkup.
- Pemetaan nama: `name` TradingView (Inggris) bisa berbeda dari `StockName` IDX. Wajar; jangan menormalkan.

## 8. Yang dilarang

- Mengubah bentuk response `/api/stock-summary`, key/TTL Redis yang sudah ada, atau menulis data TV ke `stockSummary`.
- Menulis URL worker, Redis key, TTL, atau User-Agent sebagai literal; `process.env` langsung.
- Menambah dependency, `any`, `console.log` debug, komponen/DOM/class baru yang tidak diminta.
- Fetch ke worker dari client; mengimpor file `*.service.ts` dari file `"use client"`.
- Commit / push / PR.

## 9. Verifikasi sebelum menyatakan selesai

```bash
npx tsc --noEmit && npm run lint && npm run build   # catat jumlah error sebelum/sesudah; tidak boleh bertambah
```

Uji perilaku (mock `Date` / set `TV_WORKER_URL` bergantian):

| Skenario | Hasil yang diharapkan |
|---|---|
| Sesi buka + worker sehat | `live: true`; 4 board + breadth dari TV; `updatedAt` = `fetched_at` WIB |
| Sabtu/Minggu, libur, jam istirahat, <09:00, ≥16:00 | `live: false, market-closed`; tampilan identik dengan sebelum fitur |
| Sesi buka + worker timeout / 5xx / `ok:false` / JSON rusak | `live: false, tv-error`; tampilan Redis; **tanpa** pesan error di UI |
| `TV_WORKER_URL` kosong | `live: false, disabled` |
| Sesi buka tapi `up + down = 0` atau `stocks` terlalu kecil | Fallback Redis |
| Total breadth | `advancing + unchanged + declining === total` |
| Tab Network | `/api/stock-summary` 1x; `/api/market-live` 1x saat load, lalu polling hanya saat live & tab terlihat |
| `/api/stock-summary` | JSON, status, header identik dengan sebelumnya |

Di PR/ringkasan akhir, sebut: hasil verifikasi §4, nilai `update_mode`, keputusan §6 yang diambil, dan angka tsc/lint.
