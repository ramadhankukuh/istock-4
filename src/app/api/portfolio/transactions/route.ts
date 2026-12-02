import { getTransactions } from "@/modules/portfolio/services/transaction.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = getTransactions;
