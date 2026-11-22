"use client";

import { useMemo } from "react";
import type { IPO } from "../types";
import { formatDate, formatPct, getReturnStyle } from "../lib/formatters";

function IPOListView({ data }: { data: IPO[] }) {
  const returnFields = useMemo(() => [
    { label: "D+1", key: "ReturnD1" as keyof IPO, longTerm: false },
    { label: "D+2", key: "ReturnD2" as keyof IPO, longTerm: false },
    { label: "D+3", key: "ReturnD3" as keyof IPO, longTerm: false },
    { label: "D+4", key: "ReturnD4" as keyof IPO, longTerm: false },
    { label: "D+5", key: "ReturnD5" as keyof IPO, longTerm: false },
    { label: "D+6", key: "ReturnD6" as keyof IPO, longTerm: false },
    { label: "D+7", key: "ReturnD7" as keyof IPO, longTerm: false },
    { label: "M+1", key: "ReturnT30" as keyof IPO, longTerm: true },
    { label: "M+6", key: "ReturnT180" as keyof IPO, longTerm: true },
    { label: "Y+1", key: "ReturnT360" as keyof IPO, longTerm: true },
  ], []);

  const probabilities = useMemo(() => {
    return returnFields.map((field) => {
      let positive = 0, total = 0;
      data.forEach((ipo) => {
        const val = (ipo as any)[field.key];
        const num = typeof val === "string" ? parseFloat(val) : Number(val);
        if (!isNaN(num)) { total++; if (num > 0) positive++; }
      });
      return total > 0 ? Math.round((positive / total) * 100) : 0;
    });
  }, [data, returnFields]);

  const formatReturnValue = (val: string | number, longTerm: boolean) => {
    const num = typeof val === "string" ? parseFloat(val) : Number(val);
    if (isNaN(num)) return "-";
    if (longTerm) return `${num.toFixed(2)}%`;
    return formatPct(num.toString());
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm border border-(--border) border-collapse">
        <thead className="bg-(--surface-strong)">
          <tr>
            <th rowSpan={2} className="sticky left-0 z-20 px-3 py-2 border border-(--border) text-foreground bg-(--surface-strong)">Code / IPO Price</th>
            <th rowSpan={2} className="px-3 py-2 border border-(--border) text-foreground">Listing</th>
            <th rowSpan={2} className="px-3 py-2 border border-(--border) text-foreground">Board</th>
            <th rowSpan={2} className="px-3 py-2 border border-(--border) text-foreground">Record</th>
            <th colSpan={7} className="px-3 py-2 border border-(--border) text-center text-foreground">Daily</th>
            <th colSpan={3} className="px-3 py-2 border border-(--border) text-center text-foreground">Total</th>
          </tr>
          <tr>
            {returnFields.map((field, i) => (
              <th key={field.key as string} className="px-3 py-2 border border-(--border) text-foreground">
                <div className="flex flex-col items-center">
                  <span className="font-bold">{field.label}</span>
                  <span className="text-[11px] text-muted">({probabilities[i]}%)</span>
                </div>
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="text-foreground text-sm">
          {data.map((ipo, idx) => (
            <tr key={idx} className="hover:bg-(--surface-strong)">
              <td className="sticky left-0 z-10 bg-(--surface-strong) px-3 py-2 font-semibold border border-(--border)">
                {ipo.Code || "-"} <span className="ml-2 text-xs text-(--accent)">{ipo.IPOPrice || "-"}</span>
              </td>
              <td className="px-3 py-2 border border-(--border)">{ipo.ListingDate ? formatDate(ipo.ListingDate) : "-"}</td>
              <td className="px-3 py-2 border border-(--border)">{ipo.ListingBoard || "-"}</td>
              <td className="px-3 py-2 border border-(--border)">{ipo.Record || "-"}</td>
              {returnFields.map((field) => {
                const r = (ipo as any)[field.key];
                return (
                  <td key={field.key as string} className="px-2 py-1 text-center border border-(--border)">
                    <span className={`inline-block px-2 py-1 rounded font-semibold ${getReturnStyle(r)}`}>
                      {formatReturnValue(r, Boolean(field.longTerm))}
                    </span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default IPOListView;
