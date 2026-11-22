# iStock

iStock adalah dashboard investasi saham Indonesia dengan ringkasan IHSG,
makroekonomi, berita, pencarian saham, chart, dan Swing Trade Screener.

## Menjalankan lokal

```bash
npm i
# buat .env.local dan isi variabel yang diperlukan
npm run dev
```

Environment yang dibaca `src/lib/env.ts`: `REDIS_URL`,
`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`, `TURSO_DATABASE_URL`,
`TURSO_AUTH_TOKEN`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `AUTH_SECRET`,
`NEXTAUTH_SECRET`, dan `CRON_SECRET`.

Skrip: `npm run dev`, `npm run build`, `npm run start`, dan `npm run lint`.

Dokumentasi teknis: [docs/architecture.md](docs/architecture.md),
[docs/conventions.md](docs/conventions.md), [docs/data-pipeline.md](docs/data-pipeline.md),
dan [docs/how-to/](docs/how-to/).
