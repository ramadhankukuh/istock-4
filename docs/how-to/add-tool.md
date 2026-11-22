# Menambah tool

Daftarkan metadata dan icon di `src/modules/tools/registry.ts`, buat komponen
halaman di `src/modules/tools/<slug>/components/<slug>-page.tsx`, buat route
tipis `src/app/tools/<slug>/page.tsx`, lalu jalankan build dan lint.

## Kerangka halaman kalkulator

Halaman kalkulator baru WAJIB memakai `ToolPageLayout` dari `@/modules/tools`
agar kerangka (header, breadcrumb, kartu "Tentang", accordion) konsisten:

```tsx
"use client";

import { ToolPageLayout } from "@/modules/tools";

const accordionItems = [/* { title, content } */];

export default function ExampleCalculatorPage() {
  // state & logika kalkulator
  return (
    <ToolPageLayout
      title="Example Calculator"
      description="Deskripsi singkat alat."
      tags={["Kalkulator"]}
      aboutTitle="Tentang Example Calculator"
      aboutDescription="Paragraf penjelasan alat."
      accordionItems={accordionItems}
    >
      {/* form dan hasil kalkulator */}
    </ToolPageLayout>
  );
}
```

`breadcrumbLabel` opsional bila label breadcrumb berbeda dari `title`.
`aboutDescription` menerima `ReactNode` bila paragraf memerlukan elemen di
dalamnya. Tracker yang kerangkanya berbeda (mis. header dinamis) boleh
menyusun kerangkanya sendiri.
