export const formatNumber = (value: number | null, digits = 2) => {
  if (value === null || value === undefined) return "-";
  return new Intl.NumberFormat("id-ID", {
    maximumFractionDigits: digits,
    minimumFractionDigits: 0,
  }).format(value);
};
