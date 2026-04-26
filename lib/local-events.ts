import { type LocalEventSignal } from "./city-wallet";
import { cityContextConfig } from "./context-config";
import { formatDistance, haversineMetres } from "./geo";

type OverpassElement = {
  id?: number;
  lat?: number;
  lon?: number;
  center?: {
    lat?: number;
    lon?: number;
  };
  tags?: Record<string, string | undefined>;
};

type BuildLocalPulseOptions = {
  lat: number;
  lon: number;
  radiusMeters?: number;
  limit?: number;
};

export async function getLocalPulse(options: BuildLocalPulseOptions): Promise<{
  events: LocalEventSignal[];
  source: "osm" | "time" | "fallback";
  generatedAt: string;
}> {
  const limit = options.limit ?? cityContextConfig.localPulseLimit;
  const radiusMeters = options.radiusMeters ?? cityContextConfig.localPulseRadiusMeters;

  try {
    const elements = await fetchOverpassLocalPulse(options.lat, options.lon, radiusMeters, limit);
    const events = normalizeLocalPulse(elements, options).slice(0, limit);
    if (events.length > 0) {
      return { events, source: "osm", generatedAt: new Date().toISOString() };
    }
  } catch (error) {
    console.warn("local-pulse fallback:", error);
  }

  return {
    events: buildTimeBasedPulse(options).slice(0, limit),
    source: "time",
    generatedAt: new Date().toISOString(),
  };
}

async function fetchOverpassLocalPulse(
  lat: number,
  lon: number,
  radiusMeters: number,
  limit: number,
): Promise<OverpassElement[]> {
  const amenity = cityContextConfig.eventAmenityTags.join("|");
  const tourism = cityContextConfig.eventTourismTags.join("|");
  const leisure = cityContextConfig.eventLeisureTags.join("|");
  const roundedRadius = Math.round(radiusMeters);
  const query = `
    [out:json][timeout:10];
    (
      node[amenity~"${amenity}"](around:${roundedRadius},${lat},${lon});
      way[amenity~"${amenity}"](around:${roundedRadius},${lat},${lon});
      relation[amenity~"${amenity}"](around:${roundedRadius},${lat},${lon});
      node[tourism~"${tourism}"](around:${roundedRadius},${lat},${lon});
      way[tourism~"${tourism}"](around:${roundedRadius},${lat},${lon});
      relation[tourism~"${tourism}"](around:${roundedRadius},${lat},${lon});
      node[leisure~"${leisure}"](around:${roundedRadius},${lat},${lon});
      way[leisure~"${leisure}"](around:${roundedRadius},${lat},${lon});
      relation[leisure~"${leisure}"](around:${roundedRadius},${lat},${lon});
    );
    out center ${Math.max(limit * 4, 24)};
  `;

  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "CityWalletHackathon/1.0",
    },
    body: new URLSearchParams({ data: query }),
    next: { revalidate: 300 },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) throw new Error(`overpass-${response.status}`);
  const payload = (await response.json()) as { elements?: OverpassElement[]; remark?: string };
  if (!Array.isArray(payload.elements) || payload.elements.length === 0) {
    throw new Error(payload.remark ?? "overpass-empty");
  }
  return payload.elements;
}

function normalizeLocalPulse(elements: OverpassElement[], options: BuildLocalPulseOptions): LocalEventSignal[] {
  const seen = new Set<string>();

  return elements
    .map((element, index) => {
      const lat = element.lat ?? element.center?.lat;
      const lon = element.lon ?? element.center?.lon;
      const tags = element.tags;
      const title = (tags?.name ?? tags?.brand ?? tags?.operator)?.trim();
      if (!lat || !lon || !title) return null;

      const key = `${title.toLowerCase()}-${lat.toFixed(4)}-${lon.toFixed(4)}`;
      if (seen.has(key)) return null;
      seen.add(key);

      const category = humanize(tags?.amenity ?? tags?.tourism ?? tags?.leisure ?? "local pulse");
      const distanceMeters = haversineMetres(options.lat, options.lon, lat, lon);

      return {
        id: `pulse-${element.id ?? index}`,
        title,
        category,
        distance: formatDistance(distanceMeters),
        distanceMeters: Math.round(distanceMeters),
        source: "osm" as const,
        urgency: urgencyFor(category, distanceMeters),
        contextDots: [`${formatDistance(distanceMeters)} away`, category, "local pulse", "OSM live"],
      };
    })
    .filter((event): event is LocalEventSignal => Boolean(event))
    .sort((a, b) => a.distanceMeters - b.distanceMeters);
}

function buildTimeBasedPulse(options: BuildLocalPulseOptions): LocalEventSignal[] {
  const hour = new Date().getHours();
  const seed =
    hour < 11
      ? { title: "Morning footfall building", category: "Market rhythm", distance: 520 }
      : hour < 15
        ? { title: "Lunch break browsing window", category: "Office lunch", distance: 430 }
        : hour < 19
          ? { title: "After-work route overlap", category: "Commute pulse", distance: 680 }
          : { title: "Evening social drift", category: "Local nightlife", distance: 760 };

  return [{
    id: "pulse-time-1",
    title: seed.title,
    category: seed.category,
    distance: formatDistance(seed.distance),
    distanceMeters: seed.distance,
    source: "time",
    urgency: `${seed.category} makes nearby merchants more relevant right now.`,
    contextDots: [formatDistance(seed.distance), seed.category, "time pattern", `${hour}:00`],
  }];
}

function urgencyFor(category: string, distanceMeters: number): string {
  return `${category} within ${formatDistance(distanceMeters)} can shift local demand in the next few minutes.`;
}

function humanize(value: string): string {
  return value.replace(/_/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());
}
