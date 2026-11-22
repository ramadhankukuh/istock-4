import type { LucideIcon } from "lucide-react";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

type LegalSection = { title: string; content: string };

export default function LegalPage({
  title,
  icon: Icon,
  sections,
}: {
  title: string;
  icon: LucideIcon;
  sections: readonly LegalSection[];
}) {
  return (
    <section className="mx-auto max-w-3xl space-y-8 py-8 sm:py-12">
      <div>
        <Link
          href="/settings"
          className="focus-ring mb-6 inline-flex items-center gap-2 text-sm text-muted transition hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Settings
        </Link>
        <div className="mb-2 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-(--border) bg-(--surface-strong)">
            <Icon className="h-5 w-5 text-(--accent)" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              {title}
            </h1>
            <p className="text-sm text-muted">
              Terakhir diperbarui: 24 Juli 2026
            </p>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {sections.map((section) => (
          <div
            key={section.title}
            className="rounded-2xl border border-(--border) bg-(--surface) p-5 sm:p-6"
          >
            <h2 className="mb-2 text-base font-semibold">{section.title}</h2>
            <p className="text-sm leading-relaxed text-muted">
              {section.content}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}
