"use client";

import { useState } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";import { authClient } from "@/lib/auth-client";
import { addHolding } from "@/modules/portfolio/services/portfolio.client";
import { HoldingFormModal } from "@/modules/portfolio/components/holding-form-modal";

type Props = {
  symbol: string;
  price: number | null;
};

/**
 * Tombol "Add to Your Portfolio" — membuka modal input jumlah lot & harga
 * rata-rata. Belum login → diarahkan ke /login; login → POST /api/portfolio
 * (simbol sama otomatis digabung dengan rata-rata baru di server).
 */
export function AddToPortfolioButton({ symbol, price }: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const { data: session, isPending } = authClient.useSession();
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const handleOpen = () => {
    if (isPending) return;
    if (!session?.user) {
      const callbackUrl = searchParams.toString()
        ? `${pathname}?${searchParams.toString()}`
        : pathname;
      router.push(`/login?callbackUrl=${encodeURIComponent(callbackUrl)}`);
      return;
    }
    setOpen(true);
  };

  const handleSubmit = async (values: { lots: number; avgPrice: number }) => {
    await addHolding({ symbol, lots: values.lots, avgPrice: values.avgPrice });
    setToast(
      `Ditambahkan: ${symbol} (${values.lots} lot @ ${values.avgPrice.toLocaleString("id-ID")})`,
    );
    window.setTimeout(() => setToast(null), 3000);
  };

  return (
    <>
      <button
        type="button"
        onClick={handleOpen}
        className="w-full rounded-xl bg-emerald-500 py-3.5 text-sm font-bold text-white shadow-sm transition hover:bg-emerald-600 active:scale-[0.99]"
      >
        Add to Your Portfolio
      </button>

      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-medium text-emerald-500 shadow-(--shadow)">
          {toast}
        </div>
      )}

      <HoldingFormModal
        open={open}
        onClose={() => setOpen(false)}
        title="Add to Your Portfolio"
        symbol={symbol}
        initialAvgPrice={price ?? undefined}
        submitLabel="Simpan"
        onSubmit={handleSubmit}
      />
    </>
  );
}
