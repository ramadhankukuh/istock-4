"use client";

import { useState } from "react";
import { X } from "lucide-react";
import { useModalBehavior } from "@/hooks/use-modal-behavior";
import { applySell, feeFromPercent } from "@/modules/portfolio/lib/portfolio-math";
import type { PortfolioBroker, PortfolioHolding } from "@/modules/portfolio/types";
import {
  BrokerSelectField,
  NEW_BROKER,
} from "@/modules/portfolio/components/broker-select-field";

const inputClasses =
  "mt-1 w-full rounded-lg border border-(--border) bg-(--surface-strong) p-2.5 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-(--ring)";
const labelClasses = "block text-xs font-medium text-muted";

export type TransactionMode = "buy" | "sell" | "edit";

export type TransactionFormValues = {
  lots: number;
  price: number;
  brokerId?: string;
  newBrokerName?: string;
  feePercent?: number;
};

type Props = {
  mode: TransactionMode;
  title: string;
  symbol: string;
  /** Semua broker milik user (Buy & Edit). */
  brokers: PortfolioBroker[];
  /** Posisi aktif simbol ini (Sell: sumber broker; Edit: deteksi gabung). */
  holdings: PortfolioHolding[];
  /** Posisi yang diedit (mode Edit). */
  holding?: PortfolioHolding | null;
  /** Broker terpilih saat modal dibuka (Buy dari baris broker). */
  initialBrokerId?: string;
  marketPrice?: number | null;
  submitLabel: string;
  onSubmit: (values: TransactionFormValues) => Promise<void>;
  onClose: () => void;
};

/** Fee default yang ditampilkan sesuai mode (beli vs jual). */
function defaultFee(broker: PortfolioBroker | null, mode: TransactionMode): number {
  if (!broker) return 0;
  return mode === "buy" ? broker.buyFeePercent : broker.sellFeePercent;
}

function parseFee(raw: string): number | undefined {
  if (raw.trim() === "") return undefined;
  return Number(raw);
}

/**
 * Modal transaksi (buy | sell | edit). Parent me-render komponen ini
 * secara kondisional saat dibuka, sehingga state selalu segar dari props.
 */
export function HoldingFormModal({
  mode,
  title,
  symbol,
  brokers,
  holdings,
  holding = null,
  initialBrokerId,
  marketPrice = null,
  submitLabel,
  onSubmit,
  onClose,
}: Props) {
  // Sell: hanya broker yang punya lot aktif di simbol ini.
  const sellBrokers: PortfolioBroker[] = [];
  if (mode === "sell") {
    for (const item of holdings) {
      if (item.lots <= 0 || sellBrokers.some((b) => b.id === item.brokerId)) continue;
      const info = brokers.find((b) => b.id === item.brokerId);
      sellBrokers.push({
        id: item.brokerId,
        name: item.brokerName || info?.name || item.brokerId,
        buyFeePercent: info?.buyFeePercent ?? 0,
        sellFeePercent: info?.sellFeePercent ?? 0,
        activeLots: item.lots,
      });
    }
  }
  const brokerList = mode === "sell" ? sellBrokers : brokers;
  const includeNewOption = mode === "buy";

  const [lots, setLots] = useState(
    mode === "edit" && holding ? String(holding.lots) : "1",
  );
  const [price, setPrice] = useState(() => {
    if (mode === "edit" && holding) return String(holding.avgPrice);
    return marketPrice !== null ? String(marketPrice) : "";
  });
  const [brokerChoice, setBrokerChoice] = useState(() => {
    if (mode === "edit" && holding) return holding.brokerId;
    if (mode === "sell") return sellBrokers[0]?.id ?? "";
    if (mode === "buy" && initialBrokerId && brokers.some((b) => b.id === initialBrokerId)) {
      return initialBrokerId;
    }
    return brokers[0]?.id ?? NEW_BROKER;
  });
  const [newBrokerName, setNewBrokerName] = useState("");
  const [feePercent, setFeePercent] = useState(() => {
    if (mode === "buy" && initialBrokerId) {
      const preset = brokers.find((b) => b.id === initialBrokerId) ?? null;
      return String(defaultFee(preset, mode));
    }
    return String(defaultFee(brokerList[0] ?? null, mode));
  });
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const [pendingConfirm, setPendingConfirm] = useState<TransactionFormValues | null>(
    null,
  );

  const close = () => {
    if (pendingConfirm) {
      setPendingConfirm(null);
      return;
    }
    onClose();
  };
  useModalBehavior(true, close);

  const selectedHolding = holdings.find((h) => h.brokerId === brokerChoice) ?? null;
  const maxLots = selectedHolding?.lots ?? 0;

  const handleBrokerChange = (value: string) => {
    setBrokerChoice(value);
    const broker = brokerList.find((b) => b.id === value) ?? null;
    setFeePercent(String(defaultFee(broker, mode)));
  };

  // Estimasi realisasi (Sell) — murni hitung dari input, tanpa side effect.
  let sellEstimate: number | null = null;
  if (mode === "sell" && selectedHolding) {
    const lotsNumber = Number(lots);
    const priceNumber = Number(price);
    if (
      Number.isInteger(lotsNumber) &&
      lotsNumber >= 1 &&
      lotsNumber <= maxLots &&
      Number.isFinite(priceNumber) &&
      priceNumber > 0
    ) {
      try {
        const result = applySell(
          {
            lots: selectedHolding.lots,
            avgPrice: selectedHolding.avgPrice,
            costFee: selectedHolding.costFee,
          },
          {
            lots: lotsNumber,
            price: priceNumber,
            feeAmount: feeFromPercent(
              lotsNumber * 100 * priceNumber,
              Number(feePercent || 0),
            ),
          },
        );
        sellEstimate = result.realizedNet;
      } catch {
        sellEstimate = null;
      }
    }
  }

  const doSubmit = async (values: TransactionFormValues) => {
    setIsSubmitting(true);
    try {
      await onSubmit(values);
      setToast(`${symbol}: ${values.lots} lot @ ${values.price.toLocaleString("id-ID")}`);
      window.setTimeout(() => setToast(null), 3000);
      onClose();
    } catch (err) {
      setError((err as Error).message || "Gagal menyimpan transaksi.");
      setPendingConfirm(null);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    // Konfirmasi gabung sudah disetujui user → langsung eksekusi.
    if (pendingConfirm) {
      await doSubmit(pendingConfirm);
      return;
    }

    const lotsNumber = Number(lots);
    const priceNumber = Number(price);
    const feeNumber = parseFee(feePercent);

    if (!Number.isInteger(lotsNumber) || lotsNumber < 1) {
      setError("Jumlah lot harus bilangan bulat minimal 1.");
      return;
    }
    if (mode === "sell" && lotsNumber > maxLots) {
      setError(`Lot melebihi sisa posisi (${maxLots} lot).`);
      return;
    }
    if (!Number.isFinite(priceNumber) || priceNumber <= 0) {
      setError(
        mode === "sell"
          ? "Harga jual harus lebih dari 0."
          : "Harga rata-rata harus lebih dari 0.",
      );
      return;
    }
    if (feeNumber !== undefined && (!Number.isFinite(feeNumber) || feeNumber < 0 || feeNumber > 10)) {
      setError("Fee harus antara 0% dan 10%");
      return;
    }
    if (includeNewOption && brokerChoice === NEW_BROKER) {
      const trimmed = newBrokerName.trim();
      if (trimmed === "") {
        setError("Nama broker wajib diisi");
        return;
      }
      if (trimmed.length > 50) {
        setError("Nama broker maksimal 50 karakter");
        return;
      }
    }

    const values: TransactionFormValues = {
      lots: lotsNumber,
      price: priceNumber,
      feePercent: feeNumber,
    };
    if (includeNewOption && brokerChoice === NEW_BROKER) {
      values.newBrokerName = newBrokerName.trim();
    } else if (brokerChoice !== "") {
      values.brokerId = brokerChoice;
    }

    // Edit memindahkan broker ke broker yang sudah punya posisi simbol sama.
    if (
      mode === "edit" &&
      holding &&
      values.brokerId &&
      values.brokerId !== holding.brokerId &&
      holdings.some((h) => h.brokerId === values.brokerId && h.id !== holding.id)
    ) {
      const target = brokers.find((b) => b.id === values.brokerId);
      setPendingConfirm(values);
      setError(
        `Digabung dengan posisi di ${target?.name ?? "broker tujuan"}, harga rata-rata dihitung ulang. Lanjutkan?`,
      );
      return;
    }

    await doSubmit(values);
  };

  return (
    <>
      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-medium text-emerald-500 shadow-(--shadow)">
          {toast}
        </div>
      )}

      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        role="dialog"
        aria-modal="true"
        aria-label={`${title} ${symbol}`}
      >
        {/* Backdrop */}
        <div
          className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          onClick={close}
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
            <BrokerSelectField
              id={`portfolio-broker-${mode}`}
              label="Broker"
              brokers={brokerList}
              value={brokerChoice}
              includeNewOption={includeNewOption}
              newBrokerName={newBrokerName}
              onBrokerChange={handleBrokerChange}
              onNewNameChange={setNewBrokerName}
            />

            <div>
              <div className="flex items-center justify-between">
                <label htmlFor="portfolio-lots" className={labelClasses}>
                  Jumlah Lot
                </label>
                {mode === "sell" && (
                  <button
                    type="button"
                    onClick={() => setLots(String(maxLots))}
                    className="text-[10px] font-medium text-muted underline underline-offset-2 transition hover:text-foreground"
                  >
                    Sisa {maxLots} lot · Semua
                  </button>
                )}
              </div>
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
                {mode === "sell" ? "Harga Jual" : "Harga Rata-rata"}
              </label>
              <input
                id="portfolio-avg-price"
                type="number"
                min={0}
                step="any"
                required
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className={inputClasses}
              />
            </div>

            <div>
              <label htmlFor="portfolio-fee" className={labelClasses}>
                {mode === "sell" ? "Fee Jual (%)" : "Fee Beli (%)"}
              </label>
              <input
                id="portfolio-fee"
                type="number"
                min={0}
                max={10}
                step="any"
                placeholder="0"
                value={feePercent}
                onChange={(e) => setFeePercent(e.target.value)}
                className={inputClasses}
              />
            </div>

            {mode === "sell" && sellEstimate !== null && (
              <p
                className={`text-xs font-semibold ${
                  sellEstimate >= 0 ? "text-emerald-500" : "text-red-500"
                }`}
              >
                Estimasi P/L terealisasi: {sellEstimate >= 0 ? "+" : "-"}Rp{" "}
                {Math.abs(Math.round(sellEstimate)).toLocaleString("id-ID")}
              </p>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-white transition hover:bg-emerald-600 disabled:opacity-60"
            >
              {isSubmitting ? "Menyimpan…" : pendingConfirm ? "Lanjutkan" : submitLabel}
            </button>
          </form>
        </div>
      </div>
    </>
  );
}
