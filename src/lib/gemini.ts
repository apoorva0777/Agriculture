import { GoogleGenerativeAI } from "@google/generative-ai";

const googleApiKey =
  process.env.GEMINI_API_KEY ||
  process.env.GOOGLE_API_KEY ||
  process.env.NEW_GOOGLE_API_KEY;

const DEFAULT_MODELS = [
  process.env.GEMINI_MODEL,
  process.env.GOOGLE_MODEL,
  "gemini-flash-latest",
  "gemini-2.5-flash",
  "gemini-2.0-flash-001",
  "gemini-2.0-flash",
  "gemini-pro-latest",
  "gemini-2.5-pro",
].filter(Boolean) as string[];

const genAI = googleApiKey ? new GoogleGenerativeAI(googleApiKey) : null;

const isModelNotFoundError = (error: unknown) => {
  if (!error || typeof error !== "object") return false;

  const maybeError = error as { status?: number; message?: string; statusText?: string };
  const message = `${maybeError.message || ""} ${maybeError.statusText || ""}`.toLowerCase();

  return maybeError.status === 404 || message.includes("not found") || message.includes("is not supported");
};

const isTransientGeminiError = (error: unknown) => {
  if (!error || typeof error !== "object") return false;

  const maybeError = error as { status?: number; message?: string; statusText?: string };
  const message = `${maybeError.message || ""} ${maybeError.statusText || ""}`.toLowerCase();

  return (
    maybeError.status === 429 ||
    maybeError.status === 500 ||
    maybeError.status === 503 ||
    message.includes("service unavailable") ||
    message.includes("high demand") ||
    message.includes("temporarily") ||
    message.includes("try again later")
  );
};

export const isGeminiConfigured = () => Boolean(genAI);

export async function generateTextWithGemini(prompt: string) {
  if (!genAI) {
    throw new Error("Google API key is not configured");
  }

  let lastError: unknown = null;

  for (const modelName of DEFAULT_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[gemini] model "${modelName}" failed (status=${status ?? "?"}): ${message.slice(0, 200)}`);
      if (!isModelNotFoundError(error) && !isTransientGeminiError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error("No supported Gemini model is available");
}

export async function generateVisionWithGemini(
  prompt: string,
  imageParts: Array<{ inlineData: { data: string; mimeType: string } }>
) {
  if (!genAI) {
    throw new Error("Google API key is not configured");
  }

  let lastError: unknown = null;

  for (const modelName of DEFAULT_MODELS) {
    try {
      const model = genAI.getGenerativeModel({ model: modelName });
      const result = await model.generateContent([prompt, ...imageParts]);
      const response = await result.response;
      return response.text();
    } catch (error) {
      lastError = error;
      const status = (error as { status?: number })?.status;
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`[gemini] model "${modelName}" failed (status=${status ?? "?"}): ${message.slice(0, 200)}`);
      if (!isModelNotFoundError(error) && !isTransientGeminiError(error)) {
        throw error;
      }
    }
  }

  throw lastError || new Error("No supported Gemini model is available for image analysis");
}
