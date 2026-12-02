"use client";

import { MAX_BROKERS } from "@/modules/portfolio/lib/portfolio-math";
import type { PortfolioBroker } from "@/modules/portfolio/types";

type Props = {
  brokers: PortfolioBroker[];
  onCreate: () => void;
  onEdit: (broker: PortfolioBroker) => void;
  onDelete: (broker: PortfolioBroker) => void;
};

function formatFee(value: number): string {
  return `${value.toLocaleString("id-ID", { maximumFractionDigits: 4 })}%`;
}

/** Tab Broker: daftar broker milik user + aksi edit/hapus/tambah. */
export function BrokersTab({ brokers, onCreate, onEdit, onDelete }: Props) {
  const isFull = brokers.length >= MAX_BROKERS;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-xs font-medium text-muted">
          {brokers.length}/{MAX_BROKERS} broker
        </p>
        <button
          type="button"
          onClick={onCreate}
          disabled={isFull}
          className="rounded-xl bg-emerald-500 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-600 disabled:opacity-60"
        >
          Tambah broker
        </button>
      </div>

      {brokers.length === 0 ? (
        <p className="py-6 text-center text-sm text-muted">
          Belum ada broker. Tambah broker untuk mulai mencatat posisi.
        </p>
      ) : (
        <ul className="space-y-2">
          {brokers.map((broker) => {
            const hasActiveLots = broker.activeLots > 0;
            return (
              <li
                key={broker.id}
                className="rounded-xl border border-(--border) bg-(--surface) p-3"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">
                      {broker.name}
                    </p>
                    <p className="truncate text-[10px] text-muted">
                      Beli {formatFee(broker.buyFeePercent)} · Jual{" "}
                      {formatFee(broker.sellFeePercent)} · {broker.activeLots} lot
                      aktif
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-3">
                    <button
                      type="button"
                      onClick={() => onEdit(broker)}
                      className="text-xs font-medium text-muted underline underline-offset-2 transition hover:text-foreground"
                    >
                      Edit
                    </button>
                    {hasActiveLots ? (
                      <span
                        className="cursor-not-allowed text-xs font-medium text-muted opacity-60"
                        title="Masih ada lot aktif"
                      >
                        Masih ada lot aktif
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => onDelete(broker)}
                        className="text-xs font-medium text-red-500 underline underline-offset-2 transition hover:opacity-80"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
