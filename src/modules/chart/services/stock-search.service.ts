import "server-only";

import { yahooFinance } from "@/lib/yahoo-finance";

type SearchQuote = {
  symbol?: string;
  shortname?: string;
  longname?: string;
  quoteType?: string;
  exchange?: string;
};

export type SearchResult = {
  symbol: string;
  name: string;
};

export async function searchIdxStocks(query: string): Promise<{ results: SearchResult[] }> {
  const data = await yahooFinance.search(query, {
    quotesCount: 10,
    newsCount: 0,
  });
  const results: SearchResult[] = [];
  const seen = new Set<string>();

  for (const quote of (data.quotes ?? []) as SearchQuote[]) {
    const symbol = quote.symbol;
    if (!symbol || quote.quoteType !== "EQUITY") continue;
    if (!symbol.endsWith(".JK") && quote.exchange !== "JKT") continue;
    const shortCode = symbol.replace(/\.JK$/i, "").toUpperCase();
    if (seen.has(shortCode)) continue;
    const name = quote.longname ?? quote.shortname;
    if (!name) continue;
    seen.add(shortCode);
    results.push({ symbol: shortCode, name: String(name) });
  }

  return { results };
}
