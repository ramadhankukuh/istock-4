export type IPOStatus = "ARA" | "ARB" | "CloseHijau" | "CloseMerah" | "Stagnan";

export function getIPOStatus(ipo: any): IPOStatus | null {
  const record = (ipo.Record || "").trim().toLowerCase();
  if (!record) return null;
  if (record.includes("ara") && !record.includes("arb")) return "ARA";
  if (record.includes("arb")) return "ARB";
  if (record.includes("close hijau")) return "CloseHijau";
  if (record.includes("close merah")) return "CloseMerah";
  if (record.includes("stagnan")) return "Stagnan";
  return null;
}
