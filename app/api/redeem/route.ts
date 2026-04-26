import { NextResponse } from "next/server";
import { redeemOffer } from "../../../lib/city-wallet";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const result = redeemOffer(body?.scenarioId, body?.token);
    return NextResponse.json(result, { status: result.ok ? 200 : 400 });
  } catch {
    return NextResponse.json(
      {
        ok: false,
        token: "",
        message: "Invalid redemption request.",
        cashback: "€0.00",
        stampEarned: false
      },
      { status: 400 }
    );
  }
}
