import { NextRequest, NextResponse } from "next/server";
import { generateVisionWithGemini } from "@/lib/gemini";
import { generateVisionWithOpenAI } from "@/lib/openai";
import { enrichPlantIdentificationResult } from "@/lib/plant-profile";

type ImageBuildResult = {
	imageParts: Array<{ inlineData: { data: string; mimeType: string } }>;
	sourceHint?: string;
};

async function buildImagePartsFromRequest(request: NextRequest): Promise<ImageBuildResult> {
	const contentType = request.headers.get("content-type") || "";
	let imageParts: Array<{ inlineData: { data: string; mimeType: string } }> = [];
	let sourceHint: string | undefined;

	if (contentType.includes("multipart/form-data")) {
		const data = await request.formData();
		const image = data.get("image") as File | null;
		const imageUrl = data.get("imageUrl") as string | null;

		if (image) {
			sourceHint = image.name;
			imageParts = [
				{
					inlineData: {
						data: Buffer.from(await image.arrayBuffer()).toString("base64"),
						mimeType: image.type || "image/jpeg",
					},
				},
			];
		} else if (imageUrl) {
			sourceHint = imageUrl;
			const response = await fetch(imageUrl);
			if (!response.ok) {
				throw new Error("Failed to fetch image from URL");
			}

			const buffer = await response.arrayBuffer();
			const mimeType = response.headers.get("content-type") || "image/jpeg";
			imageParts = [
				{
					inlineData: {
						data: Buffer.from(buffer).toString("base64"),
						mimeType,
					},
				},
			];
		}
	} else {
		const body = await request.json();
		const imageUrl = body?.imageUrl as string | undefined;

		if (imageUrl) {
			sourceHint = imageUrl;
			const response = await fetch(imageUrl);
			if (!response.ok) {
				throw new Error("Failed to fetch image from URL");
			}

			const buffer = await response.arrayBuffer();
			const mimeType = response.headers.get("content-type") || "image/jpeg";
			imageParts = [
				{
					inlineData: {
						data: Buffer.from(buffer).toString("base64"),
						mimeType,
					},
				},
			];
		}
	}

	return { imageParts, sourceHint };
}

const PLANT_HINTS: Array<{
	patterns: RegExp[];
	commonName: string;
	scientificName: string;
	care: string[];
}> = [
	{
		patterns: [/tomato/i],
		commonName: "Tomato",
		scientificName: "Solanum lycopersicum",
		care: ["6-8 hours sunlight", "Consistent deep watering", "Support with stakes/cages"],
	},
	{
		patterns: [/potato/i],
		commonName: "Potato",
		scientificName: "Solanum tuberosum",
		care: ["Loose, well-drained soil", "Keep soil evenly moist", "Hill soil around stems"],
	},
	{
		patterns: [/rice/i],
		commonName: "Rice",
		scientificName: "Oryza sativa",
		care: ["Warm conditions", "Steady water availability", "Nitrogen at tillering stage"],
	},
	{
		patterns: [/maize|corn/i],
		commonName: "Maize (Corn)",
		scientificName: "Zea mays",
		care: ["Full sun", "Moderate nitrogen feeding", "Keep weed pressure low"],
	},
	{
		patterns: [/wheat/i],
		commonName: "Wheat",
		scientificName: "Triticum aestivum",
		care: ["Cool growing season", "Well-drained fertile soil", "Monitor for rust disease"],
	},
	{
		patterns: [/cotton/i],
		commonName: "Cotton",
		scientificName: "Gossypium hirsutum",
		care: ["Warm climate", "Balanced NPK nutrition", "Early pest scouting"],
	},
];

function buildFallbackIdentification(sourceHint?: string) {
	const match = sourceHint
		? PLANT_HINTS.find((item) => item.patterns.some((p) => p.test(sourceHint)))
		: undefined;

	if (match) {
		return [
			"We could not reach the AI model, so this is a limited-confidence fallback identification.",
			`Likely plant: ${match.commonName}`,
			`Scientific name: ${match.scientificName}`,
			"Care tips:",
			...match.care.map((tip) => `- ${tip}`),
			"For better accuracy, retry with a clearer close-up image of the leaf, stem, and any flower or fruit.",
		].join("\n");
	}

	return [
		"We could not reach the AI model, so exact species detection could not be completed.",
		"Best-effort result: the image appears to show a cultivated crop or leaf sample.",
		"To improve accuracy, upload a sharper close-up with clear leaves, stem, and any flower or fruit.",
		"General care: provide full light, avoid overwatering, ensure good drainage, and check weekly for pests or fungal spots.",
	].join("\n");
}

export async function POST(request: NextRequest) {
	try {
		const { imageParts, sourceHint } = await buildImagePartsFromRequest(request);

		if (!imageParts.length) {
			return NextResponse.json(
				{ error: "No image or imageUrl provided" },
				{ status: 400 }
			);
		}

		const prompt =
			"Identify this plant and provide common name, scientific name, key characteristics, and concise care tips in 120 words or less.";

		let text: string;
		let provider = "gemini";

		try {
			text = await generateVisionWithGemini(prompt, imageParts);
		} catch (geminiError) {
			console.error("Gemini provider failed in identify/ml, trying OpenAI:", geminiError);
			try {
				text = await generateVisionWithOpenAI(prompt, imageParts[0].inlineData);
				provider = "openai";
			} catch (openaiError) {
				console.error(
					"OpenAI provider failed in identify/ml, using heuristic fallback:",
					openaiError
				);
				text = buildFallbackIdentification(sourceHint);
				provider = "fallback";
			}
		}

		const enrichment = await enrichPlantIdentificationResult(text, sourceHint);

		return NextResponse.json({
			result: enrichment.text,
			provider,
			profileSource: enrichment.profileSource,
			degraded: provider !== "gemini",
		});
	} catch (error: any) {
		console.error("Error identifying plant (ml route):", error);
		return NextResponse.json(
			{ error: error?.message || "Failed to identify plant" },
			{ status: 500 }
		);
	}
}

export async function GET() {
	return NextResponse.json(
		{ error: "Method not allowed. Use POST with an image." },
		{ status: 405 }
	);
}
