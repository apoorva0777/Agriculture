import { NextRequest, NextResponse } from "next/server";
import { generateTextWithGemini, isGeminiConfigured } from "@/lib/gemini";

type RecommendPayload = {
  humidity?: number | string;
  location?: string;
  rainfall?: number | string;
  soilType?: string;
  temperature?: number | string;
  timeInHand?: number | string;
};

export async function POST(request: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        { error: "Gemini API key is not configured" },
        { status: 500 }
      );
    }

    const body = (await request.json()) as RecommendPayload;

    const humidity = Number(body?.humidity);
    const rainfall = Number(body?.rainfall);
    const temperature = Number(body?.temperature);
    const timeInHand = Number(body?.timeInHand);
    const location = (body?.location || "").trim();
    const soilType = (body?.soilType || "").trim();

    if (!location || !soilType || Number.isNaN(humidity) || Number.isNaN(rainfall) || Number.isNaN(temperature) || Number.isNaN(timeInHand)) {
      return NextResponse.json(
        { error: "Invalid input. Please provide complete crop details." },
        { status: 400 }
      );
    }

    const prompt = `You are an agronomy advisor. Recommend the most suitable crops.

Input:
- Location: ${location}
- Soil type: ${soilType}
- Rainfall: ${rainfall} mm
- Temperature: ${temperature} C
- Humidity: ${humidity}%
- Time available: ${timeInHand} months

Return:
1) Top 5 recommended crops (ranked)
2) Why each crop is suitable (one line each)
3) Quick sowing tips for this context
4) Avoid crops that are clearly unsuitable for this climate/soil.

Keep the response practical and easy to read.`;

    const text = await generateTextWithGemini(prompt);

    return NextResponse.json({ recommendation: text });
  } catch (error) {
    console.error("Error generating crop recommendation:", error);
    return NextResponse.json(
      { error: "Failed to generate crop recommendation" },
      { status: 500 }
    );
  }
}