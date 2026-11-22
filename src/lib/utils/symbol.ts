export function normalizeIdxSymbol(raw: string) {
  const normalized = raw.trim().toUpperCase();
  if (!normalized) return "";
  return normalized.endsWith(".JK") ? normalized : `${normalized}.JK`;
}

export function stripJk(symbol: string) {
  return symbol.replace(/\.JK$/i, "");
}
