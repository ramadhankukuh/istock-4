import {
  BROWSER_USER_AGENT,
  CHROME_124_USER_AGENT,
} from "@/lib/constants/http";

export const IDX_BASE_URL = "https://www.idx.id";
export const IDX_FILE_BASE_URL = "https://www.idx.co.id";
export const IDX_ENDPOINTS = {
  stockSummary: `${IDX_BASE_URL}/primary/TradingSummary/GetStockSummary`,
  indexSummary: `${IDX_BASE_URL}/primary/TradingSummary/GetIndexSummary`,
  uma: `${IDX_BASE_URL}/primary/Home/GetUmaData`,
  suspend: `${IDX_BASE_URL}/primary/Home/GetSuspendData`,
} as const;

export const idxInfoHeaders = {
  Accept: "application/json",
  Referer: `${IDX_BASE_URL}/`,
  "User-Agent": BROWSER_USER_AGENT,
};

export const idxTradingHeaders = {
  Accept: "application/json, text/plain, */*",
  Referer: `${IDX_BASE_URL}/`,
  "User-Agent": CHROME_124_USER_AGENT,
};
