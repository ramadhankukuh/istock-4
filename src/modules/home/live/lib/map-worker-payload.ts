import { formatWIB } from "@/lib/utils/date";
import type { LiveMoverItem, MarketLivePayload } from "../types";

// Bentuk respons worker TradingView; hanya field yang dipakai fitur ini.
export type WorkerMoverRow = {
  code: string;
  name: string;
  change_pct: number | null;
  value: number | null;
  volume: number | null;
};

export type WorkerDashboard = {
  fetched_at: string;
  gainers: WorkerMoverRow[];
  losers: WorkerMoverRow[];
  value: WorkerMoverRow[];
  volume: WorkerMoverRow[];
};

export type WorkerSummary = {
  fetched_at: string;
  data: { stocks: number; up: number; down: number };
};

function toMoverItem(row: WorkerMoverRow): LiveMoverItem | null {
  const code = row.code.trim();
  if (!code) return null;
  return {
    stockCode: code,
    stockName: row.name,
    changePct:
      row.change_pct === null ? null : Number(row.change_pct.toFixed(2)),
    value: row.value,
    volume: row.volume,
  };
}

function toMoverItems(rows: WorkerMoverRow[]): LiveMoverItem[] {
  return rows
    .map(toMoverItem)
    .filter((row): row is LiveMoverItem => row !== null);
}

/**
 * Gabungkan hasil `/dashboard` dan `/summary` worker menjadi payload live.
 * `unchanged` dihitung sebagai sisa agar advancing+unchanged+declining === total
 * (baris `change_pct` null di worker dihitung "tetap", sama seperti jalur Redis).
 */
export function buildLivePayload(
  dashboard: WorkerDashboard,
  summary: WorkerSummary,
): MarketLivePayload {
  const { stocks, up, down } = summary.data;

  return {
    live: true,
    source: "tradingview",
    fetchedAt: dashboard.fetched_at,
    fetchedAtFormatted: formatWIB(new Date(dashboard.fetched_at)),
    movers: {
      gainers: toMoverItems(dashboard.gainers),
      losers: toMoverItems(dashboard.losers),
      value: toMoverItems(dashboard.value),
      volume: toMoverItems(dashboard.volume),
    },
    breadth: {
      total: stocks,
      advancing: up,
      declining: down,
      unchanged: stocks - up - down,
    },
  };
}
