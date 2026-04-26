# Backend Readiness Notes

The UI is being built so backend can drop in behind these contracts later:

- `/api/offer`: accepts scenario or live context, returns structured offer including `layoutVariant`, price, reason signals, expiry, and merchant.
- `/api/weather`: proxies OpenWeatherMap and falls back to Stuttgart scripted weather.
- `/api/pay`: returns a simulated payment success and loyalty stamp update.
- `/api/merchant-stats`: returns synthetic Payone density, transaction count, and redemption lift.

Use seeded data first:
- `merchants`
- `densityFeed`
- `miaProfile`
- `stamps`

No real database is needed for the hackathon MVP. If persistence becomes necessary, add SQLite or Vercel KV only after the frontend demo is stable.
