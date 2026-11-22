import { getIntradayChart } from "@/modules/chart/services/intraday.service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = getIntradayChart;
