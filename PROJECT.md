# City Wallet — Generative City-Wallet MVP

> AI-powered city wallet that detects the most relevant local offer for a user in real time, generates it dynamically, and makes it redeemable through a simulated checkout.

**Challenge**: DSV Gruppe / Hack Broadway — MIT Club of Northern California & Germany  
**Stack**: Next.js 16 (App Router, Turbopack), TypeScript, Framer Motion  
**No backend database** — fully serverless, API-driven, real-time context layer

---

## Architecture Overview

The system implements a **4-phase agentic pipeline** inspired by Andrej Karpathy's LLM Knowledge Base compiler pattern:

```
┌─────────┐    ┌──────────┐    ┌─────────┐    ┌────────┐
│  INGEST  │───▶│  COMPILE  │───▶│  QUERY  │───▶│  LINT  │
│          │    │           │    │         │    │        │
│ GeoSensor│    │ Context   │    │ UI      │    │Quality │
│ Weather  │    │ Compiler  │    │ Renderer│    │Agent   │
│ OSM/Over │    │ Ranking   │    │ Feedback│    │Link    │
│ PayoneSim│    │ OfferEng  │    │ Loop    │    │Agent   │
└─────────┘    └──────────┘    └─────────┘    └────────┘
      ▲                                            │
      └────────────────────────────────────────────┘
                    (continuous cycle)
```

### Phase 1: Ingest (Context Sensing Layer)
Real-time signals flow in from multiple sources:
- **GeoSensor**: Device GPS via `navigator.geolocation` API (falls back to NYC coordinates)
- **WeatherAgent**: Open-Meteo free API → live temperature, condition, humidity, wind
- **OSM/Overpass**: OpenStreetMap Overpass API → real nearby cafes/restaurants/bakeries/markets within a configurable 1.8km radius
- **LocalPulseAgent**: OpenStreetMap Overpass API → nearby culture, markets, parks, libraries, nightlife, and civic places as local demand/context signals
- **PayoneSim**: Simulated Payone transaction density per merchant (DSV asset proxy)

### Phase 2: Compile (Generative Offer Engine)
The LLM incrementally reads raw signals and produces structured offers:
- **ContextCompiler**: Fuses 4+ signal categories into a composite context state using "Context Dot Matching"
- **RankingAgent**: Scores nearby merchants on proximity (40%), demand gap (30%), context fit (20%), merchant rules (10%)
- **OfferEngine**: GPT-5.4 mini generates dynamic offers with emotional framing, respecting merchant constraints

### Phase 3: Query & Enhance
The knowledge base becomes interactive:
- **UIRenderer**: Generates ambient offer cards, countdown rings, context pills, merchant hero images
- **FeedbackLoop**: Every interaction (view, accept, decline, pay) feeds back into the next compile cycle
- Outputs (stamps, cashback, merchant metrics) are filed back into the system state

### Phase 4: Lint & Maintain
Quality agents validate the output:
- **QualityAgent**: Checks discount within merchant max, expiry reasonable, no surveillance language, GDPR compliance
- **LinkAgent**: Finds cross-references between weather patterns and merchant opportunities, suggests new offer types

---

## What Is REAL (Live External APIs)

| Component | Source | Status |
|-----------|--------|--------|
| **Weather data** | [Open-Meteo API](https://open-meteo.com/) — free, no key needed | **REAL** — live temperature, humidity, wind, condition |
| **Nearby merchants** | [Overpass/OpenStreetMap API](https://overpass-api.de/) — free, no key | **REAL** — actual cafes/restaurants/bakeries near user |
| **User location** | Browser Geolocation API (`navigator.geolocation`) | **REAL** — actual device GPS coordinates |
| **Merchant images** | [Unsplash](https://unsplash.com/) direct image URLs | **REAL** — high-quality photos, category-matched |
| **Map tiles** | [OpenStreetMap](https://www.openstreetmap.org/) embed | **REAL** — interactive maps with merchant markers |
| **Local pulse/event signals** | OpenStreetMap Overpass amenities/tourism/leisure scan | **REAL** — no-key nearby local context used as event/demand proxy |
| **AI offer generation** | OpenAI Responses API with `gpt-5.4-mini` (if `OPENAI_API_KEY` set) | **REAL** — dynamic offer content, emotional copy, pricing |
| **QR code generation** | `qrcode` npm library (client-side) | **REAL** — valid scannable QR codes for redemption tokens |
| **Distance calculation** | Haversine formula | **REAL** — accurate meter-level distance computation |
| **Time & countdown** | Browser `Date` API + interval timers | **REAL** — live clock, real countdown timers |

## What Is SIMULATED / MOCK

| Component | Why | Notes |
|-----------|-----|-------|
| **Payone transaction density** | No access to real Payone API | Simulated with contextual labels ("Only 14 tx this hour", "Demand 31% below normal"). In production, this would connect to the real Payone feed — a core DSV asset. |
| **Merchant rules** | No real merchant backend | Pre-configured rules per scenario (goal, max discount, inventory, trigger). The UI allows editing these in the Merchant View. |
| **Payment processing** | No real payment gateway | Simulated checkout: token validation, cashback credit, stamp earning. The QR code contains a real token. |
| **Stamp/loyalty tracking** | In-memory state only | Resets on page reload. Would persist to a user account database. |
| **User profile (Mia)** | Demo persona | Static demo profile. In production, built from on-device behavioral analysis. |
| **On-device SLM** | Requires native app (not web) | Referenced in Privacy screen. In production, a Small Language Model (Phi-3, Gemma) would run on-device for GDPR-compliant local preference analysis. |
| **Local events** | No real event API connected | Scenario-based event labels. Could connect to Eventbrite or local city APIs. |
| **Fallback offer generation** | When no OpenAI key is set | Rule-based fallback that mimics AI output using context signals. Still context-aware, just not LLM-generated. |

## What Is PARTIALLY REAL

| Component | Real Part | Simulated Part |
|-----------|-----------|----------------|
| **Nearby offers** | Merchant names, locations, categories from OSM | Offer details (pricing, headlines, context dots) are generated |
| **Agent pipeline** | The actual data flow is real (APIs called, context fused, offer generated) | The timing/duration labels in the Agent Pipeline screen are approximated |
| **Merchant dashboard** | Revenue calculations based on actual redemptions in session | Baseline numbers are seeded |

---

## Screens

| Screen | Purpose | Key Features |
|--------|---------|--------------|
| **Today** | Main consumer view | Ambient hero, live weather/distance/Payone pills, context-matched offer card with merchant image, nearby offers stack, interactive map |
| **Offer** | Detailed offer view | Full merchant hero image, context row (temp/time/Payone), emotional copy, countdown timer, "Pay Now" CTA |
| **Why This?** | Transparency view | Shows matched context dots, human psychology reasoning, merchant rules, GDPR privacy assurance |
| **Pay** | Checkout simulation | QR code with token, countdown, payment method, stepper, "Hold to Pay" button, success animation + cashback |
| **Agent Pipeline** | Agentic system view | 4-phase visualization (Ingest/Compile/Query/Lint), real-time agent log with expandable entries, timing data, context dots |
| **Merchant** | Merchant dashboard | Revenue/transaction metrics, AI agent insights grid, rule editor (goal selector + discount slider), pipeline status, redemption counter |
| **Privacy** | GDPR & consent | On-device vs cloud data split, consent toggles for location/behavior/analytics |
| **Stamps** | Loyalty tracking | Progress bars per merchant, stamp counts |
| **Me** | User profile | Demo persona (Mia), preference tags, SLM status, GDPR controls |

---

## How to Run

```bash
# Install dependencies
npm install

# Run development server
npm run dev

# Open in browser
# http://localhost:3000
```

### Environment Variables (optional)

Create a `.env.local` file:

```env
# OpenAI API key for live AI offer generation (optional — fallback works without it)
OPENAI_API_KEY=sk-...

# OpenWeatherMap key as backup weather source (optional — Open-Meteo is primary)
OPENWEATHER_API_KEY=...
```

Without any API keys, the app still works fully:
- Weather comes from Open-Meteo (free, no key)
- Nearby merchants come from OpenStreetMap Overpass (free, no key)
- Offer generation uses intelligent rule-based fallback
- All UI, navigation, checkout, stamps, merchant view work completely

---

## The UX Requirement (Challenge Response)

### Where does the interaction happen?
In-app ambient card on the Today screen. The offer surfaces contextually — it doesn't exist until the moment weather, location, demand, and time align. No push notifications in this MVP, but the architecture supports lock-screen widgets and notifications.

### How does the offer address the user?
Emotional-situational framing generated by the AI: "Cold outside? Your cappuccino is waiting." Not factual-informative. The emotional copy adapts to weather (warmth/comfort for cold), time (winding down for commute), and events (fresh/vibrant for markets).

### What happens in the first 3 seconds?
The offer card shows: **merchant name** (who), **emotional headline** (why now), **price with savings** (value), and a **countdown ring** (urgency). Three context dot pills below provide evidence. Tap opens the detail view.

### How does the offer end?
- **Acceptance**: Tap → Offer detail → Pay Now → QR → Hold to Pay → Success animation + cashback + stamp
- **Expiry**: Countdown reaches zero → ring turns red → "Expired" label
- **Dismissal**: Navigate away → offer still available via Today screen until expiry

---

## Technical Decisions

- **No vector database**: At the scale of a personal/local context system, the context window + structured signals are sufficient. Inspired by Karpathy's insight that ~100 articles don't need embeddings.
- **No RAG pipeline**: The agentic pipeline compiles context directly into offers, similar to Karpathy's "LLM as compiler" pattern.
- **Fallback-first design**: Every external API has a fallback. Open-Meteo fails → time-based weather stub. Overpass fails → seed merchants. OpenAI fails → rule-based offer generation.
- **GDPR by architecture**: GPS and behavioral data stay on-device. Only an abstract "intent signal" (e.g., `browsing-slow-walk`) reaches the server. The Privacy screen makes this explicit.
- **Generative UI**: The offer card is composed at runtime from live signals — merchant image, context pills, countdown, emotional copy are all dynamic. Not template-filling.

---

## File Structure

```
app/
├── page.tsx                    # Main app shell with all state management
├── layout.tsx                  # Root layout with metadata
├── globals.css                 # Complete design system (2100+ lines)
├── api/
│   ├── weather/route.ts        # Open-Meteo + OpenWeatherMap + stub fallback
│   ├── nearby-offers/route.ts  # Overpass OSM query → nearby merchant discovery
│   ├── local-events/route.ts   # Overpass OSM query → local pulse/event proxy signals
│   ├── generate-offer/route.ts # GPT-5.4 mini Responses API offer engine + fallback
│   ├── context/route.ts        # Scenario snapshot builder
│   ├── offers/[scenarioId]/    # Per-scenario offer token generator
│   ├── redeem/route.ts         # Token validation + redemption simulation
│   └── merchant/route.ts       # Merchant summary aggregation
components/
├── screens/
│   ├── TodayScreen.tsx         # Main consumer experience
│   ├── OfferScreen.tsx         # Detailed offer with merchant hero
│   ├── PayScreen.tsx           # QR checkout + payment simulation
│   ├── WhyScreen.tsx           # Transparency & context dots
│   ├── AgentScreen.tsx         # 4-phase agentic pipeline visualization
│   ├── MerchantScreen.tsx      # Merchant dashboard + rule editor
│   ├── PrivacyScreen.tsx       # GDPR consent management
│   ├── StampsScreen.tsx        # Loyalty stamp tracking
│   └── MeScreen.tsx            # User profile
├── BottomNav.tsx               # Tab navigation (Today/Pay/Agent/Stamps/Me)
├── ContextStrip.tsx            # Live context signal pills
├── CountdownRing.tsx           # SVG countdown timer
├── ProductVisual.tsx           # CSS-only product illustration
└── QRCode.tsx                  # QR code generator
lib/
├── city-wallet.ts              # Core types, scenarios, business logic
├── nearby-offers.ts            # OSM/Overpass integration + ranking
├── local-events.ts             # OSM local pulse scanner + time fallback
├── context-config.ts           # Configurable radii, limits, categories, refresh cadence
└── geo.ts                      # Haversine distance + geolocation
```

---

*Built for the DSV Gruppe "Generative City-Wallet" challenge at Hack Broadway, in collaboration with MIT Club of Northern California and MIT Club of Germany.*
