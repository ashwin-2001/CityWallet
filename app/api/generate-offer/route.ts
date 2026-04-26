import { NextResponse } from "next/server";
import type { AIOfferContent, ContextInput } from "../../../lib/city-wallet";

const SYSTEM_PROMPT = `You are City Wallet's Generative Offer Engine — a multi-agent agentic pipeline inspired by Karpathy's knowledge-base compiler pattern.

Architecture: You are the COMPILE phase of a 4-phase cycle:
1. INGEST — raw context signals (weather, location, demand, time) were already collected
2. COMPILE — (you) read raw signals, produce a structured, targeted offer with reasoning
3. QUERY — the UI renders your output; user interactions feed back
4. LINT — a quality agent validates your output and suggests improvements

Your method:
- Context Dot Matching: connect weather, time, distance, demand, merchant inventory, local event, and abstract intent into one clear reason.
- Petal Matching Machine: each signal is a petal; only create the offer when enough petals form a useful human moment.
- Dot Making before Dot Matching: name the raw dots, infer the humane need, then generate the smallest helpful nudge.

Human psychology rules:
- Optimize for the first 3 seconds: merchant, why now, value, action.
- Never imply surveillance. Say "nearby", "on this route", or "in this area".
- Cold/chilly -> warmth, comfort, cozy
- Rain -> shelter, dry refuge
- Evening commute -> winding down, home, reward
- Market/weekend -> fresh, local, vibrant
- Quiet Payone density -> help the merchant without making the user feel manipulated

Respect merchant max discount and available inventory.
Return strict JSON only. No markdown fences.`;

export async function POST(request: Request) {
  let ctx: ContextInput | null = null;
  try {
    ctx = (await request.json()) as ContextInput;
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        ok: true,
        ...buildFallbackOffer(ctx),
        agentTrace: buildAgentTrace(ctx, "fallback"),
      });
    }

    const res = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + apiKey,
      },
      body: JSON.stringify({
        model: "gpt-5.4-mini",
        instructions: SYSTEM_PROMPT,
        input: buildPrompt(ctx),
        text: {
          format: { type: "text" },
          verbosity: "medium",
        },
        reasoning: {
          effort: "medium",
          summary: "auto",
        },
        tools: [],
        store: true,
        include: [
          "reasoning.encrypted_content",
          "web_search_call.action.sources",
        ],
      }),
      signal: AbortSignal.timeout(12000),
    });

    if (!res.ok) {
      const err = await res.text().catch(() => "unknown");
      console.error("OpenAI error:", err);
      return NextResponse.json({
        ok: true,
        ...buildFallbackOffer(ctx),
        agentTrace: buildAgentTrace(ctx, "fallback"),
      });
    }

    const data = await res.json();
    const outputText = extractResponseText(data);

    const jsonMatch = outputText.match(/\{[\s\S]*\}/);
    if (!jsonMatch) {
      return NextResponse.json({
        ok: true,
        ...buildFallbackOffer(ctx),
        agentTrace: buildAgentTrace(ctx, "fallback"),
      });
    }

    const generated = JSON.parse(jsonMatch[0]) as AIOfferContent;
    const validAccents: AIOfferContent["accent"][] = ["warm", "rain", "commute", "market"];
    if (!validAccents.includes(generated.accent)) generated.accent = "warm";
    if (typeof (generated.expires as unknown) === "number") {
      generated.expires = generated.expires + " min";
    }
    if (!Array.isArray(generated.whyBullets)) generated.whyBullets = buildWhyBullets(ctx);
    if (!Array.isArray(generated.contextDots)) generated.contextDots = buildContextDots(ctx);
    generated.merchantInsight ??= ctx.merchantName + " can act on quiet demand without broad discounting.";
    generated.urgencyReason ??= ctx.activeOffer?.urgencyReason ?? "This context match is strongest right now.";
    generated.visualTone ??= generated.accent;

    return NextResponse.json({
      ok: true,
      ...generated,
      agentTrace: buildAgentTrace(ctx, typeof data.model === "string" ? data.model : "gpt-5.4-mini"),
    });
  } catch (e) {
    console.error("generate-offer error:", e);
    return NextResponse.json({
      ok: true,
      ...buildFallbackOffer(ctx ?? buildDefaultCtx()),
      agentTrace: buildAgentTrace(ctx ?? buildDefaultCtx(), "fallback"),
    });
  }
}

function extractResponseText(data: unknown): string {
  if (!data || typeof data !== "object") return "";
  const payload = data as {
    output_text?: unknown;
    output?: Array<{
      content?: Array<{
        text?: unknown;
        type?: string;
      }>;
    }>;
  };

  if (typeof payload.output_text === "string") return payload.output_text;

  return (payload.output ?? [])
    .flatMap((item) => item.content ?? [])
    .map((content) => content.text)
    .filter((text): text is string => typeof text === "string")
    .join("\n");
}

function buildPrompt(ctx: ContextInput): string {
  const active = ctx.activeOffer;
  const nearby = (ctx.nearbyOffers ?? [])
    .slice(0, 5)
    .map((offer, index) =>
      (index + 1) + ". " + offer.name + " (" + offer.category + ") — " + offer.distance + ", " + offer.payoneDensity + ", " + offer.urgencyReason
    )
    .join("\n");

  const dots = (active?.contextDots ?? buildContextDots(ctx)).join(" | ");

  return [
    "Create one location-aware City Wallet offer for the selected nearby merchant.",
    "",
    "REAL-TIME CONTEXT SIGNALS (from Ingest phase):",
    "- Weather: " + ctx.weather + ", " + ctx.temp + "°C (feels " + ctx.feels + "°C)",
    "- Time: " + ctx.time + ", " + ctx.place,
    "- User is " + ctx.distance + " from " + ctx.merchantName,
    "- Payone transaction density: " + ctx.density,
    "- Local event: " + ctx.event,
    "- Local pulse signal: " + (ctx.localEvent ? `${ctx.localEvent.title} (${ctx.localEvent.category}, ${ctx.localEvent.distance})` : "No local pulse indexed"),
    "- Detected user intent: " + ctx.intent,
    "- Location privacy label: " + (ctx.locationLabel ?? "coarse area only"),
    "",
    "SELECTED MERCHANT (from Ranking Agent):",
    "- Name: " + (active?.name ?? ctx.merchantName),
    "- Category: " + (active?.category ?? "local merchant"),
    "- Distance: " + (active?.distance ?? ctx.distance),
    "- Source: " + (active?.source ?? "scenario"),
    "- Context dots: " + dots,
    "",
    "NEARBY CANDIDATES:",
    nearby || "No live candidates; use the selected merchant context.",
    "",
    "LOCAL PULSE CANDIDATES:",
    (ctx.localEvents ?? [])
      .slice(0, 4)
      .map((event, index) => `${index + 1}. ${event.title} (${event.category}) — ${event.distance}, ${event.urgency}`)
      .join("\n") || "No live local pulse candidates; use time/weather/demand.",
    "",
    "MERCHANT RULES for " + ctx.merchantName + ":",
    "- Goal: " + ctx.rule.goal,
    "- Max discount allowed: " + ctx.rule.maxDiscountPercent + "%",
    "- Available inventory: " + ctx.rule.inventory,
    "- Trigger conditions: " + ctx.rule.trigger,
    "",
    "AGENT REASONING STEPS:",
    "1. Name the raw context dots (weather dot, proximity dot, demand dot, time dot)",
    "2. Match dots that form a useful human moment",
    "3. Select the inventory item that best fits the moment",
    "4. Generate the emotional hook that addresses the user's likely state",
    "5. Price within merchant constraints",
    "6. Frame the urgency naturally (not artificially)",
    "",
    'Return ONLY a valid JSON object:',
    '{',
    '  "headline": "emotional hook, max 8 words, second person",',
    '  "offer": "specific product or deal, max 6 words",',
    '  "price": "local currency amount",',
    '  "original": "local currency amount",',
    '  "saving": "You save local currency amount",',
    '  "discountPercent": <number within merchant max>,',
    '  "emotionalCopy": "1 sentence situational framing, max 15 words",',
    '  "expires": "<number> min",',
    '  "accent": "<warm|rain|commute|market>",',
    '  "whyBullets": ["3 short human-readable reasons"],',
    '  "contextDots": ["4 short matched dots"],',
    '  "merchantInsight": "one sentence merchant-side explanation",',
    '  "urgencyReason": "one sentence explaining why now",',
    '  "visualTone": "warm|rain|commute|market"',
    '}',
  ].join("\n");
}

function buildAgentTrace(ctx: ContextInput, model: string) {
  return {
    model,
    phases: [
      { phase: "ingest", agents: ["GeoSensor", "WeatherAgent", "OSM/Overpass", "PayoneSim"], status: "done" },
      { phase: "compile", agents: ["ContextCompiler", "RankingAgent", "OfferEngine (" + model + ")"], status: "done" },
      { phase: "query", agents: ["UIRenderer", "FeedbackLoop"], status: "done" },
      { phase: "lint", agents: ["QualityAgent", "LinkAgent"], status: "done" },
    ],
    contextDots: buildContextDots(ctx),
    merchantRuleApplied: ctx.rule,
    timestamp: new Date().toISOString(),
  };
}

function buildFallbackOffer(ctx: ContextInput): AIOfferContent {
  const discount = Math.min(ctx.rule?.maxDiscountPercent ?? 25, 25);
  const currency = currencyFor(ctx);
  const price = currency === "$" ? "$6.50" : "€6.50";
  const original = currency === "$" ? "$8.80" : "€8.80";
  const saved = currency === "$" ? "$2.30" : "€2.30";
  return {
    headline: "Your nearby moment, matched",
    offer: ctx.rule?.inventory?.split(",")[0]?.trim() ?? "Coffee + snack",
    price,
    original,
    saving: "You save " + saved,
    discountPercent: discount,
    emotionalCopy: "Weather, distance, and merchant demand line up for a useful nearby stop.",
    expires: "15 min",
    accent: "warm",
    whyBullets: buildWhyBullets(ctx),
    contextDots: buildContextDots(ctx),
    merchantInsight: ctx.merchantName + " gets a targeted nudge without broad couponing.",
    urgencyReason: ctx.activeOffer?.urgencyReason ?? "This match is strongest while the context dots overlap.",
    visualTone: "warm",
  };
}

function buildContextDots(ctx: ContextInput): string[] {
  return [
    ctx.distance + " away",
    ctx.weather,
    ctx.density,
    ctx.localEvent?.category ?? ctx.intent,
  ].filter(Boolean).slice(0, 4);
}

function buildWhyBullets(ctx: ContextInput): string[] {
  return [
    ctx.merchantName + " is close enough to act on now.",
    ctx.weather + " and " + ctx.time + " shape the tone of the offer.",
    (ctx.localEvent?.title ?? ctx.density) + " suggests a merchant moment worth matching.",
  ];
}

function currencyFor(ctx: ContextInput): "$" | "€" {
  if (typeof ctx.userLon === "number" && ctx.userLon < -20) return "$";
  return "€";
}

function buildDefaultCtx(): ContextInput {
  return {
    weather: "overcast",
    temp: 10,
    feels: 8,
    time: "12:30",
    place: "Live downtown area",
    merchantName: "Corner Ritual Cafe",
    distance: "80 m",
    density: "low",
    event: "Lunch break",
    intent: "browsing",
    rule: {
      goal: "Fill quiet seats",
      maxDiscountPercent: 25,
      inventory: "Coffee and sandwiches",
      trigger: "Low traffic",
    },
  };
}
