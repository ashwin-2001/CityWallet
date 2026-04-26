import { buildMaps, type MerchantRule, type NearbyOffer, type OfferAccent } from "./city-wallet";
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

type BuildNearbyOptions = {
  lat: number;
  lon: number;
  weather?: string;
  timeLabel?: string;
  radiusMeters?: number;
  limit?: number;
};

const FALLBACK_RADIUS_METRES = cityContextConfig.offerSearchRadiusMeters;
const DEFAULT_LIMIT = cityContextConfig.offerLimit;

export async function getNearbyOffers(options: BuildNearbyOptions): Promise<{
  offers: NearbyOffer[];
  source: "osm" | "fallback";
  generatedAt: string;
}> {
  const limit = options.limit ?? DEFAULT_LIMIT;
  const radiusMeters = options.radiusMeters ?? FALLBACK_RADIUS_METRES;

  try {
    const elements = await fetchOverpassPlaces(options.lat, options.lon, radiusMeters, limit);
    const offers = normalizeOverpassElements(elements, options)
      .slice(0, limit);

    if (offers.length > 0) {
      return { offers, source: "osm", generatedAt: new Date().toISOString() };
    }
  } catch (error) {
    console.warn("nearby-offers fallback:", error);
  }

  return {
    offers: buildFallbackOffers(options).slice(0, limit),
    source: "fallback",
    generatedAt: new Date().toISOString(),
  };
}

export function buildFallbackOffers(options: BuildNearbyOptions): NearbyOffer[] {
  const seeds = [
    { name: "Corner Ritual Cafe", category: "Cafe", bearing: 20, distance: 180 },
    { name: "Humanity Coffee Bar", category: "Coffee", bearing: 105, distance: 340 },
    { name: "Petal Market Espresso", category: "Cafe and flowers", bearing: 218, distance: 520 },
    { name: "Dot & Grain Bakery", category: "Bakery", bearing: 312, distance: 610 },
    { name: "Juniper Noodle House", category: "Restaurant", bearing: 48, distance: 760 },
    { name: "Velo Lunch Counter", category: "Fast food", bearing: 140, distance: 890 },
    { name: "Luna Gelato Window", category: "Ice cream", bearing: 188, distance: 980 },
    { name: "Aster Local Market", category: "Convenience", bearing: 244, distance: 1120 },
    { name: "Canal Bookshop Cafe", category: "Books and coffee", bearing: 285, distance: 1260 },
    { name: "Blue Fig Deli", category: "Deli", bearing: 326, distance: 1370 },
    { name: "Harbor Tea Room", category: "Tea", bearing: 72, distance: 1510 },
    { name: "Mosaic Dinner Spot", category: "Restaurant", bearing: 258, distance: 1680 },
  ];

  return seeds.map((seed, index) => {
    const point = offsetCoordinate(options.lat, options.lon, seed.distance, seed.bearing);
    return buildNearbyOffer({
      id: `fallback-${index + 1}`,
      name: seed.name,
      category: seed.category,
      address: "Nearby demo merchant",
      lat: point.lat,
      lng: point.lon,
      distanceMeters: haversineMetres(options.lat, options.lon, point.lat, point.lon),
      source: "fallback",
      weather: options.weather,
      timeLabel: options.timeLabel,
      index,
    });
  });
}

async function fetchOverpassPlaces(
  lat: number,
  lon: number,
  radiusMeters: number,
  limit: number,
): Promise<OverpassElement[]> {
  const query = `
    [out:json][timeout:10];
    (
      node[amenity~"cafe|restaurant|fast_food|food_court|bar|pub|ice_cream"](around:${Math.round(radiusMeters)},${lat},${lon});
      way[amenity~"cafe|restaurant|fast_food|food_court|bar|pub|ice_cream"](around:${Math.round(radiusMeters)},${lat},${lon});
      relation[amenity~"cafe|restaurant|fast_food|food_court|bar|pub|ice_cream"](around:${Math.round(radiusMeters)},${lat},${lon});
      node[shop~"coffee|bakery|confectionery|deli|convenience|greengrocer|books|florist"](around:${Math.round(radiusMeters)},${lat},${lon});
      way[shop~"coffee|bakery|confectionery|deli|convenience|greengrocer|books|florist"](around:${Math.round(radiusMeters)},${lat},${lon});
      relation[shop~"coffee|bakery|confectionery|deli|convenience|greengrocer|books|florist"](around:${Math.round(radiusMeters)},${lat},${lon});
    );
    out center ${Math.max(limit * 5, 40)};
  `;

  const response = await fetch("https://overpass-api.de/api/interpreter", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      "User-Agent": "CityWalletHackathon/1.0",
    },
    body: new URLSearchParams({ data: query }),
    next: { revalidate: 180 },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`overpass-${response.status}`);
  }

  const payload = (await response.json()) as { elements?: OverpassElement[]; remark?: string };
  if (!Array.isArray(payload.elements) || payload.elements.length === 0) {
    throw new Error(payload.remark ?? "overpass-empty");
  }
  return payload.elements;
}

function normalizeOverpassElements(elements: OverpassElement[], options: BuildNearbyOptions): NearbyOffer[] {
  const seen = new Set<string>();

  return elements
    .map((element, index) => {
      const lat = element.lat ?? element.center?.lat;
      const lng = element.lon ?? element.center?.lon;
      const name = (
        element.tags?.name ??
        element.tags?.brand ??
        element.tags?.operator
      )?.trim();

      if (!lat || !lng || !name) return null;
      const key = `${name.toLowerCase()}-${lat.toFixed(4)}-${lng.toFixed(4)}`;
      if (seen.has(key)) return null;
      seen.add(key);

      const distanceMeters = haversineMetres(options.lat, options.lon, lat, lng);
      return buildNearbyOffer({
        id: `osm-${element.id ?? index}`,
        name,
        category: humanizeCategory(element.tags?.amenity ?? element.tags?.shop ?? "local place"),
        address: readableAddress(element.tags),
        imageUrl: imageUrlFor(name, element.tags?.amenity ?? element.tags?.shop ?? "local place", element.tags?.image),
        lat,
        lng,
        distanceMeters,
        source: "osm",
        weather: options.weather,
        timeLabel: options.timeLabel,
        index,
      });
    })
    .filter((offer): offer is NearbyOffer => Boolean(offer))
    .sort((a, b) => b.rankScore - a.rankScore);
}

function buildNearbyOffer(input: {
  id: string;
  name: string;
  category: string;
  address: string;
  imageUrl?: string;
  lat: number;
  lng: number;
  distanceMeters: number;
  source: NearbyOffer["source"];
  weather?: string;
  timeLabel?: string;
  index: number;
}): NearbyOffer {
  const accent = chooseAccent(input.weather, input.timeLabel);
  const density = densityFor(input.index, accent);
  const maxDiscountPercent = accent === "market" ? 18 : accent === "commute" ? 30 : 25;
  const rule: MerchantRule = {
    goal: accent === "commute" ? "Convert passersby before the rush fades" : "Fill quiet seats with a humane, timely nudge",
    maxDiscountPercent,
    inventory: inventoryFor(accent, input.category),
    trigger: `${input.weather ?? "Live weather"} + ${density} + ${formatDistance(input.distanceMeters)} proximity`,
  };

  return {
    id: input.id,
    name: input.name,
    category: input.category,
    address: input.address,
    imageUrl: input.imageUrl ?? imageUrlFor(input.name, input.category),
    lat: input.lat,
    lng: input.lng,
    distance: formatDistance(input.distanceMeters),
    distanceMeters: Math.round(input.distanceMeters),
    source: input.source,
    rankScore: scoreOffer(input.distanceMeters, input.index, accent),
    payoneDensity: density,
    headline: headlineFor(accent),
    offerSeed: inventoryFor(accent, input.category).split(",")[0],
    urgencyReason: urgencyFor(accent, input.distanceMeters),
    visualTone: accent,
    contextDots: [
      `${formatDistance(input.distanceMeters)} away`,
      density,
      input.weather ?? "live context",
      input.timeLabel ?? "right now",
    ],
    rule,
    map: buildMaps({
      label: input.name,
      address: input.address,
      lat: input.lat,
      lng: input.lng,
      zoom: 16,
    }),
  };
}

function chooseAccent(weather?: string, timeLabel?: string): OfferAccent {
  const lowerWeather = (weather ?? "").toLowerCase();
  const lowerTime = (timeLabel ?? "").toLowerCase();
  if (lowerWeather.includes("rain") || lowerWeather.includes("drizzle")) return "rain";
  if (lowerTime.includes("18") || lowerTime.includes("commute") || lowerTime.includes("pm")) return "commute";
  if (lowerTime.includes("sat") || lowerTime.includes("sun") || lowerTime.includes("weekend")) return "market";
  return "warm";
}

function densityFor(index: number, accent: OfferAccent): string {
  const values = accent === "market"
    ? ["Market demand rising", "Basket size opportunity", "Footfall building"]
    : ["Only 14 Payone tx this hour", "Quiet counter window", "Demand 31% below normal"];
  return values[index % values.length];
}

function headlineFor(accent: OfferAccent): string {
  if (accent === "rain") return "Dry shelter, close by";
  if (accent === "commute") return "A better stop home";
  if (accent === "market") return "Local morning match";
  return "A warm nearby pause";
}

function inventoryFor(accent: OfferAccent, category: string): string {
  if (accent === "rain") return "Hot drink and covered seat, soup, warm pastry";
  if (accent === "commute") return "Takeaway coffee, pastry box, quick dinner bite";
  if (accent === "market") return "Local bundle, coffee pairing, fresh snack";
  return `${category} special, warm drink, snack pairing`;
}

function urgencyFor(accent: OfferAccent, distanceMeters: number): string {
  const distance = formatDistance(distanceMeters);
  if (accent === "rain") return `Rain context plus ${distance} walk makes shelter valuable now.`;
  if (accent === "commute") return `Route overlap is strongest while you are within ${distance}.`;
  if (accent === "market") return `The morning browsing window is active within ${distance}.`;
  return `Weather, proximity, and quiet demand align within ${distance}.`;
}

function scoreOffer(distanceMeters: number, index: number, accent: OfferAccent): number {
  const proximity = Math.max(0, 100 - distanceMeters / 20);
  const contextBoost = accent === "rain" ? 12 : accent === "warm" ? 10 : 8;
  return Math.round(proximity + contextBoost - index * 3);
}

function humanizeCategory(value: string): string {
  return value
    .replace(/_/g, " ")
    .replace(/\b\w/g, (char) => char.toUpperCase());
}

function readableAddress(tags?: Record<string, string | undefined>): string {
  if (!tags) return "OpenStreetMap nearby place";
  const street = tags["addr:street"];
  const number = tags["addr:housenumber"];
  if (street && number) return `${number} ${street}`;
  return street ?? tags["addr:full"] ?? tags["addr:housename"] ?? tags["addr:city"] ?? "OpenStreetMap nearby place";
}

const MERCHANT_IMAGES: Record<string, string> = {
  cafe: "photo-1554118811-1e0d58224f24",
  restaurant: "photo-1517248135467-4c7edcad34c4",
  fast_food: "photo-1568901346375-23c9450c58cd",
  bakery: "photo-1517433670267-08bbd4be890f",
  coffee: "photo-1509042239860-f550ce710b93",
  confectionery: "photo-1558326567-98ae2405596b",
};

const FALLBACK_IMAGES = [
  "photo-1559925393-8be0ec4767c8",
  "photo-1495474472287-4d71bcdd2085",
  "photo-1501339847302-ac426a4a7cbb",
  "photo-1445116572660-236099ec97a0",
  "photo-1442512595331-e89e73853f31",
  "photo-1521017432531-fbd92d768814",
];

function imageUrlFor(name: string, category: string, osmImage?: string): string {
  if (osmImage?.startsWith("http://") || osmImage?.startsWith("https://")) {
    return osmImage;
  }

  const lowerCat = category.toLowerCase().replace(/\s+/g, "_");
  const photoId = MERCHANT_IMAGES[lowerCat]
    ?? FALLBACK_IMAGES[Math.abs(hashCode(name)) % FALLBACK_IMAGES.length];
  return `https://images.unsplash.com/${photoId}?w=900&h=700&fit=crop&q=80`;
}

function hashCode(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  }
  return h;
}

function offsetCoordinate(lat: number, lon: number, metres: number, bearingDegrees: number) {
  const radius = 6_371_000;
  const bearing = (bearingDegrees * Math.PI) / 180;
  const lat1 = (lat * Math.PI) / 180;
  const lon1 = (lon * Math.PI) / 180;
  const angularDistance = metres / radius;

  const lat2 = Math.asin(
    Math.sin(lat1) * Math.cos(angularDistance) +
      Math.cos(lat1) * Math.sin(angularDistance) * Math.cos(bearing)
  );
  const lon2 =
    lon1 +
    Math.atan2(
      Math.sin(bearing) * Math.sin(angularDistance) * Math.cos(lat1),
      Math.cos(angularDistance) - Math.sin(lat1) * Math.sin(lat2)
    );

  return { lat: (lat2 * 180) / Math.PI, lon: (lon2 * 180) / Math.PI };
}

export const fallbackRadiusMeters = FALLBACK_RADIUS_METRES;
