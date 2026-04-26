# City Wallet

AI-powered city wallet that detects the most relevant local offer for a user in real time, generates it dynamically, and makes it redeemable through a simulated checkout.

Built for the DSV Gruppe Generative City-Wallet challenge at Hack Broadway.
<img width="1536" height="1024" alt="image" src="https://github.com/user-attachments/assets/0aa35729-8746-442e-885f-dc85655dae77" />

## What It Does

City Wallet turns live local context into personalized merchant offers. It combines location, weather, nearby places, local demand signals, merchant rules, and simulated payment behavior to generate an offer that feels timely instead of generic.

Example: if the user is near a cafe on a cold afternoon and local demand is low, the app can generate a warm, time-limited cappuccino offer with a QR checkout flow, cashback, and loyalty stamps.

## Core Features

- Real-time contextual offer generation
- Browser geolocation with fallback location
- Live weather from Open-Meteo
- Nearby merchant discovery from OpenStreetMap Overpass
- AI-generated or rule-based fallback offer copy
- QR-code redemption simulation
- Simulated payment, cashback, and loyalty stamps
- Merchant dashboard with demand and revenue signals
- Transparency screen explaining why each offer was shown
- GDPR-oriented privacy view with consent controls

## Architecture

The app uses a 4-phase agentic pipeline:

```text
INGEST -> COMPILE -> QUERY -> LINT
```

- **Ingest** collects signals from geolocation, weather, OpenStreetMap, local context, and simulated Payone transaction density.
- **Compile** fuses those signals into a context state, ranks merchants, and generates the offer.
- **Query** renders the user-facing wallet experience and records interactions.
- **Lint** validates offer quality, merchant constraints, expiry, and privacy-safe language.

## Real vs Simulated

### Live / Real

- Weather data from Open-Meteo
- Nearby merchants from OpenStreetMap Overpass
- User location from the browser Geolocation API
- Merchant images from Unsplash source URLs
- QR code generation with the `qrcode` npm package
- Distance calculation with the Haversine formula
- Live countdown timers and in-app state transitions

### Simulated

- Payone transaction density
- Real payment processing
- Merchant backend rules
- Persistent user accounts
- Stamp and loyalty storage across sessions
- Native on-device SLM behavior

The app works without API keys. If no OpenAI key is configured, offer generation falls back to context-aware local rules.

## Screens

- **Today**: main consumer view with live offer, context pills, merchant image, nearby offers, and map
- **Offer**: detailed offer page with countdown and generated emotional copy
- **Why This?**: transparency view showing context signals and reasoning
- **Pay**: QR checkout and simulated payment flow
- **Agent Pipeline**: visual breakdown of the ingest, compile, query, and lint process
- **Merchant**: merchant dashboard with metrics and rule controls
- **Privacy**: consent and GDPR-oriented data controls
- **Stamps**: loyalty progress tracking
- **Me**: demo user profile and preferences

## Tech Stack

- Next.js 16 App Router
- TypeScript
- React
- Framer Motion
- OpenStreetMap Overpass API
- Open-Meteo API
- QRCode npm package

## Getting Started

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open:

```text
http://localhost:3000
```

## Environment Variables

Create `.env.local` if you want AI-generated offer content:

```env
OPENAI_API_KEY=sk-...
```

Optional weather backup:

```env
OPENWEATHER_API_KEY=...
```

Without these keys, the app still runs with live weather, live nearby merchant data, and rule-based offer generation.

## Project Structure

```text
app/
  page.tsx
  layout.tsx
  globals.css
  api/
    weather/
    nearby-offers/
    local-events/
    generate-offer/
    context/
    offers/
    redeem/
    merchant/
components/
  screens/
  BottomNav.tsx
  ContextStrip.tsx
  CountdownRing.tsx
  ProductVisual.tsx
  QRCode.tsx
lib/
  city-wallet.ts
  nearby-offers.ts
  local-events.ts
  context-config.ts
  geo.ts
```

## Challenge Response

City Wallet focuses on the first few seconds of offer discovery. The offer card immediately communicates who the merchant is, why the offer matters now, what the user saves, and how long they have to redeem it.

The UX is designed around ambient, contextual commerce: the offer does not feel like a coupon feed. It appears because weather, location, time, and merchant demand align.

## License

Hackathon prototype built for demonstration and evaluation.
