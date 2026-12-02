import {
  deletePortfolio,
  getPortfolio,
  patchPortfolio,
} from "@/modules/portfolio/services/portfolio.service";
import { postPortfolioBuy } from "@/modules/portfolio/services/trade.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = getPortfolio;
export const POST = postPortfolioBuy;
export const PATCH = patchPortfolio;
export const DELETE = deletePortfolio;
