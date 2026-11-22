export type NetForeignStock = {
  stockCode: string;
  close: number;
  totalForeignNet: number;
};

export type NetForeignDay = {
  date: string;
  stocks: NetForeignStock[];
};

export type NetForeignPayload = {
  lastUpdate: string;
  lastUpdateFormatted: string;
  totalDays: number;
  requestedDays: number;
  data: NetForeignDay[];
};

export type DayOption = 7 | 14 | 30;
export type FlowMode = "Akumulasi" | "Distribusi";

export type AggregateRow = {
  stockCode: string;
  totalForeignNet: number;
};

export type StockHistoryPoint = {
  date: string;
  close: number;
  totalForeignNet: number;
};

export type DailyTopRank = {
  date: string;
  buyRankMap: Map<string, number>;
  sellRankMap: Map<string, number>;
};
