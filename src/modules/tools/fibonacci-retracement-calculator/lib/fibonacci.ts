export type FibLevel = {
  level: number;
  ratio: number;
  description: string;
  price: number;
};

export const fibBase = [
  { level: 0, ratio: 0.0, description: "Level awal" },
  { level: 23.6, ratio: 0.236, description: "Support/resistance lemah" },
  { level: 38.2, ratio: 0.382, description: "Level entry potensial" },
  { level: 50, ratio: 0.5, description: "Level psikologis penting" },
  { level: 61.8, ratio: 0.618, description: "Golden ratio - level kuat" },
  { level: 100, ratio: 1.0, description: "Level akhir" },
];

const parseNum = (v: string) => parseFloat(v.replace(/[^\d.,-]/g, "").replace(",", "."));

export function computeFibLevels(high: string, low: string, trend: string): FibLevel[] {
  const h = parseNum(high);
  const l = parseNum(low);
  if (!h || !l || h <= 0 || l <= 0 || h <= l) return [];
  const diff = h - l;
  const isUptrend = trend === "uptrend";
  return fibBase.map((f) => ({ ...f, price: isUptrend ? l + diff * f.ratio : h - diff * f.ratio }));
}
