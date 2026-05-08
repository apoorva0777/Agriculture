import { NextRequest, NextResponse } from "next/server";

const GEOCODE_URL = "https://geocoding-api.open-meteo.com/v1/search";
const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";

const WMO: Record<number, { text: string; iconCode: string }> = {
  0: { text: "Sunny", iconCode: "113" },
  1: { text: "Mainly clear", iconCode: "116" },
  2: { text: "Partly cloudy", iconCode: "116" },
  3: { text: "Overcast", iconCode: "122" },
  45: { text: "Fog", iconCode: "143" },
  48: { text: "Depositing rime fog", iconCode: "248" },
  51: { text: "Light drizzle", iconCode: "263" },
  53: { text: "Drizzle", iconCode: "266" },
  55: { text: "Heavy drizzle", iconCode: "281" },
  56: { text: "Freezing drizzle", iconCode: "284" },
  57: { text: "Heavy freezing drizzle", iconCode: "284" },
  61: { text: "Light rain", iconCode: "296" },
  63: { text: "Rain", iconCode: "302" },
  65: { text: "Heavy rain", iconCode: "308" },
  66: { text: "Freezing rain", iconCode: "311" },
  67: { text: "Heavy freezing rain", iconCode: "314" },
  71: { text: "Light snow", iconCode: "326" },
  73: { text: "Snow", iconCode: "332" },
  75: { text: "Heavy snow", iconCode: "338" },
  77: { text: "Snow grains", iconCode: "350" },
  80: { text: "Light rain showers", iconCode: "353" },
  81: { text: "Rain showers", iconCode: "356" },
  82: { text: "Violent rain showers", iconCode: "359" },
  85: { text: "Snow showers", iconCode: "368" },
  86: { text: "Heavy snow showers", iconCode: "371" },
  95: { text: "Thunderstorm", iconCode: "389" },
  96: { text: "Thunderstorm with hail", iconCode: "392" },
  99: { text: "Severe thunderstorm with hail", iconCode: "395" },
};

const iconUrl = (iconCode: string) => `//cdn.weatherapi.com/weather/64x64/day/${iconCode}.png`;

const moonPhase = (date: Date) => {
  const lp = 2551443;
  const ref = 592500;
  let p = (((date.getTime() / 1000 - ref) % lp) + lp) % lp;
  p = p / lp;
  if (p < 0.0625 || p >= 0.9375) return "New Moon";
  if (p < 0.1875) return "Waxing Crescent";
  if (p < 0.3125) return "First Quarter";
  if (p < 0.4375) return "Waxing Gibbous";
  if (p < 0.5625) return "Full Moon";
  if (p < 0.6875) return "Waning Gibbous";
  if (p < 0.8125) return "Last Quarter";
  return "Waning Crescent";
};

export async function GET(request: NextRequest) {
  return handleRequest(request);
}

export async function POST(request: NextRequest) {
  return handleRequest(request);
}

async function handleRequest(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const city = searchParams.get("city");
  const date = searchParams.get("date");

  if (!city || !date) {
    return NextResponse.json({ error: "Both city and date parameters are required" }, { status: 400 });
  }

  const target = new Date(`${date}T00:00:00Z`);
  if (Number.isNaN(target.getTime())) {
    return NextResponse.json({ error: "Invalid date format. Use YYYY-MM-DD." }, { status: 400 });
  }

  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const daysAhead = Math.round((target.getTime() - today.getTime()) / 86_400_000);
  if (daysAhead < 0 || daysAhead > 16) {
    return NextResponse.json(
      { error: "Date must be within the next 16 days." },
      { status: 400 }
    );
  }

  try {
    const geoUrl = `${GEOCODE_URL}?name=${encodeURIComponent(city)}&count=1&language=en&format=json`;
    const geoResp = await fetch(geoUrl);
    if (!geoResp.ok) {
      return NextResponse.json({ error: `Geocoding failed: ${geoResp.status}` }, { status: 502 });
    }
    const geo = await geoResp.json();
    const place = geo?.results?.[0];
    if (!place) {
      return NextResponse.json({ error: `No location found for "${city}"` }, { status: 404 });
    }

    const dailyFields = [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "apparent_temperature_max",
      "precipitation_sum",
      "wind_speed_10m_max",
      "uv_index_max",
      "sunrise",
      "sunset",
    ].join(",");

    const fcUrl =
      `${FORECAST_URL}?latitude=${place.latitude}&longitude=${place.longitude}` +
      `&daily=${dailyFields}` +
      `&hourly=relative_humidity_2m` +
      `&timezone=auto&forecast_days=16&wind_speed_unit=kmh`;

    const fcResp = await fetch(fcUrl);
    if (!fcResp.ok) {
      const text = await fcResp.text();
      return NextResponse.json(
        { error: `Failed to fetch weather data: ${fcResp.status}`, details: text },
        { status: fcResp.status }
      );
    }
    const fc = await fcResp.json();

    const dayIndex = (fc.daily?.time as string[] | undefined)?.indexOf(date);
    if (dayIndex === undefined || dayIndex < 0) {
      return NextResponse.json(
        { error: "Forecast did not contain the requested date" },
        { status: 502 }
      );
    }

    const hourlyTimes = (fc.hourly?.time as string[]) || [];
    const hourlyHumidity = (fc.hourly?.relative_humidity_2m as number[]) || [];
    const dayHumidity = hourlyTimes
      .map((t, i) => (t.startsWith(date) ? hourlyHumidity[i] : null))
      .filter((v): v is number => typeof v === "number");
    const avgHumidity = dayHumidity.length
      ? Math.round(dayHumidity.reduce((s, v) => s + v, 0) / dayHumidity.length)
      : 0;

    const code = fc.daily.weather_code[dayIndex] as number;
    const condition = WMO[code] ?? { text: "Unknown", iconCode: "116" };

    const sunriseRaw = (fc.daily.sunrise as string[])[dayIndex];
    const sunsetRaw = (fc.daily.sunset as string[])[dayIndex];
    const formatTime = (iso: string) => {
      const d = new Date(iso);
      return d.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: fc.timezone || "UTC",
      });
    };

    const maxT = fc.daily.temperature_2m_max[dayIndex];
    const minT = fc.daily.temperature_2m_min[dayIndex];

    return NextResponse.json({
      location: {
        name: place.name,
        country: place.country || "",
        localtime: new Date().toISOString(),
      },
      forecast: {
        forecastday: [
          {
            date,
            day: {
              maxtemp_c: maxT,
              mintemp_c: minT,
              avgtemp_c: Math.round(((maxT + minT) / 2) * 10) / 10,
              maxwind_kph: fc.daily.wind_speed_10m_max[dayIndex],
              totalprecip_mm: fc.daily.precipitation_sum[dayIndex],
              avghumidity: avgHumidity,
              condition: {
                text: condition.text,
                icon: iconUrl(condition.iconCode),
              },
              uv: fc.daily.uv_index_max[dayIndex] ?? 0,
            },
            astro: {
              sunrise: formatTime(sunriseRaw),
              sunset: formatTime(sunsetRaw),
              moon_phase: moonPhase(target),
            },
          },
        ],
      },
    });
  } catch (error) {
    console.error("Error in /api/future:", error);
    return NextResponse.json(
      {
        error: "Error fetching weather data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
