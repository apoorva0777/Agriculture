import { NextRequest, NextResponse } from "next/server";
import { generateTextWithGemini, isGeminiConfigured } from "@/lib/gemini";

type NpkPayload = {
  nitrogen?: number | string;
  phosphorus?: number | string;
  potassium?: number | string;
};

export async function POST(request: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json({ error: "Gemini API key is not configured" }, { status: 500 });
    }

    const body = (await request.json()) as NpkPayload;
    const nitrogen = Number(body?.nitrogen);
    const phosphorus = Number(body?.phosphorus);
    const potassium = Number(body?.potassium);

    if (Number.isNaN(nitrogen) || Number.isNaN(phosphorus) || Number.isNaN(potassium)) {
      return NextResponse.json({ error: "Missing or invalid NPK values" }, { status: 400 });
    }

    const prompt = `Analyze soil quality based on the following NPK values:
    Nitrogen: ${nitrogen} ppm
    Phosphorus: ${phosphorus} ppm
    Potassium: ${potassium} ppm

    Provide a detailed soil quality analysis including:
    1. Interpretation of these NPK levels
    2. Soil fertility assessment
    3. Potential nutrient deficiencies or excesses
    4. Suitable crops for this soil composition
    5. Recommendations for improving soil quality
    6. Any potential environmental concerns based on these levels`;

    const text = await generateTextWithGemini(prompt);

    return NextResponse.json({ result: text });
  } catch (error) {
    console.error("Error analyzing soil quality:", error);
    return NextResponse.json({ error: "Failed to analyze soil quality" }, { status: 500 });
  }
}