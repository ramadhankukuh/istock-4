export type VarResult = {
  value: number;
  percent: number;
  interpretation: string;
};

export const parseNum = (v: string) => parseFloat(v.replace(/[^\d.,-]/g, "").replace(/\./g, "").replace(",", "."));

export const formatCurrency = (n: number) => new Intl.NumberFormat("id-ID", { style: "currency", currency: "IDR", minimumFractionDigits: 0 }).format(n);

export const formatPercent = (n: number) => new Intl.NumberFormat("id-ID", { style: "percent", minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(n / 100);

export const getZ = (conf: string): number => {
  const z: Record<string, number> = { "99": 2.326, "95": 1.645, "90": 1.282 };
  return z[conf] ?? 1.645;
};

export function calculateVar(portfolioValue: string, volatility: string, days: string, confidence: string): VarResult | null {
  const pv = parseNum(portfolioValue);
  const vol = parseNum(volatility);
  const t = parseNum(days);
  if (!pv || pv <= 0 || !vol || vol <= 0 || vol >= 100 || !t || t <= 0) return null;
  const z = getZ(confidence);
  const varValue = pv * (vol / 100) * z * Math.sqrt(t);
  const varPercent = (varValue / pv) * 100;
  return {
    value: varValue,
    percent: varPercent,
    interpretation: `Dengan tingkat kepercayaan ${confidence}%, dalam periode ${t} hari ke depan, potensi kerugian maksimal portofolio Anda diperkirakan tidak akan melebihi ${formatCurrency(varValue)} (${formatPercent(varPercent)}) dari nilai portofolio.`,
  };
}
