"use client";

import Link from "next/link";
import { Briefcase } from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { authClient } from "@/lib/auth-client";
import { usePortfolio } from "@/modules/portfolio/hooks/use-portfolio";
import { HoldingRow } from "@/modules/portfolio/components/holding-row";
import { HoldingFormModal } from "@/modules/portfolio/components/holding-form-modal";
import {
  holdingCost,
  holdingValue,
  pnl,
  pnlPercent,
  totalSummary,
} from "@/modules/portfolio/lib/portfolio-math";
import type { PortfolioHolding } from "@/modules/portfolio/types";

function GuestPrompt() {
  return (
    <div className="rounded-4xl border border-(--border) p-6">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-3">
          <h2 className="text-2xl font-semibold tracking-tight">
            Portfolio pribadi kamu
          </h2>
          <p className="max-w-xl text-sm text-muted">
            Simpan aset saham Indonesia, pantau nilai dan P&amp;L secara
            otomatis. Login untuk mengakses portfolio kamu.
          </p>
        </div>
        <Link
          href="/login?callbackUrl=%2Fportfolio"
          className="focus-ring inline-flex shrink-0 items-center gap-2 rounded-full bg-foreground px-6 py-3 text-sm font-semibold text-background transition hover:opacity-90"
        >
          Login untuk akses
        </Link>
      </div>
    </div>
  );
}

export default function PortfolioPage() {
  const { data: session, isPending: isSessionPending } = authClient.useSession();
  const isAuthenticated = !!session?.user;
  const { items, isLoading, error, update, remove } = usePortfolio();

  const [editing, setEditing] = useState<PortfolioHolding | null>(null);
  const [deleting, setDeleting] = useState<PortfolioHolding | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const summary = totalSummary(items);

  const handleUpdate = async (values: { lots: number; avgPrice: number }) => {
    if (!editing) return;
    setActionError(null);
    await update({ id: editing.id, lots: values.lots, avgPrice: values.avgPrice });
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setActionError(null);
    try {
      await remove(deleting.id);
    } catch (err) {
      setActionError((err as Error).message || "Gagal menghapus aset.");
    } finally {
      setDeleting(null);
    }
  };

  const header = (
    <div className="rounded-4xl border border-(--border) bg-(--surface) p-6 shadow-(--shadow) sm:p-8">
      <div className="flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-(--surface-strong)">
          <Briefcase className="h-5 w-5 text-(--accent)" />
        </div>
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Portfolio
          </h1>
          <p className="text-sm text-muted">
            Pantau aset saham Indonesia kamu dalam satu tempat.
          </p>
        </div>
      </div>
    </div>
  );

  if (isSessionPending) {
    return (
      <section className="space-y-6">
        {header}
        <Skeleton className="h-48 w-full rounded-4xl" />
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className="space-y-6">
        {header}
        <GuestPrompt />
      </section>
    );
  }

  return (
    <section className="space-y-6">
      {header}

      {/* Ringkasan */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="border-(--border) bg-(--surface)">
          <CardHeader className="pb-2">
            <CardDescription>Total Nilai</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">
              Rp {summary.totalValue.toLocaleString("id-ID")}
            </CardTitle>
          </CardContent>
        </Card>
        <Card className="border-(--border) bg-(--surface)">
          <CardHeader className="pb-2">
            <CardDescription>Total Biaya</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle className="text-2xl">
              Rp {summary.totalCost.toLocaleString("id-ID")}
            </CardTitle>
          </CardContent>
        </Card>
        <Card className="border-(--border) bg-(--surface)">
          <CardHeader className="pb-2">
            <CardDescription>Total P&L</CardDescription>
          </CardHeader>
          <CardContent>
            <CardTitle
              className={`text-2xl ${summary.totalPnl >= 0 ? "text-emerald-500" : "text-red-500"}`}
            >
              {summary.totalPnl >= 0 ? "+" : ""}Rp{" "}
              {summary.totalPnl.toLocaleString("id-ID")}{" "}
              <span className="text-base">
                ({summary.totalPnlPercent >= 0 ? "+" : ""}
                {summary.totalPnlPercent.toFixed(2)}%)
              </span>
            </CardTitle>
          </CardContent>
        </Card>
      </div>

      {summary.hasMissingPrice && (
        <p className="text-xs text-muted">
          Sebagian aset belum punya harga pasar terakhir (bursa belum buka /
          data belum tersedia) — nilainya belum dihitung di Total Nilai.
        </p>
      )}

      {actionError && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500">
          {actionError}
        </div>
      )}

      {/* Daftar aset */}
      <Card className="border-(--border) bg-(--surface)">
        <CardHeader>
          <CardTitle>Daftar Aset</CardTitle>
          <CardDescription>Aset saham Indonesia milik akun kamu.</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
              <Skeleton className="h-12 w-full rounded-xl" />
            </div>
          ) : error ? (
            <p className="py-6 text-center text-sm text-red-500">{error}</p>
          ) : items.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">
              Belum ada aset. Tambahkan dari halaman Chart.
            </p>
          ) : (
            <div className="divide-y divide-(--border)">
              {items.map((item) => {
                const cost = holdingCost(item.lots, item.avgPrice);
                const value = holdingValue(item.lots, item.currentPrice);
                return (
                  <HoldingRow
                    key={item.id}
                    symbol={item.symbol}
                    lots={item.lots}
                    avgPrice={item.avgPrice}
                    currentPrice={item.currentPrice}
                    value={value}
                    pnl={pnl(cost, value)}
                    pnlPercent={pnlPercent(cost, value)}
                    onEdit={() => setEditing(item)}
                    onDelete={() => setDeleting(item)}
                  />
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      <HoldingFormModal
        open={editing !== null}
        onClose={() => setEditing(null)}
        title="Edit Aset"
        symbol={editing?.symbol ?? ""}
        initialLots={editing?.lots}
        initialAvgPrice={editing?.avgPrice}
        submitLabel="Simpan Perubahan"
        onSubmit={handleUpdate}
      />

      {deleting && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`Hapus ${deleting.symbol}`}
        >
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDeleting(null)}
          />
          <div className="relative w-full max-w-sm rounded-4xl border border-(--border) bg-(--surface) p-5 shadow-(--shadow) sm:p-6">
            <p className="text-lg font-semibold text-foreground">
              Hapus {deleting.symbol}?
            </p>
            <p className="mt-2 text-sm text-muted">
              {deleting.lots} lot @ {deleting.avgPrice.toLocaleString("id-ID")}{" "}
              akan dihapus dari portfolio kamu. Tindakan ini tidak bisa
              dibatalkan.
            </p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setDeleting(null)}
                className="focus-ring flex-1 rounded-xl border border-(--border) bg-transparent py-2.5 text-sm font-medium text-foreground transition hover:bg-(--surface-strong)"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleDelete}
                className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-bold text-white transition hover:bg-red-600"
              >
                Hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
