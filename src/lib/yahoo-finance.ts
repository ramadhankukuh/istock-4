import YahooFinance from "yahoo-finance2";
import { CHROME_121_USER_AGENT } from "@/lib/constants/http";

export const yahooFinance = new YahooFinance({
  fetchOptions: {
    headers: {
      "User-Agent": CHROME_121_USER_AGENT,
    },
  },
});
