export type DividendResult = {
  shares: number;
  bruto: number;
  pajak: number;
  neto: number;
  yieldPct: number;
};

export function calculateDividend(price: string, lot: string, dps: string, tax: string): DividendResult {
  const shares = parseInt(lot || "0") * 100;
  const bruto = shares * parseFloat(dps || "0");
  const pajak = (bruto * parseFloat(tax || "0")) / 100;
  const neto = bruto - pajak;
  const yieldPct = price && parseFloat(price) > 0 ? (parseFloat(dps || "0") / parseFloat(price)) * 100 : 0;
  return { shares, bruto, pajak, neto, yieldPct };
}
