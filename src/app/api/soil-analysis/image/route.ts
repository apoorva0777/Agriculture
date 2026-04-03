import { NextRequest, NextResponse } from "next/server";
import { isGeminiConfigured, generateVisionWithGemini } from "@/lib/gemini";

export async function POST(request: NextRequest) {
  if (!isGeminiConfigured()) {
    return NextResponse.json({ error: "Gemini API key is not configured" }, { status: 500 });
  }

  const data = await request.formData();
  const image = data.get("image");

  if (!(image instanceof File)) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  try {
    const prompt = "Analyze this soil sample image and provide a detailed soil quality analysis. Include information on soil type, pH levels, nutrient content (N, P, K), organic matter content, and any visible issues or deficiencies. Also, suggest suitable crops for this soil and any recommendations for improving soil quality.";
    const imageParts = [
      {
        inlineData: {
          data: Buffer.from(await image.arrayBuffer()).toString("base64"),
          mimeType: image.type || "image/jpeg",
        },
      },
    ];

    const text = await generateVisionWithGemini(prompt, imageParts);
    return NextResponse.json({ result: text });
  } catch (error) {
    console.error("Error analyzing soil quality:", error);
    return NextResponse.json({ error: "Failed to analyze soil quality" }, { status: 500 });
  }
}