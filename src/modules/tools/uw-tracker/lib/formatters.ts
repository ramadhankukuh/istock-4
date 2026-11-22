export function formatDate(dateStr: string) {
  if (!dateStr) return "-";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("id-ID", { day: "2-digit", month: "2-digit", year: "numeric" });
}

export function getReturnStyle(val: string) {
  const num = parseFloat(val);
  if (!val || Number.isNaN(num) || num === 0) return "bg-gray-100 text-gray-700 dark:bg-gray-700/50 dark:text-gray-300";
  if (num > 0) return num >= 0.2 ? "bg-green-300 text-green-900 dark:bg-green-800/60 dark:text-green-200" : "bg-green-100 text-green-700 dark:bg-green-600/40 dark:text-green-100";
  return num <= -0.2 ? "bg-red-300 text-red-900 dark:bg-red-800/60 dark:text-red-200" : "bg-red-100 text-red-700 dark:bg-red-600/40 dark:text-red-100";
}

export function formatNumber(num: number) {
  return num.toLocaleString("id-ID");
}

export function formatPct(val: string) {
  const num = parseFloat(val);
  if (isNaN(num)) return "-";
  return `${(num * 100).toFixed(1)}%`;
}

export function calculateDanaDihimpun(shares?: number, ipoPrice?: string | number) {
  if (!shares || !ipoPrice) return "-";
  const price = typeof ipoPrice === "string" ? parseFloat(ipoPrice.replace(/[^0-9]/g, "")) : ipoPrice;
  if (isNaN(price)) return "-";
  const dana = shares * price;
  let formatted = "";
  let suffix = "";
  if (dana >= 1_000_000_000_000) { formatted = (dana / 1_000_000_000_000).toFixed(2); suffix = " T"; }
  else if (dana >= 1_000_000_000) { formatted = (dana / 1_000_000_000).toFixed(2); suffix = " M"; }
  else if (dana >= 1_000_000) { formatted = (dana / 1_000_000_000).toFixed(2); suffix = " Jt"; }
  else { formatted = dana.toFixed(0); }
  const withSeparator = formatted.replace(/\B(?=(\d{3})+(?!\d))/g, ".").replace(".00", "");
  return `Rp ${withSeparator}${suffix}`;
}
