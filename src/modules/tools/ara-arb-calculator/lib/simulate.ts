import {
  applyPriceFraction,
  getARAPercentage,
  getARBPercentage,
  getFloorPrice,
  type BoardType,
} from "./ara-arb";

export type PriceRow = {
  step: string;
  finalPrice: number;
  gainLoss: number;
  stepGainPct: number;
  totalGainPct: number;
  marketCap: number;
  isFloor?: boolean;
};

export function simulateARA(
  price: number,
  totalShares: number,
  days: number,
  boardType: BoardType,
  listedShares: number,
): PriceRow[] {
  let currentPrice = price;
  const initialInvestment = price * totalShares;
  const rows: PriceRow[] = [];
  for (let step = 1; step <= days; step++) {
    const araPercent = getARAPercentage(currentPrice, boardType);
    const theoretical = currentPrice + (currentPrice * araPercent) / 100;
    const finalPrice = applyPriceFraction(theoretical, true, boardType);
    rows.push({
      step: `#${step}`,
      finalPrice,
      gainLoss: finalPrice * totalShares - initialInvestment,
      stepGainPct: ((finalPrice - currentPrice) / currentPrice) * 100,
      totalGainPct: ((finalPrice - price) / price) * 100,
      marketCap: finalPrice * listedShares,
    });
    currentPrice = finalPrice;
  }
  return rows;
}

export function simulateARB(
  price: number,
  totalShares: number,
  days: number,
  boardType: BoardType,
  listedShares: number,
): PriceRow[] {
  const floorPrice = getFloorPrice(boardType);
  let currentPrice = price;
  const initialInvestment = price * totalShares;
  const rows: PriceRow[] = [];
  if (currentPrice <= floorPrice) {
    return [{
      step: "Floor",
      finalPrice: floorPrice,
      gainLoss: 0,
      stepGainPct: 0,
      totalGainPct: 0,
      marketCap: floorPrice * listedShares,
      isFloor: true,
    }];
  }
  for (let step = 1; step <= days; step++) {
    const arbPercent = getARBPercentage(currentPrice, boardType);
    const theoretical = currentPrice - (currentPrice * arbPercent) / 100;
    let finalPrice = applyPriceFraction(theoretical, false, boardType);
    if (finalPrice < floorPrice) finalPrice = floorPrice;
    rows.push({
      step: finalPrice === floorPrice ? "Floor" : `#${step}`,
      finalPrice,
      gainLoss: finalPrice * totalShares - initialInvestment,
      stepGainPct: ((finalPrice - currentPrice) / currentPrice) * 100,
      totalGainPct: ((finalPrice - price) / price) * 100,
      marketCap: finalPrice * listedShares,
      isFloor: finalPrice === floorPrice,
    });
    currentPrice = finalPrice;
    if (finalPrice === floorPrice) break;
  }
  return rows;
}
