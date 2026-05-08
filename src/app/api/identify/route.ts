import { NextRequest, NextResponse } from "next/server";
import { GoogleGenerativeAI } from "@google/generative-ai";
import { enrichPlantIdentificationResult } from "@/lib/plant-profile";

const apiKey = process.env.GEMINI_API_KEY;

if (!apiKey) {
  throw new Error("Google API key is missing. Set GEMINI_API_KEY in your environment variables.");
}

const genAI = new GoogleGenerativeAI(apiKey);

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type");
    let imageParts: any[] = [];
    let sourceHint: string | undefined;

    // Handle file upload
    if (contentType?.includes("multipart/form-data")) {
      const data = await request.formData();
      const image = data.get("image") as File;
      const imageUrl = data.get("imageUrl") as string;

      if (image) {
        sourceHint = image.name;
        imageParts = [
          {
            inlineData: {
              data: Buffer.from(await image.arrayBuffer()).toString("base64"),
              mimeType: image.type,
            },
          },
        ];
      } else if (imageUrl) {
        sourceHint = imageUrl;
        // Handle URL-based image
        try {
          const response = await fetch(imageUrl);
          if (!response.ok) {
            return NextResponse.json({ error: "Failed to fetch image from URL" }, { status: 400 });
          }
          const buffer = await response.arrayBuffer();
          const contentTypeHeader = response.headers.get("content-type") || "image/jpeg";
          imageParts = [
            {
              inlineData: {
                data: Buffer.from(buffer).toString("base64"),
                mimeType: contentTypeHeader,
              },
            },
          ];
        } catch (urlError) {
          console.error("Error fetching image from URL:", urlError);
          return NextResponse.json({ error: "Failed to fetch image from URL" }, { status: 400 });
        }
      } else {
        return NextResponse.json({ error: "No image or URL provided" }, { status: 400 });
      }
    } else {
      // Handle JSON request with URL
      const body = await request.json();
      const { imageUrl } = body;

      if (!imageUrl) {
        return NextResponse.json({ error: "No image URL provided" }, { status: 400 });
      }

      sourceHint = imageUrl;

      try {
        const response = await fetch(imageUrl);
        if (!response.ok) {
          return NextResponse.json({ error: "Failed to fetch image from URL" }, { status: 400 });
        }
        const buffer = await response.arrayBuffer();
        const contentTypeHeader = response.headers.get("content-type") || "image/jpeg";
        imageParts = [
          {
            inlineData: {
              data: Buffer.from(buffer).toString("base64"),
              mimeType: contentTypeHeader,
            },
          },
        ];
      } catch (urlError) {
        console.error("Error fetching image from URL:", urlError);
        return NextResponse.json({ error: "Failed to fetch image from URL" }, { status: 400 });
      }
    }

    if (imageParts.length === 0) {
      return NextResponse.json({ error: "No valid image data found" }, { status: 400 });
    }

    const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });

    const prompt = "Identify this plant and provide its common name, scientific name, and some important information about it including its uses, growing conditions, and care tips. Keep it to 150 words or less.";

    const result = await model.generateContent([prompt, ...imageParts]);
    const text = result.response.text();
  const enrichment = await enrichPlantIdentificationResult(text, sourceHint);

    return NextResponse.json({
      result: enrichment.text,
      profileSource: enrichment.profileSource,
    });
  } catch (error: any) {
    console.error("Error identifying plant:", error);
    return NextResponse.json(
      { error: error.message || "Failed to identify plant" },
      { status: 500 }
    );
  }
}
