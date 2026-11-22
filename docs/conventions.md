# Konvensi proyek

- Jangan mengubah `className`, struktur DOM, teks, atau format visual saat
  mengekstrak komponen.
- Pertahankan URL halaman, URL API, bentuk response, Redis key, dan TTL.
- Komponen client menggunakan hook data (`useApiResource` atau hook fitur) dan
  tidak mengimpor service server.
- `route.ts` tipis adalah target arsitektur. Route HTTP mendelegasikan handler
  ke `modules/<modul>/services/`; handler HTTP boleh memanggil fungsi I/O atau
  fungsi murni di `lib/`. Konfigurasi segment tetap berada di route.
- Service Redis, Turso, IDX, dan Yahoo Finance hanya berjalan di server.
- Gunakan utilitas bersama untuk WIB, simbol IDX, cron authorization, dan trading
  day; jangan menduplikasi konstanta.
- Error harus terlihat melalui response error atau log operasional.
- Import relatif: `./x` untuk folder yang sama, `../x` satu level hanya di
  dalam modul/sub-modul yang sama, `../../` dilarang (pakai alias `@/...`).
  Lintas modul selalu lewat barrel `index.ts`.
- `*.service.ts` hanya untuk kode server-only; fetcher client memakai
  `<nama>.client.ts`; fungsi murni di `lib/` tanpa suffix `.service`.
- File dan folder baru menggunakan kebab-case.
- Tambahkan JSDoc singkat pada fungsi/service publik yang memiliki efek samping.
