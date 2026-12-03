"use client";

import React from "react";
import { useModalBehavior } from "@/hooks/use-modal-behavior";
import { Skeleton } from "@/components/ui/skeleton";
import { TabBar } from "@/components/ui/tab-bar";
import MarketStatusBar from "@/modules/home/ihsg/components/market-status-bar";
import IHSGChartCard from "@/modules/home/ihsg/components/ihsg-chart-card";
import MacroSlider from "@/modules/home/macro/components/macro-slider";
import MacroHistoryPanel from "@/modules/home/macro/components/macro-history-panel";
import StockSummaryBoard from "@/modules/home/top-movers/components/stock-summary-board";
import StockBreadthBoard from "@/modules/home/breadth/components/stock-breadth-board";
import StockSummarySkeleton from "@/modules/home/top-movers/components/stock-summary-skeleton";
import UmaSuspendBoard from "@/modules/home/uma-suspend/components/uma-suspend-board";
import SectorBoard from "@/modules/home/sector/components/sector-board";
import SectionHeading from "@/components/ui/section-heading";
import { NewsSection } from "@/modules/home/news";
import { useMacroHistory } from "@/modules/home/macro/hooks/use-macro-history";
import { useMacro } from "@/modules/home/macro/hooks/use-macro";
import { useStockSummary } from "@/modules/home/top-movers/hooks/use-stock-summary";
import { useMarketLive } from "@/modules/home/live/hooks/use-market-live";
import { mapLiveMoversToBoards } from "@/modules/home/live/lib/movers-to-boards";
import { countBreadth } from "@/modules/home/breadth/lib/count-breadth";
import { useIndexSummary } from "@/modules/home/hooks/use-index-summary";
import { generateLeaderboards } from "@/modules/home/top-movers/lib/stock-summary-leaderboards";
import type { StockSummaryItem } from "@/modules/home/types";

function BoardSkeletonCard() {
  return (
    <div className="overflow-hidden rounded-2xl border border-(--border)">
      <div className="px-4 pt-3.5">
        <Skeleton className="h-4 w-24" />
      </div>
      <StockSummarySkeleton />
    </div>
  );
}

export default function HomeDashboard() {
  const { macro, isLoading: macroLoading } = useMacro();
  const {
    activeKey: activeMacroKey,
    setActiveKey: setActiveMacroKey,
    history: macroHistory,
    isLoading: macroHistoryLoading,
    error: macroHistoryError,
  } = useMacroHistory(macro);
  const {
    stockSummary,
    isLoading: summaryLoading,
    error: summaryError,
  } = useStockSummary();
  const { marketLive } = useMarketLive();
  const {
    indexSummary,
    isLoading: indexLoading,
    error: indexError,
  } = useIndexSummary();

  const netForeign = React.useMemo(() => {
    if (!stockSummary?.items) return 0;
    return (stockSummary.items as StockSummaryItem[]).reduce(
      (sum, item) => sum + item.foreignNet,
      0,
    );
  }, [stockSummary]);

  const [isMacroModalOpen, setIsMacroModalOpen] = React.useState(false);

  useModalBehavior(isMacroModalOpen, () => setIsMacroModalOpen(false));

  const leaderboards = React.useMemo(() => {
    const redisBoards = stockSummary
      ? generateLeaderboards(stockSummary.items as StockSummaryItem[])
      : null;
    // Saat live, 4 board realtime dari TradingView; sisanya tetap Redis.
    if (!redisBoards || !marketLive?.live) return redisBoards;
    return { ...redisBoards, ...mapLiveMoversToBoards(marketLive.movers) };
  }, [stockSummary, marketLive]);

  const summaryTabs = React.useMemo(
    () =>
      leaderboards
        ? [
            {
              key: "topValue",
              label: "Top Value",
              items: leaderboards.topValue,
            },
            {
              key: "topGainer",
              label: "Top Gainer",
              items: leaderboards.topGainer,
            },
            {
              key: "topLoser",
              label: "Top Loser",
              items: leaderboards.topLoser,
            },
            {
              key: "topFreq",
              label: "Top Frekuensi",
              items: leaderboards.topFreq,
            },
            {
              key: "topVolume",
              label: "Top Volume",
              items: leaderboards.topVolume,
            },
            {
              key: "netForeignBuy",
              label: "Net Foreign Buy",
              items: leaderboards.netForeignBuy,
            },
            {
              key: "netForeignSell",
              label: "Net Foreign Sell",
              items: leaderboards.netForeignSell,
            },
          ]
        : [],
    [leaderboards],
  );

  const [activeSummaryKey, setActiveSummaryKey] =
    React.useState<string>("topValue");

  const resolvedActiveSummaryKey = React.useMemo(() => {
    if (summaryTabs.length === 0) {
      return "";
    }

    const hasActiveSummary = summaryTabs.some(
      (tab) => tab.key === activeSummaryKey,
    );

    return hasActiveSummary ? activeSummaryKey : summaryTabs[0].key;
  }, [activeSummaryKey, summaryTabs]);

  const activeSummaryTab = React.useMemo(() => {
    return (
      summaryTabs.find((tab) => tab.key === resolvedActiveSummaryKey) ??
      summaryTabs[0]
    );
  }, [resolvedActiveSummaryKey, summaryTabs]);

  return (
    <section className="space-y-6">
      {/* Bar status market — full-bleed menempel di bawah header */}
      <MarketStatusBar />

      {/* Chart IHSG */}
      <IHSGChartCard ihsg={indexSummary?.ihsgSummary} netForeign={netForeign} />

      {/* Makro Indonesia */}
      <div className="space-y-3">
        <SectionHeading
          title="Makro Indonesia"
          showInfo={false}
        />
        {macroLoading ? (
          <div className="flex gap-3 overflow-x-auto py-2 hide-scrollbar snap-x snap-mandatory">
            {Array.from({ length: 5 }).map((_, i) => (
              <div
                key={`macro-skel-${i}`}
                className="min-w-52 shrink-0 snap-center"
              >
                <div className="rounded-3xl border border-(--border) bg-(--surface-strong) p-4 shadow-(--shadow-soft) sm:min-w-64">
                  <Skeleton className="mb-3 h-4 w-28" />
                  <Skeleton className="mb-4 h-8 w-36" />
                  <Skeleton className="h-3 w-20" />
                </div>
              </div>
            ))}
          </div>
        ) : macro && macro.length > 0 ? (
          <MacroSlider
            items={macro}
            activeKey={activeMacroKey}
            onSelect={(key) => {
              setActiveMacroKey(key);
              setIsMacroModalOpen(true);
            }}
          />
        ) : null}
      </div>

      {/* Top Movers — mobile: tab; desktop: semua board berdampingan */}
      <div className="space-y-3">
        <SectionHeading
          title="Top Movers"
          updatedAt={
            marketLive?.live
              ? marketLive.fetchedAtFormatted
              : stockSummary?.lastUpdateFormatted
          }
        />

        {summaryLoading ? (
          <>
            {/* Tab skeleton — mobile only */}
            <div className="hide-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b border-(--border) px-1 lg:hidden">
              {Array.from({ length: 7 }).map((_, i) => (
                <Skeleton
                  key={`tab-skel-${i}`}
                  className="h-10 w-24 shrink-0"
                />
              ))}
            </div>

            {/* Board skeleton mobile */}
            <div className="lg:hidden">
              <Skeleton className="h-5 w-24" />
              <StockSummarySkeleton />
            </div>

            {/* Board skeleton desktop */}
            <div className="hidden space-y-4 lg:block">
              <div className="grid gap-4 lg:grid-cols-3">
                {[0, 1, 2].map((i) => (
                  <BoardSkeletonCard key={`skel-gain-${i}`} />
                ))}
              </div>
              <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
                {[0, 1, 2, 3].map((i) => (
                  <BoardSkeletonCard key={`skel-vol-${i}`} />
                ))}
              </div>
            </div>
          </>
        ) : summaryError ? (
          <p className="pt-4 text-sm text-red-500">{summaryError}</p>
        ) : stockSummary && leaderboards ? (
          <>
            {/* Mobile: tab bar + board aktif */}
            <div className="lg:hidden">
              <TabBar
                tabs={summaryTabs.map((tab) => ({
                  key: tab.key,
                  label: tab.label,
                }))}
                activeKey={resolvedActiveSummaryKey}
                onChange={setActiveSummaryKey}
              />
            </div>
            <div className="lg:hidden">
              {activeSummaryTab ? (
                <StockSummaryBoard
                  title={activeSummaryTab.label}
                  items={activeSummaryTab.items}
                  variant="plain"
                />
              ) : null}
            </div>

            {/* Desktop: semua board tanpa tab */}
            <div className="hidden space-y-4 lg:block">
              {/* Baris 1 — kinerja */}
              <div className="grid gap-4 lg:grid-cols-3">
                <StockSummaryBoard
                  title="Top Gainer"
                  items={leaderboards.topGainer}
                  variant="bordered"
                />
                <StockSummaryBoard
                  title="Top Loser"
                  items={leaderboards.topLoser}
                  variant="bordered"
                />
                <StockSummaryBoard
                  title="Top Value"
                  items={leaderboards.topValue}
                  variant="bordered"
                />
              </div>
              {/* Baris 2 — aktivitas & asing */}
              <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-4">
                <StockSummaryBoard
                  title="Top Volume"
                  items={leaderboards.topVolume}
                  variant="bordered"
                />
                <StockSummaryBoard
                  title="Top Frekuensi"
                  items={leaderboards.topFreq}
                  variant="bordered"
                />
                <StockSummaryBoard
                  title="Net Foreign Buy"
                  items={leaderboards.netForeignBuy}
                  variant="bordered"
                />
                <StockSummaryBoard
                  title="Net Foreign Sell"
                  items={leaderboards.netForeignSell}
                  variant="bordered"
                />
              </div>
            </div>
          </>
        ) : null}
      </div>

      {/* Stock Breadth */}
      {stockSummary ? (
        marketLive?.live ? (
          <StockBreadthBoard counts={marketLive.breadth} />
        ) : (
          <StockBreadthBoard
            counts={countBreadth(stockSummary.items as StockSummaryItem[])}
          />
        )
      ) : null}

      {/* UMA, Suspend, Unsuspend */}
      <UmaSuspendBoard />

      {/* Sector & Indeks */}
      <div className="space-y-3">
        <SectionHeading
          title="Sector & Indeks"
          updatedAt={indexSummary?.lastUpdateFormatted}
        />

        {indexLoading ? (
          <div className="space-y-4">
            {/* Tab skeleton */}
            <div className="hide-scrollbar -mx-1 flex gap-1 overflow-x-auto border-b border-(--border) px-1">
              {Array.from({ length: 2 }).map((_, i) => (
                <Skeleton
                  key={`sector-tab-skel-${i}`}
                  className="h-10 w-24 shrink-0"
                />
              ))}
            </div>

            <div className="overflow-hidden rounded-2xl border border-(--border)">
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="bg-white/5 text-[11px] uppercase tracking-[0.16em] text-muted">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold">Nama</th>
                      <th className="px-4 py-3 text-right font-semibold">Chg</th>
                      <th className="px-4 py-3 text-right font-semibold">Val</th>
                      <th className="px-4 py-3 text-right font-semibold">Cap</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Array.from({ length: 6 }).map((_, i) => (
                      <tr key={`sector-skel-${i}`} className="border-t border-white/8">
                        <td className="px-4 py-4">
                          <div className="space-y-2">
                            <Skeleton className="h-4 w-32" />
                            <Skeleton className="h-5 w-14 rounded-full" />
                          </div>
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Skeleton className="ml-auto h-4 w-16" />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Skeleton className="ml-auto h-4 w-20" />
                        </td>
                        <td className="px-4 py-4 text-right">
                          <Skeleton className="ml-auto h-4 w-20" />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        ) : indexError ? (
          <div className="rounded-2xl border border-(--border) px-4 py-4 text-sm text-red-500">
            {indexError}
          </div>
        ) : (
          <SectorBoard indexSummary={indexSummary} />
        )}
      </div>

      {/* Berita Ekonomi & Pasar */}
      <NewsSection />

      {/* Modal Makro */}
      {isMacroModalOpen ? (
        <div
          className="fixed inset-0 z-50 flex items-stretch justify-center overflow-y-auto bg-background backdrop-blur-xl sm:items-start sm:bg-slate-950/45 sm:pt-12 sm:pb-8 sm:px-4 modal-overlay-enter"
          role="dialog"
          aria-modal="true"
          aria-label="Histori makro Indonesia"
          onClick={() => setIsMacroModalOpen(false)}
        >
          <div
            className="relative h-full w-full max-w-none modal-sheet-enter sm:h-auto sm:max-w-3xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="h-full w-full rounded-none sm:h-auto sm:rounded-[2.25rem]">
              <MacroHistoryPanel
                history={macroHistory}
                isLoading={macroLoading || macroHistoryLoading}
                error={macroHistoryError}
                onClose={() => setIsMacroModalOpen(false)}
              />
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}
