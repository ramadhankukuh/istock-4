import type { StockSummaryItem } from "@/modules/home/types";

export type BreadthCounts = {
  advancing: number;
  unchanged: number;
  declining: number;
  total: number;
};

/** Hitung breadth dari item stock summary (jalur Redis). */
export function countBreadth(items: StockSummaryItem[]): BreadthCounts {
  let advancing = 0;
  let unchanged = 0;
  let declining = 0;

  for (const item of items) {
    if (item.changePct > 0) advancing++;
    else if (item.changePct < 0) declining++;
    else unchanged++;
  }

  return { advancing, unchanged, declining, total: items.length };
}
