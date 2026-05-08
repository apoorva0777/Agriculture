import { NextRequest, NextResponse } from "next/server";
import { generateVisionWithGemini, isGeminiConfigured } from "@/lib/gemini";
import { generateVisionWithOpenAI, isOpenAIConfigured } from "@/lib/openai";
import { buildPlantDiseaseReport } from "@/lib/huggingface";

type DiseaseHandlerOptions = {
  cropDisplay: string;
  cropKey?: string;
  errorLabel: string;
};

export function createDiseasePostHandler(options: DiseaseHandlerOptions) {
  const { cropDisplay, cropKey, errorLabel } = options;

  const buildPrompt = () => {
    const cropClause = cropKey
      ? `The image should be treated as ${cropDisplay} crop material. If it does not appear to be ${cropDisplay}, say crop category mismatch.`
      : `The image should be treated as ${cropDisplay} crop material.`;

    return [
      `You are an expert plant pathologist. Analyze the uploaded leaf image for ${cropDisplay} disease symptoms.`,
      cropClause,
      "Return a concise answer in this format:",
      "- Detected disease or condition",
      "- Visible symptoms",
      "- Likely cause or pathogen",
      "- Severity",
      "- Immediate treatment or management steps",
      "- Prevention tips",
      "If the plant appears healthy, say so clearly and give preventive care advice.",
      "Keep the response under 160 words.",
    ].join(" ");
  };

  return async function POST(request: NextRequest) {
    const data = await request.formData();
    const uploaded = data.get("image");
    const explicitUrl = data.get("imageUrl");

    if (!(uploaded instanceof File) && typeof explicitUrl !== "string") {
      return NextResponse.json({ error: "No image provided" }, { status: 400 });
    }

    try {
      let image: File;

      const looksLikeUrlMarker =
        uploaded instanceof File &&
        (uploaded.name === "url_marker" || (uploaded.type === "text/plain" && uploaded.size < 4096));

      const urlSource = typeof explicitUrl === "string" && explicitUrl
        ? explicitUrl
        : looksLikeUrlMarker
        ? (await (uploaded as File).text()).trim()
        : null;

      if (urlSource) {
        try {
          new URL(urlSource);
        } catch {
          return NextResponse.json({ error: "Invalid image URL" }, { status: 400 });
        }

        const fetched = await fetch(urlSource);
        if (!fetched.ok) {
          return NextResponse.json({ error: "Failed to fetch image from URL" }, { status: 400 });
        }
        const buffer = await fetched.arrayBuffer();
        const mimeType = fetched.headers.get("content-type") || "image/jpeg";
        if (!mimeType.startsWith("image/")) {
          return NextResponse.json({ error: "URL did not return an image" }, { status: 400 });
        }
        image = new File([buffer], "remote-image", { type: mimeType });
      } else {
        image = uploaded as File;
        if (!image.type.startsWith("image/")) {
          return NextResponse.json({ error: "Uploaded file is not an image" }, { status: 400 });
        }
      }

      const imageBytes = Buffer.from(await image.arrayBuffer());
      const imageParts = [
        {
          inlineData: {
            data: imageBytes.toString("base64"),
            mimeType: image.type || "image/jpeg",
          },
        },
      ];

      const prompt = buildPrompt();

      if (isGeminiConfigured()) {
        try {
          const result = await generateVisionWithGemini(prompt, imageParts);
          return NextResponse.json({ result, provider: "gemini" });
        } catch (geminiError) {
          console.error(`Gemini failed for ${errorLabel}, attempting OpenAI fallback:`, geminiError);
        }
      }

      if (isOpenAIConfigured()) {
        try {
          const result = await generateVisionWithOpenAI(prompt, imageParts[0].inlineData);
          return NextResponse.json({ result, provider: "openai" });
        } catch (openaiError) {
          console.error(`OpenAI failed for ${errorLabel}, attempting Hugging Face fallback:`, openaiError);
        }
      }

      const result = await buildPlantDiseaseReport(image, cropDisplay, cropKey);
      return NextResponse.json({ result, provider: "huggingface" });
    } catch (error) {
      console.error(`Error detecting ${errorLabel}:`, error);
      const message = error instanceof Error && error.message ? error.message : `Failed to detect ${errorLabel}`;
      return NextResponse.json({ error: message }, { status: 500 });
    }
  };
}