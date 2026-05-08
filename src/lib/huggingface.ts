const HF_PLANT_DISEASE_MODEL = "linkanjarad/mobilenet_v2_1.0_224-plant-disease-identification";
const HF_INFERENCE_URL = `https://router.huggingface.co/hf-inference/models/${HF_PLANT_DISEASE_MODEL}`;

type HuggingFacePrediction = {
  label: string;
  score: number;
};

const CROP_ALIASES: Record<string, string[]> = {
  barley: ["barley"],
  cotton: ["cotton"],
  groundnut: ["groundnut", "ground nut", "peanut"],
  maize: ["maize", "corn"],
  pest: ["pest", "insect"],
  potato: ["potato"],
  pulses: ["pulse", "pulses", "legume", "bean"],
  rice: ["rice"],
  soyabean: ["soybean", "soyabean", "soy bean"],
  sugarcane: ["sugarcane", "sugar cane"],
  tomato: ["tomato"],
  wheat: ["wheat"],
};

const normalizeText = (value: string) => value.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim();

const formatLabel = (label: string) => label.replace(/[_]+/g, " ").replace(/\s+/g, " ").trim();

const extractCropFromLabel = (label: string) => {
  const candidate = label.split("___")[0]?.split(":")[0] ?? label;
  return normalizeText(candidate);
};

const hasCropMatch = (expectedCrop: string, predictionLabel: string) => {
  const expectedAliases = CROP_ALIASES[expectedCrop] ?? [expectedCrop];
  const normalizedPrediction = normalizeText(predictionLabel);

  return expectedAliases.some((alias) => {
    const normalizedAlias = normalizeText(alias);
    return normalizedPrediction.includes(normalizedAlias);
  });
};

const sanitizeToken = (raw?: string) => raw?.trim().replace(/^['\"]|['\"]$/g, "");

const getHuggingFaceToken = () => {
  const token = sanitizeToken(process.env.HF_API_TOKEN) || sanitizeToken(process.env.HUGGINGFACE_API_KEY);
  return token || undefined;
};

const isAuthRelatedError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  return /invalid username or password|unauthorized|authentication|provider mapping|access token|401/i.test(message);
};

const summarizeInferenceError = (error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);

  if (/^<!DOCTYPE html>|<html[\s>]/i.test(message) || /Unauthorized access/i.test(message)) {
    return "Hugging Face returned an unauthorized response (401).";
  }

  if (/401/i.test(message)) {
    return "Hugging Face returned an unauthorized response (401).";
  }

  if (/provider mapping/i.test(message)) {
    return "Hugging Face could not resolve a provider for this model.";
  }

  return message.length > 220 ? `${message.slice(0, 217)}...` : message;
};

async function runPlantDiseaseClassification(image: File, accessToken?: string) {
  const headers: Record<string, string> = {
    "Content-Type": image.type || "application/octet-stream",
  };

  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`;
  }

  const response = await fetch(HF_INFERENCE_URL, {
    method: "POST",
    headers,
    body: Buffer.from(await image.arrayBuffer()),
  });

  const contentType = response.headers.get("content-type") || "";
  const payload = contentType.includes("application/json") ? await response.json() : await response.text();

  if (!response.ok) {
    const message = typeof payload === "string"
      ? payload
      : payload?.error || payload?.message || `Hugging Face request failed with status ${response.status}`;
    throw new Error(message);
  }

  if (!Array.isArray(payload)) {
    throw new Error("Unexpected Hugging Face response");
  }

  return payload
    .filter((item): item is HuggingFacePrediction => typeof item?.label === "string" && typeof item?.score === "number")
    .sort((a, b) => b.score - a.score);
}

function buildDiseaseFallbackReport(expectedCropDisplay: string) {
  return [
    `${expectedCropDisplay} disease detection could not be completed automatically.`,
    "Best-effort guidance:",
    "1. Inspect the underside and topside of multiple leaves for spots, mildew, rust, discoloration, or pest damage.",
    "2. Remove clearly infected leaves and isolate the plant if the symptoms are spreading quickly.",
    "3. Recheck with a sharper close-up image in bright natural light, showing the full leaf and nearby stem.",
    "4. If symptoms persist, compare against a local crop-disease reference or consult an agronomist.",
  ].join("\n");
}

export async function classifyPlantDisease(image: File): Promise<HuggingFacePrediction[]> {
  const token = getHuggingFaceToken();

  try {
    return await runPlantDiseaseClassification(image, token);
  } catch (error) {
    if (token && isAuthRelatedError(error)) {
      try {
        return await runPlantDiseaseClassification(image);
      } catch (fallbackError) {
        throw new Error(`Hugging Face auth failed and anonymous fallback also failed: ${summarizeInferenceError(fallbackError)}`);
      }
    }

    throw new Error(summarizeInferenceError(error));
  }
}

export async function buildPlantDiseaseReport(
  image: File,
  expectedCropDisplay: string,
  expectedCropKey?: string
): Promise<string> {
  let predictions: HuggingFacePrediction[];

  try {
    predictions = await classifyPlantDisease(image);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(`[huggingface] classification failed for ${expectedCropDisplay}: ${message.slice(0, 200)}`);
    return buildDiseaseFallbackReport(expectedCropDisplay);
  }

  if (!predictions.length) {
    return "No confident prediction found. Please upload a clearer leaf image with good lighting.";
  }

  const topPrediction = predictions[0];
  const topLabel = formatLabel(topPrediction.label);
  const detectedCrop = extractCropFromLabel(topPrediction.label);

  if (expectedCropKey && !hasCropMatch(expectedCropKey, detectedCrop)) {
    return `Crop category mismatch. Please upload an image of a ${expectedCropDisplay} Leaf for analysis.`;
  }

  const confidence = (topPrediction.score * 100).toFixed(2);
  const alternatives = predictions
    .slice(1, 4)
    .map((item) => `- ${formatLabel(item.label)} (${(item.score * 100).toFixed(2)}%)`)
    .join("\n");

  const confidenceNote =
    topPrediction.score >= 0.85
      ? "High confidence"
      : topPrediction.score >= 0.65
      ? "Moderate confidence"
      : "Low confidence (please retake the image for better reliability)";

  return [
    `Detected condition: ${topLabel}`,
    `Confidence: ${confidence}% (${confidenceNote})`,
    "",
    "Top alternative predictions:",
    alternatives || "- No alternative predictions available.",
    "",
    "Recommendations:",
    "1. Confirm symptoms on multiple leaves before applying treatment.",
    "2. Isolate visibly infected plants when possible to limit spread.",
    "3. Consult local agronomy guidance for crop-specific treatment dosage and timing.",
  ].join("\n");
}
