import type { IPO } from "../types";
import { InfoCard } from "./info-card";
import { calculateDanaDihimpun, formatDate, formatNumber, formatPct, getReturnStyle } from "../lib/formatters";

function IPOCard({ ipo }: { ipo: IPO }) {
  const underwriterList = ipo.Underwriters && ipo.Underwriters !== "-"
    ? ipo.Underwriters.split(",").map((uw) => uw.trim()).filter(Boolean)
    : [];
  return (
    <div className="rounded-2xl border border-(--border) bg-(--surface) shadow-(--shadow-soft) p-5">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-bold text-foreground">{ipo.Code || "-"}</h2>
        <span className="px-2 py-1 text-xs rounded-full bg-blue-100 dark:bg-blue-800 text-blue-600 dark:text-blue-200 font-medium">{ipo.UW || "-"}</span>
      </div>
      <p className="text-sm text-muted mb-3">{ipo.CompanyName || "-"}</p>
      <div className="flex flex-wrap gap-2 mb-3">
        {[ipo.Sector, ipo.Subsector, ipo.LineOfBusiness].map((v, i) => (
          <span key={i} className="inline-block px-2 py-1 rounded-lg text-xs font-medium bg-(--surface-strong) text-foreground">{v || "-"}</span>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm mb-3">
        <InfoCard label="Harga IPO" value={ipo.IPOPrice} />
        <InfoCard label="Listing" value={ipo.ListingDate ? formatDate(ipo.ListingDate) : "-"} />
        <InfoCard label="Papan" value={ipo.ListingBoard} />
        <InfoCard label="Record" value={ipo.Record} />
        {ipo.NumberOfSharesOffered && <InfoCard label="Total Saham (Lot)" value={formatNumber(ipo.NumberOfSharesOffered / 100)} />}
        {ipo.PercentOfTotalShares && <InfoCard label="% Total Saham" value={`${formatNumber(ipo.PercentOfTotalShares)}%`} />}
        <InfoCard label="Dana Dihimpun" value={calculateDanaDihimpun(ipo.NumberOfSharesOffered, ipo.IPOPrice)} />
        <InfoCard label={`Rasio Waran: ${ipo?.WarrantRatio ? ipo.WarrantRatio : "-"}`} value={`Exercise (Rp): ${ipo?.ExercisePrice ? ipo.ExercisePrice : "-"}`} />
      </div>
      <div className="mb-3">
        <p className="text-sm font-medium mb-2 text-foreground">Returns</p>
        <div className="grid grid-cols-4 gap-2 text-xs">
          {[ipo.ReturnD1, ipo.ReturnD2, ipo.ReturnD3, ipo.ReturnD4, ipo.ReturnD5, ipo.ReturnD6, ipo.ReturnD7].map((r, i) => (
            <div key={i} className={`p-2 rounded text-center ${getReturnStyle(r)}`}>
              <p className="text-[10px] font-medium text-muted">Day {i + 1}</p>
              <p className="font-semibold text-foreground">{r && !isNaN(parseFloat(r)) ? formatPct(r) : "-"}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 text-sm mb-3">
        <div className="p-2 rounded-lg bg-(--surface-strong) col-span-2">
          <p className="text-muted text-xs">Admin Partisipan</p>
          <p className="font-semibold text-foreground">{ipo.ParticipantAdmin || "-"}</p>
        </div>
        <div className="p-2 rounded-lg bg-(--surface-strong) col-span-2">
          <p className="text-muted text-xs">Underwriters</p>
          <div className="flex flex-wrap gap-1 mt-1">
            {underwriterList.length > 0 ? underwriterList.map((uw, idx) => (
              <span key={idx} className="px-2 py-1 bg-blue-100 dark:bg-blue-800 text-blue-600 dark:text-blue-200 rounded-full text-xs font-medium">{uw}</span>
            )) : (
              <span className="px-2 py-1 rounded-full text-xs font-medium bg-(--surface-strong) text-foreground">-</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default IPOCard;
