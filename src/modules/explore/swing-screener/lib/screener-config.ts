/**
 * Konfigurasi Swing Trade Screener.
 *
 * Nilai konfigurasi dituning terhadap kondisi pasar dan dapat disesuaikan
 * tanpa mengubah pipeline ingestion atau perhitungan indikator.
 */
export const screenerConfig = {
  /**
   * Rolling window histori OHLC per ticker di Turso (hari bursa).
   * Setiap kali cron selesai upsert, baris paling lama dipangkas sampai tiap
   * ticker menyisakan maksimal `historyDays` baris terakhir.
   */
  historyDays: 250,

  /** Minimal jumlah bar valid sebelum indikator dihitung. */
  minBars: 60,

  /** Skor minimal dari 6 sinyal. 3 = butuh setengah+ sinyal terpenuhi. */
  minScore: 3,

  /** Rentang RSI momentum. */
  rsi: { min: 55, max: 70 },

  /** Volume breakout: volume hari ini / rata-rata 20 hari. */
  volumeRatioMin: 2.0,

  /** Akumulasi asing: net foreign positif dalam N hari perdagangan terakhir. */
  foreignAccumulationDays: 5,

  /** Konfigurasi support/resistance zone (pivot + clustering). */
  srZone: {
    /** Jumlah bar kiri-kanan buat deteksi pivot high/low. */
    pivotLookback: 5,
    /** Toleransi (%) buat gabung level yang berdekatan jadi satu zone. */
    clusterTolerancePct: 1.5,
  } as const,

  /** Filter kualitas trade setup (dari hasil `computeTradeSetup`). */
  tradeSetupQuality: {
    /** Reward:Risk minimal — TP1 % gain dibagi SL % loss (absolut). */
    minRewardRiskRatio: 1.5,
    /** TP1 minimal harus berjarak sekian % dari entry, biar nggak terlalu deket. */
    minTp1Pct: 5,
  } as const,

  /** Kunci Redis tempat payload screener dicache. */
  cacheKey: "swingScreener",

  /** Berapa ticker yang diproses paralel per batch saat update cron. */
  concurrency: 4,
} as const;
