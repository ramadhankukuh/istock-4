# StockGo

StockGo adalah dashboard investasi saham Indonesia dengan ringkasan IHSG,
makroekonomi, berita, pencarian saham, chart, dan Swing Trade Screener.

## Menjalankan lokal

```bash
npm i
# buat .env.local dan isi variabel yang diperlukan
npm run dev
```

Environment yang dibaca `src/lib/env.ts`: `REDIS_URL`,
`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
`BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `AUTH_TURSO_DATABASE_URL`,
`AUTH_TURSO_AUTH_TOKEN`, `RESEND_API_KEY`, `EMAIL_FROM`,
`TURSTILE_SECRET_KEY`, dan `CRON_SECRET`. Satu env publik dibaca
`src/lib/env.client.ts`: `NEXT_PUBLIC_TURNSTILE_SITE_KEY`.

Nilai production:

```bash
BETTER_AUTH_URL=https://www.stockgo.web.id      # dasar link di email
EMAIL_FROM="StockGo <noreply@stockgo.web.id>"   # domain harus terverifikasi di Resend
NEXT_PUBLIC_TURNSTILE_SITE_KEY=...              # dibaca saat build
TURSTILE_SECRET_KEY=...
```

### Cloudflare Turnstile

Form masuk, daftar, lupa password, dan tombol kirim ulang verifikasi dilindungi
Turnstile. Buat widget di dashboard Cloudflare, daftarkan hostname
`stockgo.web.id` (dan `localhost` bila ingin menguji lokal), lalu isi kedua env
di atas. Untuk dev lokal keduanya boleh kosong (verifikasi dilewati) atau diisi
test key Cloudflare: site `1x00000000000000000000AA`, secret
`1x0000000000000000000000000000000AA`. Di production verifikasi selalu aktif:
bila key kosong, login/daftar gagal.

## Autentikasi (Better Auth + Resend)

Auth memakai **Better Auth** (email+password dengan verifikasi email wajib,
dan Google) dengan data user disimpan di **Turso terpisah** (`AUTH_TURSO_*`)
via Drizzle ORM. Email verifikasi & reset password dikirim lewat **Resend**.

Setup pertama kali:

```bash
# 1. Isi .env.local (lihat daftar env di atas; BETTER_AUTH_SECRET = openssl rand -base64 32)
# 2. Buat schema tabel auth + portfolio di DB Turso auth:
npm run db:push
```

- Konfigurasi auth: `src/auth.ts`; handler route: `src/app/api/auth/[...all]/route.ts`.
- Client browser: `src/lib/auth-client.ts` (`authClient`).
- Halaman: `/login`, `/signup`, `/forgot-password`, `/verify-email/<token>`,
  `/reset-password/<token>`.
- Schema Drizzle: `src/lib/db/schema/` (`auth.ts` mengikuti tabel Better Auth,
  `portfolio.ts` tabel holding portfolio per user).
- `drizzle.config.ts` membaca `AUTH_TURSO_*` untuk tooling `db:push` / `db:generate`.

Skrip: `npm run dev`, `npm run build`, `npm run start`, `npm run lint`,
`npm run db:push`, dan `npm run db:generate`.

Dokumentasi teknis: [docs/architecture.md](docs/architecture.md),
[docs/conventions.md](docs/conventions.md), [docs/data-pipeline.md](docs/data-pipeline.md),
dan [docs/how-to/](docs/how-to/).
