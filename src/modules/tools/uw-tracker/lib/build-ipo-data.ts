import detailIPO from "../data/ipo-details.json";
import type { IPO } from "../types";

/**
 * Bentuk daftar IPO per-underwriter dari detail IPO mentah.
 * Fungsi murni: satu baris JSON bisa melahirkan beberapa entri (satu per UW).
 */
export function buildIpoData(details: any[]): IPO[] {
  const ipoData: IPO[] = [];
  details.forEach((detail) => {
    const underwriters = detail["Underwriter(s)"] || "";
    if (underwriters && underwriters !== "-") {
      const uwArray = underwriters.split(",").map((u: string) => u.trim()).filter(Boolean);
      uwArray.forEach((uw: string) => {
        ipoData.push({
          UW: uw,
          Code: detail["Ticker Code"] || "-",
          Record: detail["Record"] || "",
          CompanyName: detail["Company Name"] || "-",
          IPOPrice: detail["Final Price (Rp)"]?.toString() || "-",
          ReturnD1: detail["Return D1"]?.toString() || "-",
          ReturnD2: detail["Return D2"]?.toString() || "-",
          ReturnD3: detail["Return D3"]?.toString() || "-",
          ReturnD4: detail["Return D4"]?.toString() || "-",
          ReturnD5: detail["Return D5"]?.toString() || "-",
          ReturnD6: detail["Return D6"]?.toString() || "-",
          ReturnD7: detail["Return D7"]?.toString() || "-",
          ReturnT30: detail["Return T30"]?.toString() || "-",
          ReturnT180: detail["Return T180"]?.toString() || "-",
          ReturnT360: detail["Return T360"]?.toString() || "-",
          ListingBoard: detail["Listing Board"] || "-",
          ListingDate: detail["Listing Date"] || "-",
          Sector: detail["Sector"] || "-",
          Subsector: detail["Subsector"] || "-",
          LineOfBusiness: detail["Line of Business"] || "-",
          NumberOfSharesOffered: detail["Number of shares offered"] || 0,
          PercentOfTotalShares: detail["% of Total Shares"] || 0,
          ParticipantAdmin: detail["Participant Admin"] || "-",
          Underwriters: detail["Underwriter(s)"] || "-",
          WarrantRatio: detail["Warrant per share ratio"] || 0,
          ExercisePrice: detail["Exercise Price (Warrant) (Rp)"] || "-",
          OversubscriptionRatio: detail["Oversubscribed Ratio"] ? Number(detail["Oversubscribed Ratio"]) : 0,
          ShareholdersThroughIPO: detail["Shareholders Though IPO"] ? Number(detail["Shareholders Though IPO"]) : 0,
        });
      });
    }
  });
  return ipoData;
}

export const ipoData: IPO[] = buildIpoData(detailIPO);
