import { NextResponse } from "next/server";
import { createOfferToken, getScenarioById } from "../../../../lib/city-wallet";

type RouteContext = {
  params: Promise<{
    scenarioId?: string;
  }>;
};

export async function GET(_request: Request, context: RouteContext) {
  const { scenarioId } = await context.params;
  const scenario = getScenarioById(scenarioId);

  return NextResponse.json({
    offer: scenario,
    token: createOfferToken(scenario.id)
  });
}
