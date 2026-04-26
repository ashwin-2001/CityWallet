import { NextResponse } from "next/server";
import { cityContextConfig } from "../../../lib/context-config";
import { getNearbyOffers } from "../../../lib/nearby-offers";

const NYC_FALLBACK = { lat: 40.758, lon: -73.9855 };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat") ?? NYC_FALLBACK.lat);
  const lon = Number(searchParams.get("lon") ?? NYC_FALLBACK.lon);
  const weather = searchParams.get("weather") ?? undefined;
  const timeLabel = searchParams.get("time") ?? undefined;
  const requestedRadius = Number(searchParams.get("radius") ?? cityContextConfig.offerSearchRadiusMeters);
  const requestedLimit = Number(searchParams.get("limit") ?? cityContextConfig.offerLimit);

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return NextResponse.json({ ok: false, error: "Invalid coordinates" }, { status: 400 });
  }

  const radiusMeters = Number.isFinite(requestedRadius)
    ? Math.min(Math.max(Math.round(requestedRadius), 500), 3000)
    : cityContextConfig.offerSearchRadiusMeters;
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.round(requestedLimit), 4), 18)
    : cityContextConfig.offerLimit;

  const result = await getNearbyOffers({ lat, lon, weather, timeLabel, radiusMeters, limit });
  return NextResponse.json({ ok: true, ...result });
}
