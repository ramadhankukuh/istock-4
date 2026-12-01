"use client";

import { useMemo } from "react";
import {
  Area,
  AreaChart,
  ReferenceLine,
  ResponsiveContainer,
  XAxis,
  YAxis,
} from "recharts";
import { getBaselineSplit } from "@/modules/home/ihsg/lib/baseline-split";

type DataPoint = {
  time: string;
  price: number;
};

type Props = {
  data: DataPoint[];
  prevClose: number | null;
};

const UP_COLOR = "#14b8a6";
const DOWN_COLOR = "#ef4444";
const STROKE_ID = "ihsg-stroke-gradient";
const FILL_ID = "ihsg-fill-gradient";
const EDGE_OPACITY = 0.3;
const BASE_OPACITY = 0.02;

// Sisipkan prevClose sebagai titik "09:00" di awal data intraday supaya garis
// grafik mulai dari ReferenceLine (meniru Stockbit).
function prependPrevClose(
  original: DataPoint[],
  prevClose: number | null,
): DataPoint[] {
  if (prevClose === null || original.length === 0) return original;
  // Jika titik pertama sudah sama persis, jangan duplikasi
  if (original[0].price === prevClose) return original;
  return [{ time: "09:00", price: prevClose }, ...original];
}

function computeDomain(prices: number[]): [number, number] {
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const pad = (max - min || 1) * 0.02; // 2 % padding tipis
  return [min - pad, max + pad];
}

export default function IHSGRechartsChart({ data, prevClose }: Props) {
  const chartData = useMemo(
    () => prependPrevClose(data, prevClose),
    [data, prevClose],
  );

  if (data.length < 2) {
    return (
      <div className="flex h-full w-full items-center justify-center text-sm text-muted">
        Data intraday belum tersedia
      </div>
    );
  }

  const prices = chartData.map((d) => d.price);
  const basePrice = prevClose ?? prices[0];
  const { offset, isFlat } = getBaselineSplit(prices, basePrice);
  const hasUp = offset > 0;
  const hasDown = offset < 1;

  return (
    <div className="h-full w-full" style={{ pointerEvents: "none" }}>
      <ResponsiveContainer
        width="100%"
        height="100%"
        minWidth={0}
        minHeight={0}
      >
        <AreaChart
          data={chartData}
          margin={{ top: 0, right: 0, bottom: 0, left: 0 }}
          accessibilityLayer={false}
        >
          <defs>
            {/* Garis: pergantian warna tegas tepat di harga acuan. */}
            <linearGradient id={STROKE_ID} x1="0" y1="0" x2="0" y2="1">
              {hasUp && <stop offset={0} stopColor={UP_COLOR} />}
              {hasUp && <stop offset={offset} stopColor={UP_COLOR} />}
              {hasDown && <stop offset={offset} stopColor={DOWN_COLOR} />}
              {hasDown && <stop offset={1} stopColor={DOWN_COLOR} />}
            </linearGradient>
            {/* Area samar: memudar ke arah harga acuan. */}
            <linearGradient id={FILL_ID} x1="0" y1="0" x2="0" y2="1">
              {hasUp && (
                <stop offset={0} stopColor={UP_COLOR} stopOpacity={EDGE_OPACITY} />
              )}
              {hasUp && (
                <stop offset={offset} stopColor={UP_COLOR} stopOpacity={BASE_OPACITY} />
              )}
              {hasDown && (
                <stop offset={offset} stopColor={DOWN_COLOR} stopOpacity={BASE_OPACITY} />
              )}
              {hasDown && (
                <stop offset={1} stopColor={DOWN_COLOR} stopOpacity={EDGE_OPACITY} />
              )}
            </linearGradient>
          </defs>

          {/* Hidden axes — required by Recharts for scale computation */}
          <XAxis dataKey="time" hide />
          <YAxis hide domain={computeDomain(prices)} />

          <Area
            type="linear"
            dataKey="price"
            baseValue={basePrice}
            stroke={isFlat ? UP_COLOR : `url(#${STROKE_ID})`}
            strokeWidth={2.5}
            fill={`url(#${FILL_ID})`}
            fillOpacity={1}
            dot={false}
            activeDot={false}
            isAnimationActive={false}
            connectNulls={false}
          />

          {/* Garis putus-putus harga acuan (previous close) */}
          {prevClose !== null && (
            <ReferenceLine
              y={prevClose}
              stroke="#94a3b8"
              strokeDasharray="4 4"
              strokeWidth={1.5}
            />
          )}
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
