import { NextRequest, NextResponse } from "next/server";
import { fetchChartData } from "@/modules/chart/services/chart-data.service";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const symbol = searchParams.get("symbol") ?? "BBRI";

    if (!symbol.trim()) {
      return NextResponse.json(
        { error: "Symbol is required" },
        { status: 400 },
      );
    }

    const data = await fetchChartData(symbol);
    return NextResponse.json(data);
  } catch (error: unknown) {
    console.error("Failed to fetch chart data:", error);
    const message = error instanceof Error ? error.message : "Failed to fetch chart data";
    return NextResponse.json(
      { error: message },
      { status: 500 },
    );
  }
}
