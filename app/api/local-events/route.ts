import { NextResponse } from "next/server";
import { cityContextConfig } from "../../../lib/context-config";
import { getLocalPulse } from "../../../lib/local-events";

const NYC_FALLBACK = { lat: 40.758, lon: -73.9855 };

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = Number(searchParams.get("lat") ?? NYC_FALLBACK.lat);
  const lon = Number(searchParams.get("lon") ?? NYC_FALLBACK.lon);
  const requestedRadius = Number(searchParams.get("radius") ?? cityContextConfig.localPulseRadiusMeters);
  const requestedLimit = Number(searchParams.get("limit") ?? cityContextConfig.localPulseLimit);

  if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
    return NextResponse.json({ ok: false, error: "Invalid coordinates" }, { status: 400 });
  }

  const radiusMeters = Number.isFinite(requestedRadius)
    ? Math.min(Math.max(Math.round(requestedRadius), 500), 3500)
    : cityContextConfig.localPulseRadiusMeters;
  const limit = Number.isFinite(requestedLimit)
    ? Math.min(Math.max(Math.round(requestedLimit), 1), 12)
    : cityContextConfig.localPulseLimit;

  const result = await getLocalPulse({ lat, lon, radiusMeters, limit });
  return NextResponse.json({ ok: true, ...result });
}
