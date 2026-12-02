"use client";

import { Lock } from "lucide-react";
import { useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PromptState } from "@/components/ui/prompt-state";
import { TabBar } from "@/components/ui/tab-bar";
import { authClient } from "@/lib/auth-client";
import { useSessionGate } from "@/hooks/use-session-gate";
import { usePortfolio } from "@/modules/portfolio/hooks/use-portfolio";
import { usePortfolioTransactions } from "@/modules/portfolio/hooks/use-portfolio-transactions";
import { groupHoldingsBySymbol } from "@/modules/portfolio/lib/portfolio-groups";
import { totalSummary } from "@/modules/portfolio/lib/portfolio-math";
import { PortfolioSummaryHero } from "@/modules/portfolio/components/portfolio-summary-hero";
import { PortfolioAllocation } from "@/modules/portfolio/components/portfolio-allocation";
import { PositionsTab } from "@/modules/portfolio/components/positions-tab";
import { TransactionsTab } from "@/modules/portfolio/components/transactions-tab";
import { BrokersTab } from "@/modules/portfolio/components/brokers-tab";
import {
  HoldingFormModal,
  type TransactionFormValues,
} from "@/modules/portfolio/components/holding-form-modal";
import { BrokerFormModal } from "@/modules/portfolio/components/broker-form-modal";
import { ConfirmDialog } from "@/modules/portfolio/components/confirm-dialog";
import {
  createBroker,
  deleteBroker,
  updateBroker,
} from "@/modules/portfolio/services/portfolio.client";
import type { PortfolioBroker, PortfolioHolding } from "@/modules/portfolio/types";

type PortfolioTab = "posisi" | "riwayat" | "broker";

const TABS = [
  { key: "posisi", label: "Posisi" },
  { key: "riwayat", label: "Riwayat" },
  { key: "broker", label: "Broker" },
] as const;

function ListSkeleton() {
  return (
    <div className="space-y-3">
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-20 w-full rounded-2xl" />
      <Skeleton className="h-20 w-full rounded-2xl" />
    </div>
  );
}

// Tinggi header (61) + padding atas <main> (16 / lg 24) + area bottom nav (pb-24 = 96)
const GUEST_MIN_H =
  "flex min-h-[calc(100dvh-173px)] items-center justify-center lg:min-h-[calc(100dvh-181px)]";

export default function PortfolioPage() {
  const { data: session } = authClient.useSession();
  const gate = useSessionGate();
  const isAuthenticated = !!session?.user;

  const {
    data,
    isLoading,
    error,
    buy,
    sell,
    update,
    remove,
    reload,
  } = usePortfolio(isAuthenticated);
  const transactions = usePortfolioTransactions(isAuthenticated);

  const [tab, setTab] = useState<PortfolioTab>("posisi");
  const [buyTarget, setBuyTarget] = useState<
    { symbol: string; brokerId?: string } | null
  >(null);
  const [selling, setSelling] = useState<PortfolioHolding | null>(null);
  const [editing, setEditing] = useState<PortfolioHolding | null>(null);
  const [deleting, setDeleting] = useState<PortfolioHolding | null>(null);
  const [brokerForm, setBrokerForm] = useState<PortfolioBroker | null>(null);
  const [isCreatingBroker, setIsCreatingBroker] = useState(false);
  const [deletingBroker, setDeletingBroker] = useState<PortfolioBroker | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const summary = totalSummary(data.items);
  const groups = groupHoldingsBySymbol(data.items);
  const symbols = [...new Set(data.items.map((item) => item.symbol))];

  const showToast = (message: string) => {
    setToast(message);
    window.setTimeout(() => setToast(null), 3000);
  };

  const handleBuy = async (values: TransactionFormValues) => {
    if (!buyTarget) return;
    setActionError(null);
    await buy({
      symbol: buyTarget.symbol,
      lots: values.lots,
      avgPrice: values.price,
      brokerId: values.brokerId,
      newBrokerName: values.newBrokerName,
      feePercent: values.feePercent,
    });
    showToast(
      `Ditambahkan: ${buyTarget.symbol} (${values.lots} lot @ ${values.price.toLocaleString("id-ID")})`,
    );
  };

  const handleSell = async (values: TransactionFormValues) => {
    if (!selling) return;
    setActionError(null);
    const result = await sell({
      symbol: selling.symbol,
      brokerId: selling.brokerId,
      lots: values.lots,
      price: values.price,
      feePercent: values.feePercent,
    });
    const sign = result.realizedPnl >= 0 ? "+" : "-";
    showToast(
      `Realisasi: ${sign}Rp ${Math.abs(Math.round(result.realizedPnl)).toLocaleString("id-ID")} (sisa ${result.remainingLots} lot)`,
    );
  };

  const handleEdit = async (values: TransactionFormValues) => {
    if (!editing) return;
    setActionError(null);
    await update({
      id: editing.id,
      lots: values.lots,
      avgPrice: values.price,
      brokerId: values.brokerId ?? editing.brokerId,
    });
    showToast(`Perubahan ${editing.symbol} disimpan.`);
  };

  const handleDelete = async () => {
    if (!deleting) return;
    setActionError(null);
    await remove(deleting.id);
    showToast(`${deleting.symbol} dihapus dari portfolio.`);
  };

  const handleBrokerSubmit = async (values: {
    name: string;
    buyFeePercent: number;
    sellFeePercent: number;
  }) => {
    setActionError(null);
    if (brokerForm) {
      await updateBroker(brokerForm.id, values);
      showToast(`Broker ${values.name} disimpan.`);
    } else {
      await createBroker(values);
      showToast(`Broker ${values.name} ditambahkan.`);
    }
    await reload();
  };

  const handleBrokerDelete = async () => {
    if (!deletingBroker) return;
    setActionError(null);
    await deleteBroker(deletingBroker.id);
    showToast(`Broker ${deletingBroker.name} dihapus.`);
    await reload();
  };

  if (gate === "loading") {
    return (
      <section className={GUEST_MIN_H}>
        <Skeleton className="h-48 w-full rounded-4xl" />
      </section>
    );
  }

  if (!isAuthenticated) {
    return (
      <section className={GUEST_MIN_H}>
        <PromptState
          icon={Lock}
          titleAs="h1"
          title="Portfolio pribadi kamu"
          description="Simpan aset saham Indonesia, pantau nilai dan P&amp;L secara otomatis. Login untuk mengakses portfolio kamu."
          actionHref="/login?callbackUrl=%2Fportfolio"
          actionLabel="Login untuk akses"
        />
      </section>
    );
  }

  const deletingBrokerName = deletingBroker?.name ?? "";

  return (
    <section className="space-y-6">
      <h1 className="sr-only">Portfolio</h1>

      <PortfolioSummaryHero summary={summary} realizedTotal={data.realizedTotal} />

      {groups.length > 0 && <PortfolioAllocation groups={groups} />}

      {actionError && (
        <div className="rounded-2xl border border-red-500/30 bg-red-500/10 p-4 text-sm font-medium text-red-500">
          {actionError}
        </div>
      )}

      <div>
        <TabBar tabs={TABS} activeKey={tab} onChange={setTab} />
        <div className="mt-4">
          {tab === "posisi" &&
            (isLoading ? (
              <ListSkeleton />
            ) : error ? (
              <p className="py-6 text-center text-sm text-red-500">{error}</p>
            ) : groups.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">
                Belum ada aset. Tambahkan dari halaman Chart.
              </p>
            ) : (
              <PositionsTab
                groups={groups}
                onBuySymbol={(symbol) => {
                  setActionError(null);
                  setBuyTarget({ symbol });
                }}
                onBuyBroker={(holding) => {
                  setActionError(null);
                  setBuyTarget({ symbol: holding.symbol, brokerId: holding.brokerId });
                }}
                onSell={(holding) => {
                  setActionError(null);
                  setSelling(holding);
                }}
                onEdit={(holding) => {
                  setActionError(null);
                  setEditing(holding);
                }}
                onDelete={(holding) => {
                  setActionError(null);
                  setDeleting(holding);
                }}
              />
            ))}

          {tab === "riwayat" && (
            <TransactionsTab
              items={transactions.items}
              symbols={symbols}
              isLoading={transactions.isLoading}
              error={transactions.error}
            />
          )}

          {tab === "broker" &&
            (isLoading ? (
              <ListSkeleton />
            ) : error ? (
              <p className="py-6 text-center text-sm text-red-500">{error}</p>
            ) : (
              <BrokersTab
                brokers={data.brokers}
                onCreate={() => {
                  setActionError(null);
                  setIsCreatingBroker(true);
                }}
                onEdit={(broker) => {
                  setActionError(null);
                  setBrokerForm(broker);
                }}
                onDelete={(broker) => {
                  setActionError(null);
                  setDeletingBroker(broker);
                }}
              />
            ))}
        </div>
      </div>

      {toast && (
        <div className="fixed bottom-4 left-1/2 z-50 -translate-x-1/2 rounded-full border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-sm font-medium text-emerald-500 shadow-(--shadow)">
          {toast}
        </div>
      )}

      {buyTarget && (
        <HoldingFormModal
          mode="buy"
          title="Buy"
          symbol={buyTarget.symbol}
          brokers={data.brokers}
          holdings={data.items.filter((item) => item.symbol === buyTarget.symbol)}
          initialBrokerId={buyTarget.brokerId}
          marketPrice={
            data.items.find((item) => item.symbol === buyTarget.symbol)
              ?.currentPrice ?? null
          }
          submitLabel="Buy"
          onSubmit={handleBuy}
          onClose={() => setBuyTarget(null)}
        />
      )}

      {selling && (
        <HoldingFormModal
          mode="sell"
          title="Sell"
          symbol={selling.symbol}
          brokers={data.brokers}
          holdings={data.items.filter((item) => item.symbol === selling.symbol)}
          marketPrice={selling.currentPrice}
          submitLabel="Sell"
          onSubmit={handleSell}
          onClose={() => setSelling(null)}
        />
      )}

      {editing && (
        <HoldingFormModal
          mode="edit"
          title="Edit Aset"
          symbol={editing.symbol}
          brokers={data.brokers}
          holdings={data.items.filter((item) => item.symbol === editing.symbol)}
          holding={editing}
          submitLabel="Simpan Perubahan"
          onSubmit={handleEdit}
          onClose={() => setEditing(null)}
        />
      )}

      {deleting && (
        <ConfirmDialog
          title={`Hapus ${deleting.symbol}?`}
          message={`Posisi ${deleting.symbol} di ${deleting.brokerName} beserta riwayat transaksinya akan dihapus dan tidak masuk P/L terealisasi. Jika kamu menjual saham ini, gunakan Sell.`}
          confirmLabel="Hapus"
          onConfirm={handleDelete}
          onClose={() => setDeleting(null)}
        />
      )}

      {(isCreatingBroker || brokerForm) && (
        <BrokerFormModal
          broker={brokerForm}
          onSubmit={handleBrokerSubmit}
          onClose={() => {
            setIsCreatingBroker(false);
            setBrokerForm(null);
          }}
        />
      )}

      {deletingBroker && (
        <ConfirmDialog
          title={`Hapus ${deletingBrokerName}?`}
          message={`Broker ${deletingBrokerName} akan dihapus dari daftar kamu. Riwayat transaksi lama tetap menampilkan nama broker ini.`}
          confirmLabel="Hapus"
          onConfirm={handleBrokerDelete}
          onClose={() => setDeletingBroker(null)}
        />
      )}
    </section>
  );
}
