"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useModalBehavior } from "@/hooks/use-modal-behavior";

const inputClasses =
  "mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)";
const labelClasses = "block text-xs font-medium text-muted";

export type HoldingFormValues = {
  lots: number;
  avgPrice: number;
};

type Props = {
  open: boolean;
  onClose: () => void;
  title: string;
  symbol: string;
  initialLots?: number;
  initialAvgPrice?: number;
  submitLabel: string;
  onSubmit: (values: HoldingFormValues) => Promise<void>;
};

/**
 * Modal input jumlah lot & harga rata-rata (tambah + edit holding).
 * DOM & class dipertahankan dari AddToPortfolioButton lama.
 */
export function HoldingFormModal({
  open,
  onClose,
  title,
  symbol,
  initialLots,
  initialAvgPrice,
  submitLabel,
  onSubmit,
}: Props) {
  const [lots, setLots] = useState(initialLots ? String(initialLots) : "1");
  const [avgPrice, setAvgPrice] = useState(
    initialAvgPrice && Number.isFinite(initialAvgPrice)
      ? String(initialAvgPrice)
      : "",
  );
  const [toast, setToast] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useModalBehavior(open, onClose);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const lotsNumber = Number(lots);
    const avgPriceNumber = Number(avgPrice);

    if (!Number.isInteger(lotsNumber) || lotsNumber < 1) {
      setError("Jumlah lot harus bilangan bulat minimal 1.");
      return;
    }
    if (!Number.isFinite(avgPriceNumber) || avgPriceNumber <= 0) {
      setError("Harga rata-rata harus lebih dari 0.");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({ lots: lotsNumber, avgPrice: avgPriceNumber });
      setToast(
        `${symbol}: ${lotsNumber} lot @ ${avgPriceNumber.toLocaleString("id-ID")}`,
      );
      window.setTimeout(() => setToast(null), 3000);
      onClose();
    } catch (err) {
      setError((err as Error).message || "Gagal menyimpan aset.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-medium text-emerald-500 shadow-(--shadow)">
          {toast}
        </div>
      )}

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-label={`${title} ${symbol}`}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
          />

          {/* Panel */}
          <div className="relative w-full max-w-sm rounded-4xl border border-(--border) bg-(--surface) p-5 shadow-(--shadow) sm:p-6">
            <div className="mb-4 flex items-center justify-between gap-4">
              <div>
                <p className="text-lg font-semibold text-foreground">{title}</p>
                <p className="text-sm text-muted">{symbol}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="focus-ring inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-(--border) bg-(--surface-strong) text-foreground transition hover:bg-(--surface-strong)/80"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {error && (
              <div className="mb-4 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-500">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="portfolio-lots" className={labelClasses}>
                  Jumlah Lot
                </label>
                <input
                  id="portfolio-lots"
                  type="number"
                  min={1}
                  step={1}
                  required
                  value={lots}
                  onChange={(e) => setLots(e.target.value)}
                  className={inputClasses}
                />
              </div>

              <div>
                <label htmlFor="portfolio-avg-price" className={labelClasses}>
                  Harga Rata-rata
                </label>
                <input
                  id="portfolio-avg-price"
                  type="number"
                  min={0}
                  step="any"
                  required
                  value={avgPrice}
                  onChange={(e) => setAvgPrice(e.target.value)}
                  className={inputClasses}
                />
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-white transition hover:bg-emerald-600 disabled:opacity-60"
              >
                {submitLabel}
              </button>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
