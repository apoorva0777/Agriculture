import { NextRequest, NextResponse } from "next/server";
import { generateTextWithGemini, isGeminiConfigured } from "@/lib/gemini";

type FertilizerPayload = {
  temperature?: number | string;
  humidity?: number | string;
  moisture?: number | string;
  soilType?: string;
  cropType?: string;
  nitrogen?: number | string;
  phosphorous?: number | string;
};

export async function POST(request: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        { error: "Gemini API key is not configured" },
        { status: 500 }
      );
    }

    const body = (await request.json()) as FertilizerPayload;

    const temperature = Number(body?.temperature);
    const humidity = Number(body?.humidity);
    const moisture = Number(body?.moisture);
    const nitrogen = Number(body?.nitrogen);
    const phosphorous = Number(body?.phosphorous);
    const soilType = (body?.soilType || "").trim();
    const cropType = (body?.cropType || "").trim();

    if (
      !soilType ||
      !cropType ||
      Number.isNaN(temperature) ||
      Number.isNaN(humidity) ||
      Number.isNaN(moisture) ||
      Number.isNaN(nitrogen) ||
      Number.isNaN(phosphorous)
    ) {
      return NextResponse.json(
        { error: "Invalid input. Please provide complete fertilizer parameters." },
        { status: 400 }
      );
    }

    const prompt = `You are an expert agronomist specialized in soil fertility and fertilizer recommendations. Based on the following soil and crop parameters, provide specific fertilizer recommendations.

Input Parameters:
- Temperature: ${temperature}°C
- Humidity: ${humidity}%
- Soil Moisture: ${moisture}%
- Soil Type: ${soilType}
- Crop Type: ${cropType}
- Current Nitrogen Level: ${nitrogen} kg/ha
- Current Phosphorous Level: ${phosphorous} kg/ha

Please provide:
1. A comprehensive fertilizer recommendation
2. Specific fertilizer names/types suitable for these conditions
3. Application rates (kg/ha or liters/ha)
4. Application timing and methods
5. Any special considerations based on the crop and soil type
6. Expected yield impact`;

    const text = await generateTextWithGemini(prompt);

    return NextResponse.json({ recommendation: text });
  } catch (error) {
    console.error("Error generating fertilizer recommendation:", error);
    return NextResponse.json(
      { error: "Failed to generate fertilizer recommendation" },
      { status: 500 }
    );
  }
}