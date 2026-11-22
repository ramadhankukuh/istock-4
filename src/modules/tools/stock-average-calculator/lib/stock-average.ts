export type Transaction = {
  id: number;
  price: number;
  lot: number;
};

export type StockAverageResult = {
  totalShares: number;
  totalModal: number;
  averagePrice: number;
};

export function calculateAverage(transactions: Transaction[]): StockAverageResult {
  const totalShares = transactions.reduce((sum, t) => sum + t.lot * 100, 0);
  const totalModal = transactions.reduce((sum, t) => sum + t.price * t.lot * 100, 0);
  const averagePrice = totalShares > 0 ? totalModal / totalShares : 0;
  return { totalShares, totalModal, averagePrice };
}
