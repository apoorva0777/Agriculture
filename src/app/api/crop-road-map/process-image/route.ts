import { NextRequest, NextResponse } from "next/server";
import { isGeminiConfigured, generateVisionWithGemini } from "@/lib/gemini";

export async function POST(request: NextRequest) {
  if (!isGeminiConfigured()) {
    return NextResponse.json(
      { error: "Gemini API key is not configured" },
      { status: 500 }
    );
  }

  const data = await request.formData();
  const image = data.get("image") as File;

  if (!image) {
    return NextResponse.json({ error: "No image provided" }, { status: 400 });
  }

  try {
    const imageBuffer = Buffer.from(await image.arrayBuffer()).toString("base64");
    const imageParts = [
      {
        inlineData: {
          data: imageBuffer,
          mimeType: image.type,
        },
      },
    ];

    const prompt = "Analyze this crop/farm image and generate a detailed roadmap for growing the identified crop. Include information about: soil preparation requirements, optimal planting timing, care instructions through growth stages, pest and disease management strategies, irrigation and fertilization schedules, harvest indicators, and post-harvest handling. Provide practical, actionable advice.";

    const text = await generateVisionWithGemini(prompt, imageParts);
    return NextResponse.json({ result: text });
  } catch (error) {
    console.error("Error analyzing crop image:", error);
    return NextResponse.json(
      { error: "Failed to analyze crop image. Please try another image." },
      { status: 500 }
    );
  }
}