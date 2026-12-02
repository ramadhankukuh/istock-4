"use client";

import { useState } from "react";
import { useModalBehavior } from "@/hooks/use-modal-behavior";

type Props = {
  title: string;
  message: string;
  confirmLabel: string;
  onConfirm: () => Promise<void>;
  onClose: () => void;
};

/**
 * Dialog konfirmasi aksi destruktif (hapus posisi/broker).
 * Parent me-render komponen ini secara kondisional saat dibuka.
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel,
  onConfirm,
  onClose,
}: Props) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useModalBehavior(true, onClose);

  const handleConfirm = async () => {
    setIsSubmitting(true);
    setError(null);
    try {
      await onConfirm();
      onClose();
    } catch (err) {
      setError((err as Error).message || "Gagal memproses permintaan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-sm rounded-4xl border border-(--border) bg-(--surface) p-5 shadow-(--shadow) sm:p-6">
        <p className="text-lg font-semibold text-foreground">{title}</p>
        <p className="mt-2 text-sm text-muted">{message}</p>

        {error && (
          <div className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs font-medium text-red-500">
            {error}
          </div>
        )}

        <div className="mt-5 flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="focus-ring flex-1 rounded-xl border border-(--border) bg-transparent py-2.5 text-sm font-medium text-foreground transition hover:bg-(--surface-strong)"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={isSubmitting}
            className="flex-1 rounded-xl bg-red-500 py-2.5 text-sm font-bold text-white transition hover:bg-red-600 disabled:opacity-60"
          >
            {isSubmitting ? "Memproses…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
