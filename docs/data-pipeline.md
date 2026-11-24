# Data pipeline

Jadwal Vercel menggunakan UTC dan `1-5` berarti Senin-Jumat. Guard hari bursa
digunakan oleh `screener/swing/update`, `screener/swing/publish`, dan
`net-foreign/update`. `stock-summary`, `index-summary`, dan `konglo` tidak
memiliki guard hari bursa.

| Endpoint | Cron (UTC) | WIB | Tujuan |
|---|---:|---:|---|
| `/api/konglo/update` | `20 10 * * 1-5` | 17:20 | cache konglomerasi |
| `/api/index-summary/update` | `30 10 * * 1-5` | 17:30 | cache ringkasan indeks |
| `/api/screener/swing/update` | `0 12 * * 1-5` | 19:00 | ingest candle dan hitung screener |
| `/api/stock-summary/update` | `5 12 * * 1-5` | 19:05 | cache ringkasan saham |
| `/api/net-foreign/update` | `10 12 * * 1-5` | 19:10 | cache foreign flow |
| `/api/screener/swing/publish` | `0 14 * * 1-5` | 21:00 | publish hasil screener |

Ingest screener harus selesai sebelum publish. Semua endpoint cron memakai
`CRON_SECRET` bila dikonfigurasi.

| Key | TTL |
|---|---:|
| `ihsgData` | 30 detik |
| `newsItems` | 300 detik |
| `macroIndicators`, `macroInflation`, `macroHistory:<key>` | 900 detik |
| `chartIntraday:<CODE>`, `chartHourly:<CODE>` | 60 detik |
| `stockSearch:<QUERY_UPPER>` | 300 detik |
| `stockInfoUma:<n>`, `stockInfoSuspend:<n>:<type|all>` | 60 detik |
| `swingScreener` | 3 hari |
| `idx:latest-trading-summary` | 2 hari |
| `indexSummary`, `stockSummary`, `netForeign`, `kongloData`, `swingScreener:names` | tanpa TTL |
| `rl:<prefix>:<ip>:<window>` | rate-limit window (`rl:portfolio:*` dipakai tulis `/api/portfolio`) |

Tabel Turso DB **auth** (`AUTH_TURSO_*`, terpisah dari DB candle): `user`,
`session`, `account`, `verification`, `rate_limit` (schema Better Auth) dan
`portfolio_holding` (saham IDX per user, unique `(user_id, symbol)`).
Di-push dengan `npm run db:push` memakai `drizzle.config.ts`.

Tabel Turso DB **candle** `candles` menyimpan candle OHLCV per ticker dan tanggal trading
(`ticker`, `date`, `open`, `high`, `low`, `close`, `volume`, `value`,
`foreign_net`) dengan primary key `(ticker, date)`. Rolling window
diatur `historyDays: 250` di `screener-config.ts`.

Backfill:

```text
/api/screener/swing/backfill?start=YYYY-MM-DD&end=YYYY-MM-DD
Authorization: Bearer <CRON_SECRET>
```

Untuk operasi manual tambahkan `?force=1` dan tetap kirim authorization.
Tuning indikator dilakukan di `screener-config.ts`, bukan di service. Threshold
`minScore` pernah disesuaikan dari 6 ke 4 lalu 3 karena jumlah kandidat dan
kualitas setup berubah mengikuti kondisi pasar. Perbarui
`src/lib/data/trade-holidays.json` setiap tahun.

`stock-summary/update` membaca cache `idx:latest-trading-summary` yang diisi
oleh `screener/swing/update`. `net-foreign/update` membaca candle yang di-upsert
oleh `screener/swing/update`; urutan jam cron tersebut tidak boleh dibalik.
