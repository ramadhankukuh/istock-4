import Link from "next/link";
import { BarChart3 } from "lucide-react";
import { ThemeToggleButton } from "@/components/ui/theme-toggle-button";

// Header halaman form auth: logo di tengah, toggle tema di kanan.
export default function AuthHeader() {
  return (
    <header className="border-b border-(--border) bg-(--glass)">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 sm:px-6 lg:px-8">
        <Link href="/" className="col-start-2 flex items-center gap-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-(--border) bg-(--surface-strong) shadow-(--shadow-soft)">
            <BarChart3 className="h-4 w-4 text-(--accent)" />
          </div>
          <span className="text-xs font-semibold uppercase tracking-[0.25em] text-foreground">
            StockGo
          </span>
        </Link>
        <ThemeToggleButton className="focus-ring inline-flex h-9 w-9 items-center justify-center justify-self-end rounded-full border border-(--border) bg-(--surface-strong) text-foreground transition hover:bg-(--surface-strong)/80" />
      </div>
    </header>
  );
}
