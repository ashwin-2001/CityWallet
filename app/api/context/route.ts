import { NextResponse } from "next/server";
import { createCityWalletSnapshot } from "../../../lib/city-wallet";

export function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const scenarioId = searchParams.get("scenarioId");

  return NextResponse.json(createCityWalletSnapshot(scenarioId));
}
