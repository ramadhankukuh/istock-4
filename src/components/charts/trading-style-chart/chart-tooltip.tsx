import { formatNumber } from "./chart-utils";

type HoverData = {
  date: string;
  open?: number;
  high?: number;
  low?: number;
  close?: number;
  value?: number;
};

export function ChartTooltip({
  data,
  position,
  dark,
}: {
  data: HoverData;
  position: { left: number; top: number };
  dark: boolean;
}) {
  const labelClass = dark ? "text-gray-400" : "text-gray-500";
  return (
    <div
      className={`pointer-events-none absolute z-10 rounded-lg px-3 py-2 text-xs backdrop-blur ${
        dark
          ? "border border-gray-700 bg-gray-900/90 text-gray-100"
          : "border border-gray-300 bg-white/95 text-gray-900"
      }`}
      style={{ left: position.left, top: position.top }}
    >
      <p><span className={labelClass}>Tanggal:</span>{" "}{data.date}</p>
      {data.value != null ? (
        <p><span className={labelClass}>Harga:</span>{" "}{formatNumber(data.value)}</p>
      ) : (
        <>
          <p><span className={labelClass}>Open:</span>{" "}{formatNumber(data.open ?? null)}</p>
          <p><span className={labelClass}>High:</span>{" "}{formatNumber(data.high ?? null)}</p>
          <p><span className={labelClass}>Low:</span>{" "}{formatNumber(data.low ?? null)}</p>
          <p><span className={labelClass}>Close:</span>{" "}{formatNumber(data.close ?? null)}</p>
        </>
      )}
    </div>
  );
}
