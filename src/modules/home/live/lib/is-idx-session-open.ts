import { isTradingDay, toWIBDateString } from "@/lib/utils/trading-day";
import { toWibDate, toWIB } from "@/lib/utils/wib";

/**
 * Apakah sesi perdagangan IDX sedang buka pada `now`.
 * Jam mengikuti `home/ihsg/lib/market-status.ts`: Senin-Kamis
 * 09:00-12:00 & 13:30-16:00, Jumat 09:00-11:30 & 14:00-16:00 WIB.
 * Jam istirahat dihitung tutup (tidak live).
 */
export function isIdxSessionOpen(now: Date): boolean {
  if (!isTradingDay(toWIBDateString(now))) return false;

  const day = toWibDate(now).getDay();
  const { hours, minutes } = toWIB(now);
  const time = hours * 60 + minutes;

  const morningEnd = day === 5 ? 11 * 60 + 30 : 12 * 60;
  const afternoonStart = day === 5 ? 14 * 60 : 13 * 60 + 30;

  return (
    (time >= 9 * 60 && time < morningEnd) ||
    (time >= afternoonStart && time < 16 * 60)
  );
}
