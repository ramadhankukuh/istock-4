// ponytail: URL worker TradingView ditulis literal atas permintaan user
// (brief §5.1 mewajibkan env). plafon: ganti URL = edit file ini + deploy;
// pindah ke env TV_WORKER_URL bila URL sering berubah.
export const MARKET_LIVE_WORKER_URL = "https://tv.kuhxcode.workers.dev";

// Timeout fetch ke worker TradingView per request.
export const MARKET_LIVE_FETCH_TIMEOUT_MS = 4000;
// Jumlah baris per board yang diminta dari worker (?limit=).
export const MARKET_LIVE_MOVER_LIMIT = 5;
// Summary dianggap valid minimal sebanyak ini; di bawahnya data belum siap.
export const MARKET_LIVE_MIN_STOCKS = 300;
// Interval polling FE saat live (selaras cache worker 60 detik).
export const MARKET_LIVE_POLL_INTERVAL_MS = 60_000;
