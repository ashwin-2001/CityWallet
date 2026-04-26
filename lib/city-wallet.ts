export type Screen = "today" | "offer" | "why" | "pay" | "privacy" | "stamps" | "me" | "merchant" | "agent";
export type ScenarioId = "cold" | "rain" | "commute" | "weekend";
export type OfferVariant = "hero" | "stack" | "strip" | "grid";
export type OfferAccent = "warm" | "rain" | "commute" | "market";

export type AIOfferContent = {
  headline: string;
  offer: string;
  price: string;
  original: string;
  saving: string;
  discountPercent: number;
  emotionalCopy: string;
  expires: string;
  accent: OfferAccent;
  whyBullets?: string[];
  contextDots?: string[];
  merchantInsight?: string;
  urgencyReason?: string;
  visualTone?: string;
};

export type WeatherData = {
  temp: number;
  feels: number;
  condition: string;
  icon: string;
  humidity: number;
  wind: number;
  city: string;
  live: boolean;
};

export type LocalEventSignal = {
  id: string;
  title: string;
  category: string;
  distance: string;
  distanceMeters: number;
  source: "osm" | "time" | "fallback";
  urgency: string;
  contextDots: string[];
};

export type ContextInput = {
  weather: string;
  temp: number;
  feels: number;
  time: string;
  place: string;
  merchantName: string;
  distance: string;
  density: string;
  event: string;
  intent: string;
  rule: MerchantRule;
  userLat?: number;
  userLon?: number;
  locationLabel?: string;
  nearbyOffers?: NearbyOffer[];
  activeOffer?: NearbyOffer;
  localEvent?: LocalEventSignal | null;
  localEvents?: LocalEventSignal[];
};

export type MapLocation = {
  label: string;
  address: string;
  lat: number;
  lng: number;
  zoom: number;
  embedUrl: string;
  directionsUrl: string;
};

export type NearbyOffer = {
  id: string;
  name: string;
  category: string;
  address: string;
  imageUrl: string;
  lat: number;
  lng: number;
  distance: string;
  distanceMeters: number;
  source: "osm" | "fallback";
  rankScore: number;
  payoneDensity: string;
  headline: string;
  offerSeed: string;
  urgencyReason: string;
  visualTone: OfferAccent;
  contextDots: string[];
  rule: MerchantRule;
  map: MapLocation;
};

export type ContextSignal = {
  label: string;
  value: string;
  state: "good" | "watch" | "hot";
};

export type MerchantRule = {
  goal: string;
  maxDiscountPercent: number;
  inventory: string;
  trigger: string;
};

export type Scenario = {
  id: ScenarioId;
  name: string;
  time: string;
  place: string;
  weather: string;
  density: string;
  merchant: string;
  distance: string;
  headline: string;
  offer: string;
  price: string;
  original: string;
  saving: string;
  expires: string;
  variant: OfferVariant;
  accent: OfferAccent;
  map: MapLocation;
  rule: MerchantRule;
  signals: ContextSignal[];
  event: string;
  intent: string;
  discountPercent: number;
  signalHeadline: string;   // short label for the signal mini-card
  merchantAlert: string;    // contextual alert shown on merchant dashboard
};

export type Stamp = {
  name: string;
  progress: string;
  label: string;
  fill: number;
};

export type CityWalletSnapshot = {
  challenge: {
    title: string;
    promise: string;
    modules: string[];
  };
  activeScenario: Scenario;
  scenarios: Scenario[];
  nextOffer: Scenario;
  stamps: Stamp[];
  generatedAt: string;
};

export type RedemptionResult = {
  ok: boolean;
  token: string;
  message: string;
  cashback: string;
  stampEarned: boolean;
};

export type MerchantSummary = {
  merchant: string;
  revenue: string;
  transactions: number;
  redemptions: number;
  declines: number;
  acceptanceRate: string;
  rule: MerchantRule;
  merchantAlert: string;
};

export type AgentLogEntry = {
  id: string;
  phase: "ingest" | "compile" | "query" | "lint";
  agent: string;
  action: string;
  detail: string;
  timestamp: string;
  durationMs: number;
  status: "running" | "done" | "error";
  dots?: string[];
};

const scenarioIds = ["cold", "rain", "commute", "weekend"] as const;

export function buildMaps(location: Omit<MapLocation, "embedUrl" | "directionsUrl">): MapLocation {
  // OpenStreetMap embed – no API key required, always loads reliably
  const delta = 0.006; // ~600 m bounding box at z≈16
  const bbox = [
    location.lng - delta,
    location.lat - delta,
    location.lng + delta,
    location.lat + delta
  ].join(",");
  const embedUrl =
    `https://www.openstreetmap.org/export/embed.html` +
    `?bbox=${bbox}&layer=mapnik&marker=${location.lat},${location.lng}`;
  const directionsUrl =
    `https://www.google.com/maps/dir/?api=1&destination=${location.lat},${location.lng}`;
  return { ...location, embedUrl, directionsUrl };
}

export const scenarios: Scenario[] = [
  {
    id: "cold",
    name: "Cold Tuesday Lunch",
    time: "Tue 12:30",
    place: "Live downtown area",
    weather: "6°C, feels chilly",
    density: "Only 18 Payone tx this hour",
    merchant: "Corner Ritual Cafe",
    distance: "80 m",
    headline: "Warm up nearby",
    offer: "Cappuccino + sandwich combo",
    price: "€6.50",
    original: "€8.80",
    saving: "You save €2.30",
    expires: "12 min",
    variant: "hero",
    accent: "warm",
    event: "Lunch footfall near Schlossplatz",
    intent: "browsing-slow-walk",
    discountPercent: 26,
    signalHeadline: "Quiet hour.",
    merchantAlert: "Quiet lunch hour — push a warm-up offer",
    rule: {
      goal: "Fill quiet lunch seats",
      maxDiscountPercent: 30,
      inventory: "Fresh coffee batch and prepared sandwiches",
      trigger: "Cold weather + low Payone density + user dwell"
    },
    signals: [
      { label: "Weather", value: "6°C overcast", state: "hot" },
      { label: "Location", value: "80 m geofence", state: "hot" },
      { label: "Payone", value: "18 tx this hour", state: "watch" },
      { label: "Intent", value: "Browsing pace", state: "good" }
    ],
    map: buildMaps({
      label: "Corner Ritual Cafe",
      address: "Times Square, New York, NY",
      lat: 40.7580,
      lng: -73.9855,
      zoom: 16
    })
  },
  {
    id: "rain",
    name: "Rainy Afternoon Slump",
    time: "15:00",
    place: "Office quarter nearby",
    weather: "Rain in 12 min",
    density: "Cafe traffic down 42%",
    merchant: "Humanity Coffee Bar",
    distance: "120 m",
    headline: "Stay dry nearby",
    offer: "Covered café picks until rain passes",
    price: "from €4.20",
    original: "€5.40",
    saving: "Best nearby shelter",
    expires: "18 min",
    variant: "stack",
    accent: "rain",
    event: "Rain cell moving into Mitte",
    intent: "shelter-seeking",
    discountPercent: 22,
    signalHeadline: "Rain incoming.",
    merchantAlert: "Rain in 12 min — shelter offer will spike footfall",
    rule: {
      goal: "Pull office workers before rain starts",
      maxDiscountPercent: 25,
      inventory: "Covered seating and warm drinks",
      trigger: "Rain forecast + cafe traffic drop"
    },
    signals: [
      { label: "Weather", value: "Rain in 12 min", state: "hot" },
      { label: "Location", value: "Covered route", state: "good" },
      { label: "Payone", value: "42% below normal", state: "hot" },
      { label: "Time", value: "Afternoon slump", state: "watch" }
    ],
    map: buildMaps({
      label: "Humanity Coffee Bar",
      address: "W 44th St, New York, NY",
      lat: 40.7565,
      lng: -73.9842,
      zoom: 16
    })
  },
  {
    id: "commute",
    name: "Post-Work Commute",
    time: "18:30",
    place: "Walking home",
    weather: "Clear evening",
    density: "Bakery end-of-day quiet",
    merchant: "Dot & Grain Bakery",
    distance: "230 m",
    headline: "Dinner on the way",
    offer: "End-of-day pastry box",
    price: "€5.90",
    original: "€8.50",
    saving: "Route match",
    expires: "22 min",
    variant: "strip",
    accent: "commute",
    event: "Commuter route to S-Bahn",
    intent: "heading-home",
    discountPercent: 31,
    signalHeadline: "End of day.",
    merchantAlert: "Commuters passing now — clear stock with route offer",
    rule: {
      goal: "Clear fresh inventory before close",
      maxDiscountPercent: 35,
      inventory: "Pastry boxes and bread",
      trigger: "Route overlap + end-of-day stock"
    },
    signals: [
      { label: "Route", value: "On the way home", state: "hot" },
      { label: "Time", value: "Before closing", state: "watch" },
      { label: "Payone", value: "Quiet counter", state: "watch" },
      { label: "Weather", value: "Clear evening", state: "good" }
    ],
    map: buildMaps({
      label: "Dot & Grain Bakery",
      address: "8th Ave, New York, NY",
      lat: 40.7598,
      lng: -73.9894,
      zoom: 16
    })
  },
  {
    id: "weekend",
    name: "Weekend Morning",
    time: "Sat 10:00",
    place: "Market morning nearby",
    weather: "Sunny",
    density: "Market stalls opening strong",
    merchant: "Petal Market Espresso",
    distance: "150 m",
    headline: "Market morning",
    offer: "Fresh basket + coffee pairing",
    price: "€9.40",
    original: "€11.20",
    saving: "Local bundle",
    expires: "35 min",
    variant: "grid",
    accent: "market",
    event: "Weekend market opening",
    intent: "leisure-browsing",
    discountPercent: 16,
    signalHeadline: "Market hour.",
    merchantAlert: "High Saturday footfall — bundle offer drives basket size",
    rule: {
      goal: "Bundle high-margin morning items",
      maxDiscountPercent: 18,
      inventory: "Fruit baskets, flowers, coffee",
      trigger: "Sunny market morning + high browsing dwell"
    },
    signals: [
      { label: "Event", value: "Market opening", state: "hot" },
      { label: "Weather", value: "Sunny", state: "good" },
      { label: "Location", value: "150 m geofence", state: "hot" },
      { label: "Payone", value: "Stalls active", state: "good" }
    ],
    map: buildMaps({
      label: "Petal Market Espresso",
      address: "Bryant Park, New York, NY",
      lat: 40.7536,
      lng: -73.9832,
      zoom: 16
    })
  }
];

export const stamps: Stamp[] = [
  { name: "Corner Ritual Cafe", progress: "4/10", label: "Cappuccino", fill: 40 },
  { name: "Dot & Grain Bakery", progress: "7/10", label: "Pastry", fill: 70 },
  { name: "City Transit", progress: "8/12", label: "Ride pass", fill: 67 }
];

export function normalizeScenarioId(value: unknown): ScenarioId {
  return scenarioIds.includes(value as ScenarioId) ? (value as ScenarioId) : "cold";
}

export function getScenarioById(value: unknown): Scenario {
  const id = normalizeScenarioId(value);
  return scenarios.find((scenario) => scenario.id === id) ?? scenarios[0];
}

export function getNextScenario(value: unknown): Scenario {
  const id = normalizeScenarioId(value);
  const index = scenarios.findIndex((scenario) => scenario.id === id);
  return scenarios[(index + 1) % scenarios.length] ?? scenarios[0];
}

export function createCityWalletSnapshot(value: unknown = "cold"): CityWalletSnapshot {
  const activeScenario = getScenarioById(value);
  return {
    challenge: {
      title: "Generative City-Wallet",
      promise: "A real-time context layer that turns weather, location, events, and Payone density into one relevant offer.",
      modules: ["Context sensing", "Generative offer engine", "Seamless checkout and redemption"]
    },
    activeScenario,
    scenarios,
    nextOffer: getNextScenario(activeScenario.id),
    stamps,
    generatedAt: new Date().toISOString()
  };
}

export function createOfferToken(scenarioId: ScenarioId): string {
  // Format: cw_{scenarioId}_{base36 timestamp}
  return `cw_${scenarioId}_${Date.now().toString(36)}`;
}

export function redeemOffer(scenarioIdInput: unknown, tokenInput: unknown): RedemptionResult {
  const scenario = getScenarioById(scenarioIdInput);

  if (typeof tokenInput !== "string" || tokenInput.trim().length === 0) {
    return { ok: false, token: "", message: "No offer token provided.", cashback: "€0.00", stampEarned: false };
  }

  const token = tokenInput.trim();
  const expectedPrefix = `cw_${scenario.id}_`;

  if (!token.startsWith(expectedPrefix)) {
    return {
      ok: false,
      token,
      message: "Token does not match this offer. Please re-open the offer.",
      cashback: "€0.00",
      stampEarned: false
    };
  }

  // Validate expiry: token timestamp must be within 15 minutes
  const timestampPart = token.slice(expectedPrefix.length);
  const issuedAt = parseInt(timestampPart, 36);
  const FIFTEEN_MINUTES_MS = 15 * 60 * 1000;

  if (!Number.isFinite(issuedAt) || Date.now() - issuedAt > FIFTEEN_MINUTES_MS) {
    return {
      ok: false,
      token,
      message: "This offer has expired. Return to Today for a fresh one.",
      cashback: "€0.00",
      stampEarned: false
    };
  }

  return {
    ok: true,
    token,
    message: `${scenario.offer} redeemed at ${scenario.merchant}.`,
    cashback: scenario.saving.startsWith("You save")
      ? scenario.saving.replace("You save ", "")
      : scenario.saving,
    stampEarned: true
  };
}

export function getMerchantSummary(redemptions: number, declines = 0): MerchantSummary {
  const safeRedemptions = Number.isFinite(redemptions) && redemptions >= 0 ? Math.floor(redemptions) : 0;
  const safeDeclines = Number.isFinite(declines) && declines >= 0 ? Math.floor(declines) : 0;
  const decisions = safeRedemptions + safeDeclines;
  const acceptanceRate = decisions > 0
    ? Math.round((safeRedemptions / decisions) * 100)
    : Math.min(72, 28 + safeRedemptions * 4);
  const activeScenario = scenarios[0];
  return {
    merchant: "Nearby Merchant Network",
    revenue: `$${(214 + safeRedemptions * 6.5).toFixed(2)}`,
    transactions: 23 + safeRedemptions,
    redemptions: safeRedemptions,
    declines: safeDeclines,
    acceptanceRate: `${acceptanceRate}%`,
    rule: activeScenario.rule,
    merchantAlert: activeScenario.merchantAlert
  };
}
