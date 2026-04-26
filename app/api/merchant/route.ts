import { NextResponse } from "next/server";
import { getMerchantSummary } from "../../../lib/city-wallet";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const redemptions = Number(searchParams.get("redemptions") ?? 0);
  const declines = Number(searchParams.get("declines") ?? 0);

  return NextResponse.json(getMerchantSummary(redemptions, declines));
}
