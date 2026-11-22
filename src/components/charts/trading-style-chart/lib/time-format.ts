export function formatHoverDate(time: unknown) {
  if (!time) return "-";

  if (typeof time === "string") {
    const parsed = new Date(time);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
    }
    return time;
  }

  if (typeof time === "number") {
    return new Date(time * 1000).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  if (typeof time === "object" && time !== null && "year" in time) {
    const maybeDate = time as { year: number; month: number; day: number };
    return new Date(
      maybeDate.year,
      maybeDate.month - 1,
      maybeDate.day,
    ).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  }

  return "-";
}

/** Format timestamp (detik UTC) sebagai jam "HH:mm" — dipakai untuk intraday. */
export function formatUTCClock(time: number): string {
  const date = new Date(time * 1000);
  return `${String(date.getUTCHours()).padStart(2, "0")}:${String(
    date.getUTCMinutes(),
  ).padStart(2, "0")}`;
}

const UTC_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

/** Format timestamp (detik UTC) sebagai "DD MMM HH:mm" — dipakai hourly 1W. */
export function formatUTCStamp(time: number): string {
  const date = new Date(time * 1000);
  return `${String(date.getUTCDate()).padStart(2, "0")} ${
    UTC_MONTHS[date.getUTCMonth()]
  } ${String(date.getUTCHours()).padStart(2, "0")}:${String(
    date.getUTCMinutes(),
  ).padStart(2, "0")}`;
}

/**
 * Parse string waktu WIB → timestamp UTC (detik).
 * Dukung "YYYY-MM-DD HH:mm" (hourly) atau "HH:mm" + `dateStr` (intraday).
 */
export function toTimestamp(timeStr: string, dateStr?: string): number {
  const full = timeStr.match(/^(\d{4})-(\d{2})-(\d{2}) (\d{2}):(\d{2})$/);
  if (full) {
    const [, y, m, d, hh, mm] = full.map(Number);
    return Date.UTC(y, m - 1, d, hh, mm) / 1000;
  }
  const [hh, mm] = timeStr.split(":").map(Number);
  const [y, mo, d] = (dateStr ?? "").split("-").map(Number);
  const year = y || new Date().getFullYear();
  const month = (mo || new Date().getMonth() + 1) - 1;
  const day = d || new Date().getDate();
  return Date.UTC(year, month, day, hh || 0, mm || 0) / 1000;
}
