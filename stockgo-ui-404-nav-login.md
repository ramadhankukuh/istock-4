# Tugas AI Agent — 404, Bottom Nav, Hapus Kartu Header, Redesain Gerbang Login

Repo: `github.com/ramadhankukuh/istock-4` (StockGo). Disusun terhadap commit `79f0dcf`.

## 0. Aturan wajib

1. Baca `AGENTS.md` sampai habis sebelum mengubah kode.
2. Kerjakan **hanya** yang tertulis di dokumen ini.
3. **Jangan ubah:** header (mobile & desktop), ikon dan gaya bottom nav, nav desktop, `/login`, `/signup`, halaman auth lain, `profile-dialog.tsx`, API, Redis key/TTL, logika auth.
4. Tanpa dependency baru. Pakai `lucide-react` dan Tailwind v4 yang sudah ada.
5. Jangan commit/push kecuali diminta.
6. Sebelum mulai, catat baseline: `npx tsc --noEmit`, `npm run lint`, `npm run build`.
7. Jika isi file berbeda dari yang dijelaskan di sini, berhenti dan laporkan. Jangan menebak.

## 1. Ringkasan

Nomor tugas mengikuti permintaan asli (tidak ada nomor 4).

| # | Tugas | File |
|---|---|---|
| A | Komponen bersama `PromptState` (dipakai tugas 1 & 5) | baru: `src/components/ui/prompt-state.tsx` |
| 1 | Halaman 404 | baru: `src/app/not-found.tsx`, `src/modules/not-found/components/not-found-page.tsx` |
| 2 | Bottom nav hanya di 5 halaman utama | `src/components/layout/site-shell.tsx` |
| 3 | Hapus kartu header Tools & Portfolio | `tools-page.tsx`, `portfolio-page.tsx`, hapus `badge.tsx` |
| 5 | Redesain gerbang login | `portfolio-page.tsx`, `swing-trade-preview.tsx` |
| D | Perbarui dokumentasi | `AGENTS.md`, `docs/architecture.md` |

Urutan: A → 1 → 2 → 3 → 5 → D → verifikasi.

---

## A. Komponen bersama `PromptState`

Buat `src/components/ui/prompt-state.tsx`:

```tsx
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";

type PromptStateProps = {
  icon: LucideIcon;
  title: string;
  titleAs?: "h1" | "h2";
  description: string;
  actionHref: string;
  actionLabel: string;
};

/** Tampilan terpusat: ikon, judul, deskripsi, dan satu tombol aksi. */
export function PromptState({
  icon: Icon,
  title,
  titleAs: Title = "h2",
  description,
  actionHref,
  actionLabel,
}: PromptStateProps) {
  return (
    <div className="flex flex-col items-center text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-slate-100 text-slate-700 dark:bg-white/5 dark:text-slate-200">
        <Icon className="h-9 w-9" strokeWidth={1.5} aria-hidden />
      </div>
      <Title className="mt-3 text-2xl font-bold tracking-tight">{title}</Title>
      <p className="mt-3 max-w-88 text-sm leading-relaxed text-muted">
        {description}
      </p>
      <Link
        href={actionHref}
        className="focus-ring mt-8 inline-flex items-center gap-2 rounded-full bg-foreground px-8 py-3 text-sm font-semibold text-background shadow-xl shadow-slate-900/20 transition hover:opacity-90 dark:shadow-black/40"
      >
        {actionLabel}
        <ArrowRight className="h-4 w-4" aria-hidden />
      </Link>
    </div>
  );
}
```

Komponen ini tidak memakai state, jadi tidak perlu `"use client"`.

---

## 1. Halaman 404 Not Found

Buat `src/modules/not-found/components/not-found-page.tsx`:

```tsx
import { SearchX } from "lucide-react";
import { PromptState } from "@/components/ui/prompt-state";

export default function NotFoundPage() {
  return (
    <section className="px-4 py-12">
      <PromptState
        icon={SearchX}
        titleAs="h1"
        title="Halaman tidak ditemukan"
        description="Error 404. Halaman yang kamu cari tidak ada atau sudah dipindahkan."
        actionHref="/"
        actionLabel="Kembali ke Home"
      />
    </section>
  );
}
```

Buat `src/app/not-found.tsx`:

```tsx
import NotFoundPage from "@/modules/not-found/components/not-found-page";

export default function NotFound() {
  return <NotFoundPage />;
}
```

Catatan:

- Root `app/not-found.tsx` menangani semua URL yang tidak cocok dengan route mana pun, serta pemanggilan `notFound()`.
- Jangan pakai `global-not-found.js` (eksperimental) dan jangan tambahkan `export const metadata` di file ini.
- Header tampil lewat `SiteShell`; bottom nav otomatis tersembunyi setelah tugas 2.
- URL di bawah prefix auth (mis. `/login/abc`) tampil tanpa header. Ini perilaku `AUTH_ROUTES` yang sudah ada; biarkan.

---

## 2. Bottom nav hanya di Home, Chart, Explore, Tools, Portfolio

Yang dimaksud adalah **bottom nav mobile**. Nav pill di header desktop tidak diubah.

Kondisi sekarang: bottom nav hanya disembunyikan di `/tools/*`, sehingga masih muncul di halaman legal dan URL tak dikenal.

Edit `src/components/layout/site-shell.tsx`.

**2.1** Hapus baris:

```tsx
  const isToolPage = pathname.startsWith("/tools/");
```

**2.2** Setelah blok `if (isAuthPage) { ... }`, sebelum `const activeNavIndex`, tambahkan:

```tsx
  // Bottom nav hanya di halaman utama (path persis), bukan di sub-halaman.
  const showBottomNav = navItems.some(
    (item) => !item.disabled && item.href === pathname,
  );
```

**2.3** Ganti `className` pada `<main>`:

```tsx
      <main className={`mx-auto w-full max-w-7xl px-4 pt-4 sm:px-6 lg:px-8 lg:pt-6 ${showBottomNav ? "pb-24" : "pb-6"}`}>
```

**2.4** Ganti `{!isToolPage && (` menjadi `{showBottomNav && (`. Isi `<nav>` tidak berubah.

Wajib **pencocokan persis** (`item.href === pathname`). Jangan pakai `isActive()` untuk ini karena fungsi itu juga cocok dengan sub-path. Query string (`/chart?...`) tidak ikut di `pathname`, jadi tetap cocok.

Hasil yang diharapkan:

| URL | Bottom nav (mobile) |
|---|---|
| `/`, `/chart`, `/explore`, `/tools`, `/portfolio` | tampil |
| `/tools/<slug>` | tersembunyi |
| `/kebijakan-privasi`, `/syarat-ketentuan` | tersembunyi |
| `/login`, `/signup`, `/forgot-password`, `/reset-password/*`, `/verify-email/*` | tersembunyi |
| URL tak dikenal (404) | tersembunyi |

---

## 3. Hapus kartu header

### 3.1 Tools — `src/modules/tools/components/tools-page.tsx`

- Hapus seluruh blok `{/* ── Hero ── */}` beserta `<div>`-nya (badge "All Tools", judul "Tools Saham untuk Analisis & Kalkulasi", dan deskripsinya).
- Sebagai gantinya, jadikan baris ini anak pertama `<section>` (heading tak terlihat untuk aksesibilitas):

```tsx
      <h1 className="sr-only">Tools</h1>
```

- Hapus `import { Badge } from "@/components/ui/badge";`.
- Filter kategori dan grid kartu tool tidak berubah.

### 3.2 Hapus `Badge` yang tidak terpakai

`tools-page.tsx` adalah satu-satunya importer. Pastikan dulu:

```bash
git grep -n "ui/badge\|from \"./badge\"" -- src
```

Jika hasilnya kosong: `git rm src/components/ui/badge.tsx`.

### 3.3 Portfolio — `src/modules/portfolio/components/portfolio-page.tsx`

Kartu "Portfolio / Pantau aset saham Indonesia kamu dalam satu tempat." dipakai di tiga state (loading, tamu, login). Hapus dari **ketiganya**: hapus `const header = (...)` dan semua `{header}`. Perubahan kodenya digabung di bagian 5.1.

---

## 5. Redesain gerbang login

Ini tampilan yang muncul saat **belum login** di `/portfolio` dan di section Swing Trade pada `/explore`. Halaman form `/login` **tidak** diubah.

Susunan (acuan mockup mobile, lebar 430px):

```
        [ kotak 80×80, sudut 24px, abu muda, ikon gembok ]
                  Judul (24px, bold, tengah)
          Deskripsi (14px, muted, tengah, maks 352px)

                 ( Login untuk akses  → )
           pill gelap, bayangan lembut, tidak full width
```

Tanpa border dan tanpa kartu pembungkus. Font tetap font proyek (Space Grotesk), sehingga titik potong baris boleh berbeda dari mockup.

### 5.1 Portfolio — `portfolio-page.tsx`

**a. Import.** Hapus `import Link from "next/link";`. Ganti `Briefcase` dengan `Lock`, lalu tambahkan `PromptState`:

```tsx
import { Lock } from "lucide-react";
import { PromptState } from "@/components/ui/prompt-state";
```

**b.** Hapus seluruh fungsi `GuestPrompt` dan `const header`.

**c.** Ganti blok loading dan tamu:

```tsx
  if (isSessionPending) {
    return (
      <section className="space-y-6">
        <Skeleton className="h-48 w-full rounded-4xl" />
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section>
        <PromptState
          icon={Lock}
          titleAs="h1"
          title="Portfolio pribadi kamu"
          description="Simpan aset saham Indonesia, pantau nilai dan P&amp;L secara otomatis. Login untuk mengakses portfolio kamu."
          actionHref="/login?callbackUrl=%2Fportfolio"
          actionLabel="Login untuk akses"
        />
      </section>
    );
  }
```

**d.** Pada return utama (sudah login), ganti `{header}` dengan:

```tsx
      <h1 className="sr-only">Portfolio</h1>
```

Ringkasan, daftar aset, modal edit, dan dialog hapus tidak berubah.

### 5.2 Swing Trade — `src/modules/explore/swing-screener/components/swing-trade-preview.tsx`

Pada mockup, judul "Swing Trade" tampil polos (tanpa latar abu `SectionHeading`). Terapkan **hanya** di state loading dan tamu. `section-heading.tsx` dan `SwingScreenerPage` (state login) jangan diubah.

Ganti seluruh isi file:

```tsx
"use client";

import { Lock } from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { PromptState } from "@/components/ui/prompt-state";
import { Skeleton } from "@/components/ui/skeleton";
import { SwingScreenerPage } from "@/modules/explore/swing-screener/components/swing-screener-page";

/**
 * Swing Trade Screener di halaman /explore, dengan gating login sendiri:
 * belum login → prompt login; sudah login → tabel + modal setup penuh.
 * Data endpoint juga dijaga server (401 tanpa sesi).
 */
export function SwingTradePreview() {
  const { data: session, isPending } = authClient.useSession();
  const isAuthenticated = !!session?.user;

  if (isPending) {
    return (
      <div className="space-y-4">
        <h2 className="text-lg font-bold text-foreground">Swing Trade</h2>
        <Skeleton className="h-6 w-40" />
        <Skeleton className="h-4 w-72" />
        <Skeleton className="h-48 w-full rounded-2xl" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div className="space-y-6">
        <h2 className="text-lg font-bold text-foreground">Swing Trade</h2>
        <PromptState
          icon={Lock}
          title="Ruang swing trader"
          description="Screening harian saham IDX: sinyal MA/RSI/MACD + setup BOW/TP1/TP2/SL dari support/resistance. Login dengan Google untuk mengakses."
          actionHref="/login?callbackUrl=/explore"
          actionLabel="Login untuk akses"
        />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <SwingScreenerPage />
    </div>
  );
}
```

Tab dan kartu pasar global di atas section ini (`explore-page.tsx`) **tetap ada**.

---

## D. Dokumentasi

`AGENTS.md`:

1. Bagian 2, daftar `components/ui/`: hapus `badge`, tambahkan `prompt-state`.
2. Bagian 2.1, tabel modul: tambahkan baris
   `| not-found | URL tak dikenal (404) | components/not-found-page.tsx, dirender app/not-found.tsx |`
3. Bagian 8.1: tambahkan bullet
   `- Bottom nav hanya tampil di path yang persis sama dengan navItems (lib/site.ts).`

`docs/architecture.md`, pohon `src/modules/`: ubah `└─ legal/` menjadi `├─ legal/`, lalu tambahkan:

```text
└─ not-found/       halaman 404 (dirender app/not-found.tsx)
```

---

## Verifikasi

### Otomatis

```bash
npx tsc --noEmit
npm run lint
npm run build
git grep -nE "All Tools|Tools Saham untuk Analisis|Pantau aset saham" -- src   # harus kosong
git grep -nE "isToolPage|GuestPrompt|ui/badge" -- src                         # harus kosong
```

Tidak boleh ada error baru dibanding baseline.

### Manual (`npm run dev`)

- [ ] `curl -s -o /dev/null -w "%{http_code}\n" http://localhost:3000/halaman-tidak-ada` → `404` (jika `200`, laporkan; jangan hapus `loading.tsx` tanpa izin).
- [ ] `/halaman-tidak-ada` dan `/tools/tidak-ada` menampilkan halaman 404; tombol menuju `/`.
- [ ] Bottom nav sesuai tabel tugas 2; indikator aktif tetap benar.
- [ ] `/tools` langsung dimulai dari filter kategori.
- [ ] `/portfolio` belum login: sesuai susunan tugas 5; tombol → login → kembali ke `/portfolio`.
- [ ] `/explore` belum login: judul polos + gerbang login; tombol → login → kembali ke `/explore`.
- [ ] Sudah login: `/portfolio` tanpa kartu header; Swing Trade tampil seperti sebelumnya.
- [ ] Cek 390px, 430px, dan 1280px, mode terang dan gelap. Tidak ada scroll horizontal.

## Laporan akhir

Sebutkan: file yang dibuat/diubah/dihapus, hasil tsc/lint/build sebelum dan sesudah, hasil checklist, dan hal yang tidak sesuai dokumen ini.
