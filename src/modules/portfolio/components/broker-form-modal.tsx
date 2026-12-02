"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useModalBehavior } from "@/hooks/use-modal-behavior";
import type { PortfolioBroker } from "@/modules/portfolio/types";

const inputClasses =
  "mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)";
const labelClasses = "block text-xs font-medium text-muted";

type Props = {
  /** null = tambah broker baru; terisi = edit broker. */
  broker: PortfolioBroker | null;
  onSubmit: (values: { name: string; buyFeePercent: number; sellFeePercent: number }) => Promise<void>;
  onClose: () => void;
};

/**
 * Modal tambah/edit broker (nama + fee beli/jual %).
 * Parent me-render komponen ini secara kondisional saat dibuka.
 */
export function BrokerFormModal({ broker, onSubmit, onClose }: Props) {
  const [name, setName] = useState(broker?.name ?? "");
  const [buyFee, setBuyFee] = useState(String(broker?.buyFeePercent ?? 0));
  const [sellFee, setSellFee] = useState(String(broker?.sellFeePercent ?? 0));
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useModalBehavior(true, onClose);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const trimmed = name.trim();
    if (trimmed === "") {
      setError("Nama broker wajib diisi");
      return;
    }
    if (trimmed.length > 50) {
      setError("Nama broker maksimal 50 karakter");
      return;
    }
    const buyFeeNumber = Number(buyFee || 0);
    const sellFeeNumber = Number(sellFee || 0);
    if (
      !Number.isFinite(buyFeeNumber) ||
      buyFeeNumber < 0 ||
      buyFeeNumber > 10 ||
      !Number.isFinite(sellFeeNumber) ||
      sellFeeNumber < 0 ||
      sellFeeNumber > 10
    ) {
      setError("Fee harus antara 0% dan 10%");
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit({
        name: trimmed,
        buyFeePercent: buyFeeNumber,
        sellFeePercent: sellFeeNumber,
      });
      onClose();
    } catch (err) {
      setError((err as Error).message || "Gagal menyimpan broker.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={broker ? `Edit broker ${broker.name}` : "Tambah broker"}
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm rounded-4xl border border-(--border) bg-(--surface) p-5 shadow-(--shadow) sm:p-6">
        <div className="mb-4 flex items-center justify-between gap-4">
          <p className="text-lg font-semibold text-foreground">
            {broker ? "Edit Broker" : "Tambah Broker"}
          </p>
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
            <label htmlFor="broker-name" className={labelClasses}>
              Nama Broker
            </label>
            <input
              id="broker-name"
              type="text"
              maxLength={50}
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Contoh: Stockbit"
              className={inputClasses}
            />
          </div>

          <div>
            <label htmlFor="broker-buy-fee" className={labelClasses}>
              Fee Beli (%)
            </label>
            <input
              id="broker-buy-fee"
              type="number"
              min={0}
              max={10}
              step="any"
              value={buyFee}
              onChange={(e) => setBuyFee(e.target.value)}
              className={inputClasses}
            />
          </div>

          <div>
            <label htmlFor="broker-sell-fee" className={labelClasses}>
              Fee Jual (%)
            </label>
            <input
              id="broker-sell-fee"
              type="number"
              min={0}
              max={10}
              step="any"
              value={sellFee}
              onChange={(e) => setSellFee(e.target.value)}
              className={inputClasses}
            />
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-white transition hover:bg-emerald-600 disabled:opacity-60"
          >
            {isSubmitting ? "Menyimpan…" : "Simpan"}
          </button>
        </form>
      </div>
    </div>
  );
}
