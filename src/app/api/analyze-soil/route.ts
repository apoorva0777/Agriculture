import { NextRequest, NextResponse } from "next/server";
import { generateVisionWithGemini, isGeminiConfigured } from "@/lib/gemini";
import { generateVisionWithOpenAI, isOpenAIConfigured } from "@/lib/openai";

const PROMPT = `You are an expert soil scientist with over 15 years of experience analyzing soil samples and images.
Analyze the provided soil image and produce a concise but structured assessment covering:
- Soil texture (sandy / loamy / clayey / silty, plus any composite description)
- Visible color and what it suggests about organic matter
- Likely pH range and rough nutrient outlook (N, P, K)
- Any visible deficiencies, compaction, salinity, or moisture issues
- 4-6 crops that would suit this soil with brief reasoning
- 3 actionable recommendations to improve soil health
Keep the response under 220 words and use plain headings.`;

export async function POST(request: NextRequest) {
  let payload: { image?: string };
  try {
    payload = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const { image } = payload;
  if (!image || typeof image !== "string") {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  const match = image.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,(.+)$/);
  const mimeType = match ? match[1] : "image/jpeg";
  const base64Data = match ? match[2] : image.replace(/^data:.*;base64,/, "");

  const imageParts = [{ inlineData: { data: base64Data, mimeType } }];

  if (isGeminiConfigured()) {
    try {
      const analysis = await generateVisionWithGemini(PROMPT, imageParts);
      return NextResponse.json({ analysis, provider: "gemini" });
    } catch (geminiError) {
      console.error("Gemini failed for soil analysis, attempting OpenAI fallback:", geminiError);
    }
  }

  if (isOpenAIConfigured()) {
    try {
      const analysis = await generateVisionWithOpenAI(PROMPT, imageParts[0].inlineData);
      return NextResponse.json({ analysis, provider: "openai" });
    } catch (openaiError) {
      console.error("OpenAI failed for soil analysis:", openaiError);
    }
  }

  return NextResponse.json(
    { error: "Soil analysis is temporarily unavailable. All AI providers failed." },
    { status: 503 }
  );
}
