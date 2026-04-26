import { NextResponse } from "next/server";

// WMO weather interpretation codes → readable label + icon bucket
function wmoToCondition(code: number): { condition: string; icon: string } {
  if (code === 0) return { condition: "clear sky", icon: "Clear" };
  if (code <= 2) return { condition: "partly cloudy", icon: "Clouds" };
  if (code === 3) return { condition: "overcast clouds", icon: "Clouds" };
  if (code <= 49) return { condition: "foggy", icon: "Clouds" };
  if (code <= 55) return { condition: "light drizzle", icon: "Drizzle" };
  if (code <= 65) return { condition: "rain", icon: "Rain" };
  if (code <= 77) return { condition: "snow", icon: "Snow" };
  if (code <= 82) return { condition: "rain showers", icon: "Rain" };
  if (code <= 99) return { condition: "thunderstorm", icon: "Thunderstorm" };
  return { condition: "overcast", icon: "Clouds" };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const lat = searchParams.get("lat") ?? process.env.NEXT_PUBLIC_DEFAULT_LAT ?? "40.7580";
  const lon = searchParams.get("lon") ?? process.env.NEXT_PUBLIC_DEFAULT_LNG ?? "-73.9855";

  // 1 — Try Open-Meteo first (always free, no key needed)
  try {
    const res = await fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}` +
        `&current=temperature_2m,apparent_temperature,weather_code,relative_humidity_2m,wind_speed_10m` +
        `&timezone=auto`,
      { next: { revalidate: 300 } }
    );
    if (res.ok) {
      const data = await res.json();
      const cur = data.current ?? {};
      const { condition, icon } = wmoToCondition(cur.weather_code ?? 0);
      return NextResponse.json({
        temp: Math.round(cur.temperature_2m ?? 10),
        feels: Math.round(cur.apparent_temperature ?? 8),
        condition,
        icon,
        humidity: Math.round(cur.relative_humidity_2m ?? 68),
        wind: Math.round(cur.wind_speed_10m ?? 8),
        city: `${lat},${lon}`,
        live: true,
        source: "open-meteo",
      });
    }
  } catch {
    // fall through
  }

  // 2 — Try OpenWeatherMap if key is configured
  const owmKey = process.env.OPENWEATHER_API_KEY;
  if (owmKey) {
    try {
      const res = await fetch(
        `https://api.openweathermap.org/data/2.5/weather?lat=${lat}&lon=${lon}&appid=${owmKey}&units=metric`,
        { next: { revalidate: 300 } }
      );
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json({
          temp: Math.round(data.main.temp),
          feels: Math.round(data.main.feels_like),
          condition: data.weather[0].description,
          icon: data.weather[0].main,
          humidity: data.main.humidity,
          wind: Math.round(data.wind.speed),
          city: data.name,
          live: true,
          source: "openweathermap",
        });
      }
    } catch {
      // fall through to stub
    }
  }

  // 3 — Time-based stub (last resort)
  return NextResponse.json(buildStub(lat, lon));
}

function buildStub(lat: string, lon: string) {
  const h = new Date().getHours();
  const temp = h < 6 ? 4 : h < 10 ? 7 : h < 15 ? 12 : h < 20 ? 9 : 6;
  const feels = temp - 2;
  const conditions = ["overcast clouds", "light drizzle", "partly cloudy", "clear sky", "light rain"];
  const condition = conditions[Math.floor(Date.now() / 3600000) % conditions.length];
  return {
    temp,
    feels,
    condition,
    icon: condition.includes("rain") ? "Rain" : condition.includes("clear") ? "Clear" : "Clouds",
    humidity: 68 + (h % 10),
    wind: 8 + (h % 7),
    city: `${lat},${lon}`,
    live: false,
    source: "stub",
  };
}
