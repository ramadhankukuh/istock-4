"use client";

import { Cell, Pie, PieChart, ResponsiveContainer } from "recharts";
import { formatPercent } from "@/lib/utils/format";
import type { SymbolGroup } from "@/modules/portfolio/lib/portfolio-groups";

type Props = {
  groups: SymbolGroup[];
};

const SLICE_COLORS = [
  "#10b981",
  "#3b82f6",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
];
const OTHER_COLOR = "#94a3b8";
const MAX_SLICES = 6;

type Slice = { name: string; value: number; color: string };

/** Maks 6 irisan saham + sisanya digabung "Lainnya". */
function buildSlices(groups: SymbolGroup[]): Slice[] {
  const withValue = groups.filter((group) => group.value > 0);
  const top = withValue.slice(0, MAX_SLICES);
  const restValue = withValue
    .slice(MAX_SLICES)
    .reduce((sum, group) => sum + group.value, 0);

  const slices: Slice[] = top.map((group, index) => ({
    name: group.symbol,
    value: group.value,
    color: SLICE_COLORS[index % SLICE_COLORS.length],
  }));
  if (restValue > 0) {
    slices.push({ name: "Lainnya", value: restValue, color: OTHER_COLOR });
  }
  return slices;
}

/** Donut alokasi per saham + legenda persentase (mobile-first, tanpa scroll). */
export function PortfolioAllocation({ groups }: Props) {
  const slices = buildSlices(groups);
  if (slices.length === 0) return null;

  const total = slices.reduce((sum, slice) => sum + slice.value, 0);

  return (
    <div className="rounded-2xl border border-(--border) bg-(--surface) p-5 shadow-(--shadow-soft)">
      <p className="text-sm font-semibold text-foreground">Alokasi</p>
      <div className="mt-3 flex flex-col items-center gap-4 sm:flex-row sm:gap-6">
        <div className="h-44 w-44 shrink-0">
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <PieChart accessibilityLayer={false}>
              <Pie
                data={slices}
                dataKey="value"
                nameKey="name"
                innerRadius="62%"
                outerRadius="92%"
                paddingAngle={2}
                strokeWidth={0}
                stroke="none"
              >
                {slices.map((slice) => (
                  <Cell key={slice.name} fill={slice.color} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        </div>

        <ul className="w-full min-w-0 space-y-1.5">
          {slices.map((slice) => (
            <li
              key={slice.name}
              className="flex items-center justify-between gap-3 text-xs"
            >
              <span className="flex min-w-0 items-center gap-2">
                <span
                  className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: slice.color }}
                  aria-hidden
                />
                <span className="truncate font-medium text-foreground">
                  {slice.name}
                </span>
              </span>
              <span className="shrink-0 text-muted">
                {formatPercent((slice.value / total) * 100)}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
