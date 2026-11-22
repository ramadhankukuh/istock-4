export type Participation = "all" | "none" | "partial";

export type RightIssueInput = {
  oldPrice: string;
  oldLot: string;
  ratioOld: string;
  ratioNew: string;
  subsPrice: string;
  marketPrice: string;
  participation: Participation;
  subsPctManual: string;
};

export type RightIssueResult = {
  oldShares: number;
  rightsShares: number;
  effectivePct: number;
  rightsSubscribed: number;
  newShares: number;
  avgPrice: number;
  totalValue: number;
  gainLoss: number;
};

export function calculateRightIssue(input: RightIssueInput): RightIssueResult {
  const oldShares = parseInt(input.oldLot || "0") * 100;
  const rightsShares = input.ratioOld && input.ratioNew ? (oldShares * parseFloat(input.ratioNew)) / parseFloat(input.ratioOld) : 0;
  const effectivePct = input.participation === "all" ? 100 : input.participation === "none" ? 0 : parseFloat(input.subsPctManual || "0");
  const rightsSubscribed = rightsShares * (effectivePct / 100);
  const newShares = oldShares + rightsSubscribed;
  const avgPrice = newShares > 0 ? (oldShares * parseFloat(input.oldPrice || "0") + rightsSubscribed * parseFloat(input.subsPrice || "0")) / newShares : 0;
  const totalValue = newShares * avgPrice;
  const gainLoss = input.marketPrice && avgPrice > 0 ? (parseFloat(input.marketPrice) - avgPrice) * newShares : 0;
  return { oldShares, rightsShares, effectivePct, rightsSubscribed, newShares, avgPrice, totalValue, gainLoss };
}
