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
