export type WIBParts = {
  year: number;
  month: number;
  day: number;
  hours: number;
  minutes: number;
};

/**
 * Date baru yang field lokalnya = jam dinding WIB (untuk getHours/getDay/setHours).
 * ponytail: shift memakai tzOffset viewer; bila viewer melintasi transisi DST
 * lokal hasil bisa meleset ±1 jam — naikkan ke Intl API bila jadi masalah.
 */
export function toWibDate(date: Date): Date {
  const utc = date.getTime() + date.getTimezoneOffset() * 60_000;
  const wib = new Date(utc + 7 * 3_600_000);
  return wib;
}

export function toWIB(date: Date): WIBParts {
  const wib = toWibDate(date);
  return {
    year: wib.getFullYear(),
    month: wib.getMonth(),
    day: wib.getDate(),
    hours: wib.getHours(),
    minutes: wib.getMinutes(),
  };
}

export const formatDateWIB = (date: Date) => {
  const { year, month, day } = toWIB(date);
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
};

export const formatTimeWIB = (date: Date) => {
  const { hours, minutes } = toWIB(date);
  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
};

export function isIdxSessionTime(
  wib: Pick<WIBParts, "hours" | "minutes">,
  { includeClosingAuction }: { includeClosingAuction: boolean },
) {
  if (wib.hours < 9) return false;
  return (
    wib.hours < 16 ||
    (includeClosingAuction && wib.hours === 16 && wib.minutes === 0)
  );
}
