# SPEC — Portfolio Multi-Broker, Buy/Sell, Fee, Preview Card, Redesain

> Untuk AI agent & developer StockGo. Taruh di `docs/portfolio-broker-spec.md`.
> **Wajib baca `AGENTS.md` dulu** (sumber kebenaran struktur & gaya kode). Dokumen ini hanya menambah spesifikasi fitur; bila bertentangan dengan `AGENTS.md`, ikuti permintaan di dokumen ini, **sebutkan konfliknya di deskripsi PR**.
> Bahasa: identifier Inggris, teks UI Indonesia, angka/mata uang `id-ID`.

---

## 0. Aturan main (ringkas dari AGENTS.md yang paling relevan)

1. Semua kode fitur ada di `src/modules/portfolio/`. `app/` hanya routing tipis.
2. Rumus = **fungsi murni** di `modules/portfolio/lib/` (tanpa I/O, tanpa React).
3. Client tidak boleh mengimpor `*.service.ts`, `lib/db`, `lib/redis`. Alur client: komponen → hook → `*.client.ts` → `/api/*`.
4. Modul lain (mis. `chart`) hanya boleh mengimpor lewat `modules/portfolio/index.ts`.
5. Hook data dipanggil **sekali** di container, hasilnya dioper ke komponen anak. Setiap endpoint dipanggil tepat 1x saat halaman dimuat.
6. Tidak ada `any`, tidak ada `console.log` debug, **tidak ada dependency baru** (cukup `lucide-react`, `recharts`, `framer-motion`, `zod`, `drizzle-orm`).
7. Warna lewat token CSS (`bg-(--surface)`, `border-(--border)`, `text-muted`, …). Hijau/merah P/L memakai `text-emerald-500` / `text-red-500` seperti kode yang ada. Class kartu/input/label ikuti pola di AGENTS.md §8.
8. Modal pakai `useModalBehavior`. Komponen React Compiler-safe (jangan `useMemo/useCallback` asal, jangan mutasi saat render).
9. Batas lunak 250 baris/file → pecah file bila lewat.
10. File baru `kebab-case`; service server baris 1 `import "server-only"`.
11. **Quality gates sebelum menyatakan selesai:** `npx tsc --noEmit`, `npm run lint`, `npm run build`. Catat jumlah error sebelum & sesudah.
12. **Jangan menjalankan `db:push` / migrasi ke database production.** Siapkan SQL/langkahnya, lalu minta user yang menjalankan.

---

## 1. Kondisi saat ini (baseline)

- `portfolio_holding`: unique `(user_id, symbol)`, kolom `lots`, `avg_price`. Tidak ada broker.
- `POST /api/portfolio` = upsert: simbol sama → `mergeAverage`.
- Tidak ada fitur jual. `Edit` menimpa lot & harga rata-rata.
- Tombol `AddToPortfolioButton` dipasang di `modules/chart/components/chart-page.tsx` (di bawah `ChartPanel`), membuka `HoldingFormModal`.
- Harga pasar diambil dari cache Redis `REDIS_KEYS.stockSummary` (`close`). Tidak perlu key/TTL Redis baru.
- File yang ada: `types.ts`, `lib/portfolio-math.ts`, `lib/portfolio-schemas.ts`, `services/portfolio.service.ts`, `services/portfolio.client.ts`, `hooks/use-portfolio.ts`, `components/{add-to-portfolio-button,holding-form-modal,holding-row,portfolio-page}.tsx`.

---

## 2. Keputusan produk (FINAL — jangan diubah tanpa tanya user)

| # | Keputusan |
|---|---|
| D1 | Satu posisi = `(user, symbol, broker)`. Lot & harga rata-rata dihitung **per broker**. |
| D2 | Broker: nama bebas, **maks 50 karakter**, maks **20 broker per user**. Unik per user, **tidak peduli huruf besar/kecil & spasi berlebih**. |
| D3 | Form Buy: dropdown berisi **semua broker milik user** (walau belum punya posisi di saham itu), plus opsi "Broker baru…" yang memunculkan input teks. Bila nama yang diketik **sudah ada** → tolak: "Broker sudah ada, pilih dari dropdown." Bila belum ada broker sama sekali → langsung tampil input. |
| D4 | Buy saham+broker yang sama → rata-rata harga digabung. Beda broker → **tidak** digabung di data, tetapi **digabung (rata-rata tertimbang) di preview card**. |
| D5 | Sell selalu per broker. Metode **average cost**: jual mengurangi lot, **harga rata-rata tidak berubah**. Menghasilkan **realized P/L**. |
| D6 | Jual sampai lot 0 → baris posisi **dihapus**; riwayat transaksi & realized P/L **tetap**. Beli lagi setelahnya = posisi baru, rata-rata mulai dari awal. |
| D7 | Fee beli/jual **opsional, default 0**. Disimpan **persen di setting broker** (default form), bisa ditimpa per transaksi di form. Yang disimpan di transaksi adalah **nominal rupiah** (snapshot), jadi mengubah setting broker tidak mengubah riwayat. |
| D8 | **Fee tidak masuk harga rata-rata.** Harga rata-rata = harga yang diinput user (cocok dengan aplikasi broker). Fee dicatat terpisah dan dipakai di hitungan P/L bersih. |
| D9 | Halaman portfolio punya tombol per posisi: **Buy, Sell, Edit (lot, broker, harga), Hapus**. |
| D10 | **Edit = koreksi manual.** Tidak membuat transaksi, tidak menghasilkan realized P/L. Ganti broker ke broker yang sudah punya posisi saham yang sama → **gabung** (hitung ulang rata-rata) dengan dialog konfirmasi. |
| D11 | **Hapus = salah input.** Menghapus posisi **dan** semua transaksi `(user, symbol, broker)` itu, sehingga tidak masuk realized P/L. Dialog konfirmasi wajib menjelaskan ini dan menyarankan "Sell" bila memang menjual. |
| D12 | Broker **tetap ada** setelah posisinya terjual/terhapus. Broker baru bisa dihapus/rename lewat setting broker. **Hapus broker hanya boleh bila tidak ada lot aktif** di broker itu. Riwayat transaksi menyimpan snapshot nama broker. |
| D13 | Preview card muncul di bawah tombol "Add to Your Portfolio" pada `/chart` bila user punya lot aktif di saham itu (muncul juga saat halaman dibuka, bukan hanya setelah add). |
| D14 | Halaman `/portfolio` didesain ulang + ada tab **Setting Broker** (nama, fee beli %, fee jual %). |

---

## 3. Aturan bisnis & rumus (fungsi murni, `lib/portfolio-math.ts` + file baru bila perlu)

Konstanta: `SHARES_PER_LOT = 100`. Uang dibulatkan ke rupiah utuh **hanya** pada nominal fee (`Math.round`). Harga rata-rata tetap float (tampil 2 desimal).

### 3.1 Fungsi yang harus ada

```ts
feeFromPercent(tradeValue: number, feePercent: number): number
// Math.round(tradeValue * feePercent / 100); feePercent 0 / undefined → 0

mergeAverage(oldLots, oldAvg, addedLots, addedAvg): { lots, avgPrice }   // SUDAH ADA, pertahankan

applyBuy(position: { lots; avgPrice; costFee }, buy: { lots; price; feeAmount }):
  { lots; avgPrice; costFee }
// avg = mergeAverage; costFee += feeAmount

applySell(position: { lots; avgPrice; costFee }, sell: { lots; price; feeAmount }):
  { remainingLots; avgPrice; remainingCostFee; allocatedBuyFee;
    realizedGross; realizedNet; closed: boolean }
// sell.lots > position.lots → lempar error (validasi juga di server)
// allocatedBuyFee = costFee * sell.lots / position.lots
// realizedGross   = (sell.price - avgPrice) * sell.lots * 100
// realizedNet     = realizedGross - sell.feeAmount - allocatedBuyFee
// remainingCostFee = costFee - allocatedBuyFee ; avgPrice TIDAK berubah
// closed = remainingLots === 0

aggregatePositions(positions: Array<{ lots; avgPrice; costFee }>):
  { lots; avgPrice; costFee }
// avg tertimbang: sum(lots*avg)/sum(lots); lots 0 → avg 0

mergeOnBrokerChange(a, b): { lots; avgPrice; costFee }   // = aggregatePositions([a,b])

scaleCostFee(costFee, oldLots, newLots): number
// dipakai saat Edit lot: costFee * newLots / oldLots
```

Perhitungan tampilan (sudah ada, pertahankan nama): `holdingValue`, `holdingCost`, `pnl`, `pnlPercent`, `totalSummary`. Tambahkan varian yang memperhitungkan `costFee`:

- **Unrealized P/L (bersih fee beli)** = `nilai pasar − modal (lot×100×avg) − costFee`. Fee jual yang belum terjadi **tidak** dipotong.
- **P/L %** = unrealized P/L / `modal` (penyebut = modal saja, tanpa `costFee`). Bila fee 0, semua angka harus identik dengan perilaku lama dan aplikasi broker.
- **Realized P/L total** = jumlah `realizedPnl` semua transaksi SELL user.

### 3.2 Alur jual sebagian (acuan test)

**Contoh A — tanpa fee, multi broker**
1. Buy BBRI 10 lot @3.000 (Stockbit), lalu 5 lot @2.900 (Stockbit) → 15 lot, avg **2.966,6667**.
2. Sell 6 lot @3.200 (Stockbit) → sisa **9 lot**, avg tetap 2.966,6667. Realized = (3.200 − 2.966,6667) × 6 × 100 = **+140.000**.
3. Buy 5 lot @3.100 (Ajaib) → posisi Ajaib terpisah.
4. Preview card (gabungan) → **14 lot**, avg = (9×2.966,6667 + 5×3.100)/14 = **3.014,2857**.

**Contoh B — dengan fee**
1. Buy 10 lot @3.000 (Stockbit), fee beli 0,15% → nilai 3.000.000, fee **4.500** → `costFee = 4.500`.
2. Sell 4 lot @3.200, fee jual 0,25% → nilai 1.280.000, fee jual **3.200**.
   - `allocatedBuyFee = 4.500 × 4/10 = 1.800`
   - `realizedGross = (3.200 − 3.000) × 400 = 80.000`
   - `realizedNet = 80.000 − 3.200 − 1.800 = 75.000`
3. Sisa **6 lot**, avg 3.000, `costFee = 2.700`.

**Contoh C — jual habis**
Sell semua lot yang tersisa → `closed = true` → baris posisi dihapus, transaksi SELL tersimpan, broker tetap ada. Buy lagi di broker yang sama = baris baru (avg & costFee mulai dari nol).

**Contoh D — beli lagi setelah jual sebagian**
Posisi 9 lot @2.966,6667 → Buy 5 lot @3.000 → avg = (9×2.966,6667 + 5×3.000)/14 (hanya dari **sisa** lot, bukan lot awal).

### 3.3 Edge case wajib ditangani
- Sell > sisa lot → 400 "Lot melebihi sisa posisi (X lot)."
- Dua request jual bersamaan: update posisi harus kondisional (`WHERE id=? AND user_id=? AND lots >= ?`) di dalam satu transaksi DB; bila 0 baris ter-update → 409.
- Sell di broker yang tidak punya posisi saham itu → 404.
- Fee persen: `0 ≤ fee ≤ 10`, maks 4 desimal. Kosong/undefined = 0.
- Harga pasar tidak tersedia (`currentPrice === null`): nilai & P/L = `null`, tampil "-" (perilaku lama), `hasMissingPrice` tetap berlaku.
- Kolom lot tetap integer ≥ 1, `MAX_LOTS = 1_000_000_000` (sudah ada).

---

## 4. Data model (Drizzle, `src/lib/db/schema/portfolio.ts`)

Tambah tabel & kolom; export dari `schema/index.ts`.

### `portfolio_broker` (baru)
| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | text PK | `randomUUID()` |
| `user_id` | text FK → user, cascade | |
| `name` | text not null | tampilan, trim, maks 50 |
| `name_key` | text not null | `name.trim().replace(/\s+/g," ").toLowerCase()` |
| `buy_fee_percent` | real not null default 0 | |
| `sell_fee_percent` | real not null default 0 | |
| `created_at`, `updated_at` | timestamp | seperti tabel lain |

Unique index `(user_id, name_key)`. Batas 20 dicek di service (hitung sebelum insert, di dalam transaksi).

### `portfolio_holding` (ubah)
- Tambah `broker_id` text not null → FK `portfolio_broker.id` (onDelete **restrict**).
- Tambah `cost_fee` real not null default 0.
- **Ganti** unique index `portfolio_holding_user_symbol_idx` → unique `(user_id, symbol, broker_id)`.
- `lots` tetap ≥ 1 (posisi 0 lot tidak disimpan, lihat D6).

### `portfolio_transaction` (baru)
| Kolom | Tipe | Catatan |
|---|---|---|
| `id` | text PK | |
| `user_id` | text FK, cascade | |
| `symbol` | text | uppercase tanpa `.JK` |
| `broker_id` | text nullable, FK `set null` | |
| `broker_name` | text not null | snapshot nama saat transaksi |
| `side` | text | `"BUY" \| "SELL"` (union literal, bukan enum) |
| `lots` | integer | |
| `price` | real | harga/lembar |
| `fee_amount` | real not null default 0 | nominal rupiah |
| `avg_price_at_sell` | real nullable | hanya SELL |
| `realized_pnl` | real nullable | hanya SELL, **bersih fee** (`realizedNet`) |
| `created_at` | timestamp default `unixepoch()` | |

Index: `(user_id, symbol)` dan `(user_id, created_at)`.

### Migrasi data lama
1. `npm run db:generate` → edit SQL hasil generate untuk backfill (jangan jalankan ke production sendiri).
2. Untuk setiap user yang punya baris `portfolio_holding`: buat 1 broker bernama **"Lainnya"** (fee 0), isi `broker_id` semua barisnya, `cost_fee = 0`.
3. Baru terapkan `NOT NULL` + unique index baru. (SQLite/libSQL: kemungkinan perlu rebuild tabel — periksa SQL hasil generate.)
4. "Lainnya" memakai 1 dari 20 slot; user bisa rename/hapus lewat setting broker.
5. Dokumentasikan langkahnya di `docs/data-pipeline.md` dan beri tahu user urutan eksekusi (generate → review SQL → jalankan ke Turso auth DB).

---

## 5. API contract

Aturan umum (ikuti pola `portfolio.service.ts` yang ada): `getSession()` → 401 bila tak login; `rateLimit(req, WRITE_RATE_LIMIT)` untuk semua tulis (prefix tetap `rl:portfolio`); validasi dengan `zod` (pesan Indonesia); filter `userId` dari **sesi**, bukan dari body; operasi multi-tabel dalam **satu transaksi DB** (`authDb.transaction`; bila driver libSQL di proyek tidak mendukungnya, pakai `authDb.batch`). Route file tipis (segment config literal + `export const X = handler`).

Pecah service agar <250 baris/file:
- `services/portfolio.service.ts` → GET, PATCH (edit), DELETE (hapus)
- `services/trade.service.ts` → POST buy, POST sell
- `services/broker.service.ts` → CRUD broker
- `services/transaction.service.ts` → GET riwayat

| Method & path | Fungsi | Request | Response |
|---|---|---|---|
| `GET /api/portfolio` | daftar posisi aktif (+ filter) | query opsional `?symbol=BBRI` | `{ items: PortfolioHolding[], brokers: PortfolioBroker[], realizedTotal: number }` |
| `POST /api/portfolio` | **Buy** (kontrak lama diperluas) | `{ symbol, lots, avgPrice, brokerId? , newBrokerName?, feePercent? }` | `201 { id }` (baru) / `200 { id }` (digabung) |
| `POST /api/portfolio/sell` | **Sell** | `{ symbol, brokerId, lots, price, feePercent? }` | `{ realizedPnl, remainingLots, closed }` |
| `PATCH /api/portfolio` | **Edit/koreksi** | `{ id, lots, avgPrice, brokerId }` | `{ id }` |
| `DELETE /api/portfolio?id=` | **Hapus** (posisi + transaksinya) | — | `{ id }` |
| `GET /api/portfolio/brokers` | daftar broker | — | `{ items: PortfolioBroker[] }` |
| `POST /api/portfolio/brokers` | tambah broker | `{ name, buyFeePercent, sellFeePercent }` | `201 { id }` |
| `PATCH /api/portfolio/brokers` | rename / ubah fee | `{ id, name, buyFeePercent, sellFeePercent }` | `{ id }` |
| `DELETE /api/portfolio/brokers?id=` | hapus broker | — | `{ id }` (409 bila masih ada lot aktif) |
| `GET /api/portfolio/transactions` | riwayat | `?symbol=` opsional | `{ items: PortfolioTransaction[] }` |

Aturan pada **Buy**:
- Tepat satu dari `brokerId` atau `newBrokerName` harus ada.
- `newBrokerName` yang `name_key`-nya sudah ada → 409 "Broker sudah ada, pilih dari dropdown."
- Broker baru saat user sudah punya 20 → 400 "Maksimal 20 broker."
- `feePercent` kosong → pakai `buy_fee_percent` broker (broker baru: 0). Server menghitung `feeAmount = feeFromPercent(lots*100*avgPrice, feePercent)`.
- Buat/gabung posisi + insert transaksi BUY dalam satu transaksi DB.

Aturan pada **Sell**: hitung dengan `applySell`; update posisi (atau hapus bila `closed`) + insert transaksi SELL (`realized_pnl = realizedNet`, `avg_price_at_sell`). `feePercent` kosong → `sell_fee_percent` broker.

Aturan pada **Edit**: validasi seperti Buy (lot ≥ 1, harga > 0); `costFee` diskalakan (`scaleCostFee`); bila broker diganti ke broker yang sudah punya posisi simbol sama → gabung (`mergeOnBrokerChange`), hapus baris lama. **Tidak** menyentuh tabel transaksi.

Aturan pada **Hapus**: hapus posisi, lalu hapus transaksi `(user, symbol, broker_id)` yang sama.

**Hapus broker**: tolak (409) bila ada baris `portfolio_holding` dengan `broker_id` itu. Bila boleh: hapus broker; transaksi lama tetap (FK `set null`, `broker_name` snapshot tetap).

Perubahan kontrak API ini **disetujui user** (Buy menambah field, GET menambah field). Field lama (`items[].id/symbol/lots/avgPrice/currentPrice`) tetap ada; tambahan: `brokerId`, `brokerName`, `costFee`. Catat di `docs/architecture.md`.

### Tipe (`modules/portfolio/types.ts`)
```ts
export type PortfolioBroker = { id: string; name: string; buyFeePercent: number; sellFeePercent: number; activeLots: number };
export type PortfolioHolding = { id: string; symbol: string; brokerId: string; brokerName: string;
  lots: number; avgPrice: number; costFee: number; currentPrice: number | null };
export type PortfolioTransaction = { id: string; symbol: string; brokerName: string; side: "BUY" | "SELL";
  lots: number; price: number; feeAmount: number; realizedPnl: number | null; createdAt: string };
```

### Zod (`lib/portfolio-schemas.ts`) — pesan error
- Broker name: trim, 1–50 karakter → "Nama broker wajib diisi" / "Nama broker maksimal 50 karakter".
- Fee persen: angka 0–10 → "Fee harus antara 0% dan 10%".
- Lot/harga: pakai pesan yang sudah ada.

---

## 6. UI

### 6.1 Form transaksi (satu modal, mode `buy | sell | edit`)
Ganti/perluas `HoldingFormModal` (jaga DOM & class input/label yang ada). Pakai `useModalBehavior`. Error inline di atas form (pola yang ada).

- **Buy** (dari chart & halaman portfolio): Jumlah Lot · Harga Rata-rata · **Broker** (dropdown; opsi terakhir "Broker baru…" memunculkan input teks maks 50 karakter dengan counter) · **Fee Beli (%)** opsional, default = fee broker terpilih (atau 0), placeholder "0".
- **Sell**: **Broker** (dropdown, hanya broker yang punya lot aktif di saham itu; bila hanya satu → terpilih otomatis) · Jumlah Lot (maks = sisa, tampilkan "Sisa X lot", tombol "Semua") · Harga Jual (default harga pasar bila ada) · **Fee Jual (%)** opsional · **Ringkasan realisasi** langsung (hitung dengan `applySell` di client) berwarna hijau/merah: "Estimasi P/L terealisasi: +Rp140.000".
- **Edit**: Jumlah Lot · Harga Rata-rata · Broker (dropdown, tanpa opsi broker baru). Bila broker diganti ke broker yang sudah punya posisi simbol itu → dialog konfirmasi "Digabung dengan posisi di {broker}, harga rata-rata dihitung ulang."
- Validasi client sama dengan server; tombol submit `disabled` saat `isSubmitting`. Toast sukses (pola yang ada).

### 6.2 Chart page: tombol + preview card
- Ekspor baru dari `modules/portfolio/index.ts`: `PortfolioSymbolSection` (container: tombol Add **dan** preview card). Ganti `AddToPortfolioButton` di `chart-page.tsx` dengan komponen ini (props: `symbol`, `price`). Class tombol "Add to Your Portfolio" **tidak boleh berubah**.
- Container memanggil hook `usePortfolioSymbol(symbol)` **sekali** (`GET /api/portfolio?symbol=`) lalu mengoper data ke tombol & kartu. Setelah Buy sukses → muat ulang data → kartu muncul/ter-update tanpa reload halaman.
- Belum login → tombol tetap redirect ke `/login?callbackUrl=…` (perilaku lama), kartu tidak tampil.
- **Preview card** (`components/position-preview-card.tsx`, desain mengikuti screenshot referensi):
  - Strip aksen vertikal di kiri: merah bila P/L < 0, hijau bila ≥ 0.
  - Baris judul: "Investasi Saya di **{SYMBOL}**" + ikon mata (`Eye`/`EyeOff` dari lucide) untuk menyembunyikan angka (state komponen; persist `localStorage` hanya sebagai kenyamanan, bungkus try/catch).
  - Angka besar = **Market Value** gabungan; di sebelahnya P/L % (warna sesuai tanda); label "Market Value".
  - Chevron kanan → link ke `/portfolio`.
  - Tiga sel bawah: **Avg Price** (rata-rata tertimbang semua broker, 2 desimal) · **Bal Lot** (jumlah sisa lot semua broker) · **P/L** (unrealized, bersih fee beli).
  - Harga pasar: pakai prop `price` dari quote chart bila ada; fallback `currentPrice` dari server. Tanpa harga → "-".
  - Bila lebih dari 1 broker: tampilkan teks kecil "2 broker" di bawah/di samping; **jangan** menampilkan daftar per broker di kartu.
  - Tampilan: mobile-first (390px) & desktop, light & dark. Lebar kartu penuh seperti tombol.
  - Loading → `Skeleton`; error → pesan kecil, jangan blok tombol Add.

### 6.3 Halaman `/portfolio` (redesain)
Container tetap `PortfolioPage` (satu pemanggil hook data → oper ke anak). Pecah jadi komponen kecil di `components/`. Gunakan `TabBar` (`components/ui/tab-bar.tsx`) — baca implementasinya dulu — untuk tab: **Posisi · Riwayat · Broker**.

Wajib ada:
1. **Hero ringkasan** — Total Nilai (besar), Total Modal, **P/L belum terealisasi** (Rp & %), **P/L terealisasi** (total SELL), **Total fee** (opsional, kecil). Tombol mata untuk sembunyikan angka (konsisten dengan kartu preview). Catatan `hasMissingPrice` dipertahankan.
2. **Alokasi** — bar/donut sederhana per saham (recharts, `accessibilityLayer={false}`), maks 6 irisan + "Lainnya"; tampil di mobile tanpa scroll horizontal.
3. **Tab Posisi** — kartu per **saham** (gabungan semua broker: logo `StockLogo`, lot, avg, nilai, P/L). Kartu bisa di-expand untuk melihat baris per **broker** (broker, lot, avg, nilai, P/L). Tombol per baris broker: **Buy · Sell · Edit · Hapus**. Tombol Buy di level saham ikut tersedia. Urutan default: nilai terbesar dulu.
4. **Tab Riwayat** — daftar transaksi terbaru dulu: BUY/SELL (badge), saham, broker, lot @ harga, fee, dan realized P/L untuk SELL (hijau/merah). Filter saham opsional. Empty state jelas.
5. **Tab Broker** — "X/20 broker". Daftar broker: nama, fee beli %, fee jual %, jumlah lot aktif; aksi **Edit** (rename + fee) dan **Hapus** (disabled + tooltip/teks "Masih ada lot aktif" bila `activeLots > 0`). Tombol "Tambah broker" (nama, fee beli %, fee jual %) — disabled di 20.
6. Dialog konfirmasi **Hapus posisi** (teks D11): "Posisi {SYMBOL} di {Broker} beserta riwayat transaksinya akan dihapus dan tidak masuk P/L terealisasi. Jika kamu menjual saham ini, gunakan Sell." Tombol Batal / Hapus.
7. State lengkap: loading skeleton, error, empty ("Belum ada aset. Tambahkan dari halaman Chart."), belum login (`PromptState` yang ada, jangan diubah).
8. Teks UI Indonesia; uang `Rp 1.234.567` (`toLocaleString("id-ID")`), % dua desimal dengan tanda +/−.

Catatan desain: ini redesain visual — boleh mengubah layout `portfolio-page.tsx`/`holding-row.tsx` (aturan "jangan ubah DOM" tidak berlaku di halaman ini), tetapi **tetap** memakai token warna & pola kartu dari AGENTS.md §8, jangan membuat primitive UI baru, dan hapus komponen yang tak terpakai setelah `grep -rn` membuktikan tidak ada importer (mis. `holding-row.tsx` bila digantikan).

---

## 7. Dokumentasi yang wajib diperbarui
- `docs/architecture.md`: baris tabel modul `portfolio` → daftar endpoint baru, tabel DB baru.
- `docs/data-pipeline.md`: tabel `portfolio_broker`, `portfolio_transaction`, perubahan `portfolio_holding`, langkah migrasi.
- `AGENTS.md` §2.1 baris `portfolio`: Public API → `PortfolioPage`, `PortfolioSymbolSection`.
- `modules/portfolio/index.ts`: ekspor `PortfolioPage` dan `PortfolioSymbolSection` saja (hapus ekspor `AddToPortfolioButton` bila sudah tidak dipakai di luar modul).

---

## 8. Urutan kerja & commit (satu perubahan logis = satu commit)
1. `feat(portfolio): skema broker, transaksi, dan kolom cost_fee` (schema + SQL migrasi, **belum dijalankan**)
2. `feat(portfolio): fungsi murni average, sell, fee` (`lib/`)
3. `feat(portfolio): API buy, sell, edit, hapus, broker, riwayat`
4. `feat(portfolio): form transaksi dan preview card di chart`
5. `feat(portfolio): redesain halaman portfolio + setting broker`
6. `docs(portfolio): perbarui architecture, data-pipeline, AGENTS`

Sebelum mulai: tanyakan ke user kapan migrasi DB boleh dijalankan; kode API boleh ditulis lebih dulu, tapi jangan diuji ke DB production.

---

## 9. Acceptance criteria

**Rumus (verifikasi dengan skrip sekali pakai di luar repo / scratch, tidak di-commit — proyek belum punya test runner dan dilarang menambah dependency):**

| Kasus | Hasil yang diharapkan |
|---|---|
| Contoh A langkah 1 | 15 lot, avg 2.966,6667 |
| Contoh A langkah 2 | sisa 9 lot, avg 2.966,6667, realized 140.000 |
| Contoh A langkah 4 (agregat) | 14 lot, avg 3.014,2857 |
| Contoh B | fee beli 4.500; fee jual 3.200; alokasi fee 1.800; realized net 75.000; sisa 6 lot, costFee 2.700 |
| Contoh C | `closed = true`, posisi terhapus, transaksi SELL ada |
| Sell > sisa lot | ditolak (400) |
| Fee 0 / kosong | semua angka identik dengan perilaku lama |
| Screenshot referensi: 15 lot @3.642,12, harga pasar 3.120 | Market Value 4.680.000, P/L ≈ −783.180 (−14,34%) |

**Perilaku:**
- [ ] Buy BBRI di Stockbit lalu Buy BBRI lagi via dropdown Stockbit → avg digabung.
- [ ] Buy BBRI lagi dengan **mengetik** "stockbit"/"Stockbit " → ditolak, diminta pilih dropdown.
- [ ] Buy BBRI dengan broker baru "Ajaib" → posisi terpisah; preview card menampilkan avg tertimbang gabungan.
- [ ] Buy BBCA → dropdown tetap menampilkan Stockbit & Ajaib; "Broker baru…" tetap tersedia.
- [ ] Broker ke-21 ditolak; nama >50 karakter ditolak (client **dan** server).
- [ ] Preview card muncul di `/chart` saat halaman dibuka bila ada lot aktif, ter-update setelah Buy tanpa reload, hilang bila semua lot terjual/dihapus.
- [ ] Sell sebagian → Bal Lot & Avg Price di kartu sesuai; realized tampil di halaman portfolio & riwayat.
- [ ] Sell habis → posisi hilang, broker masih ada di dropdown & setting.
- [ ] Hapus posisi → transaksinya ikut hilang; realized total berkurang sesuai.
- [ ] Hapus broker ditolak bila ada lot aktif; berhasil bila tidak ada; riwayat lama tetap menampilkan nama broker.
- [ ] Edit ke broker yang sudah punya posisi simbol sama → ada konfirmasi gabung, rata-rata dihitung ulang.
- [ ] Data lama termigrasi ke broker "Lainnya", angka sama seperti sebelum migrasi.
- [ ] 401 tanpa sesi di semua endpoint baru; user A tidak bisa membaca/mengubah data user B (uji dengan id milik user lain → 404).
- [ ] Network tab: tiap endpoint dipanggil tepat 1x saat halaman dimuat.
- [ ] Mobile 390px & desktop 1280px, light & dark: tidak ada overflow horizontal, kontras teks P/L terbaca.
- [ ] `npx tsc --noEmit`, `npm run lint`, `npm run build` tidak menambah error.

---

## 10. Di luar cakupan (jangan dikerjakan)
Pajak otomatis (PPh final) selain yang user isi sebagai fee, impor transaksi dari broker, tanggal transaksi manual, multi-mata-uang, short selling, dividen/right issue di portfolio, notifikasi, ekspor CSV, metode FIFO/LIFO (hanya average cost).
