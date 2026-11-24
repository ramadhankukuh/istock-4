import {
  deletePortfolio,
  getPortfolio,
  patchPortfolio,
  postPortfolio,
} from "@/modules/portfolio/services/portfolio.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = getPortfolio;
export const POST = postPortfolio;
export const PATCH = patchPortfolio;
export const DELETE = deletePortfolio;
