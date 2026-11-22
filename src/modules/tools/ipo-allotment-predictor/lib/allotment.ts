export type RasioRitel = "1:2" | "1:1";

export type AllotmentInput = {
  hargaIPO: string;
  totalLot: string;
  totalInvestor: string;
  orderLot: string;
  rasio: RasioRitel;
};

export type AllotmentResult = {
  harga: number;
  totalLotNum: number;
  investorNum: number;
  orderLotNum: number;
  valid: boolean;
  nilaiOrder: number;
  kategori: "kecil" | "besar";
  totalDana: number;
  ritelPercent: number;
  nonRitelPercent: number;
  ritelPercentDisplay: string;
  nonRitelPercentDisplay: string;
  ritelPool: number;
  nonRitelPool: number;
  poolRitelKecil: number;
  poolRitelBesar: number;
  investorKecil: number;
  investorBesar: number;
  avgFinal: number;
  estimasiMin: number;
  estimasiMax: number;
  estimasiText: string;
};

export function predictAllotment(input: AllotmentInput): AllotmentResult {
  const harga = Number(input.hargaIPO);
  const totalLotNum = Number(input.totalLot);
  const investorNum = Number(input.totalInvestor);
  const orderLotNum = Number(input.orderLot);
  const valid = harga > 0 && totalLotNum > 0 && investorNum > 0 && orderLotNum > 0;

  const nilaiOrder = orderLotNum * harga * 100;
  const kategori: "kecil" | "besar" = nilaiOrder < 100_000_000 ? "kecil" : "besar";

  const totalDana = totalLotNum * harga * 100;
  let ritelPercent = 0.125;
  if (totalDana < 250_000_000_000) ritelPercent = 0.25;
  else if (totalDana < 500_000_000_000) ritelPercent = 0.2;
  else if (totalDana < 1_000_000_000_000) ritelPercent = 0.175;
  else ritelPercent = 0.125;

  const nonRitelPercent = 1 - ritelPercent;
  const ritelPercentDisplay = (ritelPercent * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 });
  const nonRitelPercentDisplay = (nonRitelPercent * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 });
  const ritelPool = totalLotNum * ritelPercent;
  const nonRitelPool = totalLotNum * nonRitelPercent;

  const rasioKecil = 1;
  const rasioBesar = input.rasio === "1:1" ? 1 : 2;
  const totalRasio = rasioKecil + rasioBesar;
  const poolRitelKecil = (ritelPool * rasioKecil) / totalRasio;
  const poolRitelBesar = (ritelPool * rasioBesar) / totalRasio;

  const investorKecil = investorNum * 0.9;
  const investorBesar = investorNum * 0.1;
  const avgKecil = poolRitelKecil / investorKecil;
  const avgBesar = poolRitelBesar / investorBesar;
  const priorityFactor = 1.35;
  const avgFinal = kategori === "kecil" ? avgKecil : avgBesar * priorityFactor;

  const maxAllowedLots = input.rasio === "1:1" ? Math.max(1, Math.floor(totalLotNum * 0.1)) : Infinity;
  const estimasiMin = Math.max(1, Math.floor(avgFinal * 0.75));
  const estimasiMax = Math.min(orderLotNum, Math.ceil(avgFinal * 1.25), maxAllowedLots);
  const estimasiText = estimasiMin === estimasiMax ? `${estimasiMin}` : `${estimasiMin} – ${estimasiMax}`;

  return {
    harga,
    totalLotNum,
    investorNum,
    orderLotNum,
    valid,
    nilaiOrder,
    kategori,
    totalDana,
    ritelPercent,
    nonRitelPercent,
    ritelPercentDisplay,
    nonRitelPercentDisplay,
    ritelPool,
    nonRitelPool,
    poolRitelKecil,
    poolRitelBesar,
    investorKecil,
    investorBesar,
    avgFinal,
    estimasiMin,
    estimasiMax,
    estimasiText,
  };
}
