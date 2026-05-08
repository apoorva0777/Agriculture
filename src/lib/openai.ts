import OpenAI from "openai";

const openaiApiKey = process.env.OPENAI_API_KEY;
const openai = openaiApiKey ? new OpenAI({ apiKey: openaiApiKey }) : null;

const DEFAULT_OPENAI_MODELS = [
  process.env.OPENAI_MODEL,
  "gpt-4o-mini",
  "gpt-4o",
].filter(Boolean) as string[];

export const isOpenAIConfigured = () => Boolean(openai);

export async function generateVisionWithOpenAI(
  prompt: string,
  imageData: { data: string; mimeType: string }
) {
  if (!openai) {
    throw new Error("OpenAI API key is not configured");
  }

  let lastError: unknown = null;
  const imageUrl = `data:${imageData.mimeType};base64,${imageData.data}`;

  for (const modelName of DEFAULT_OPENAI_MODELS) {
    try {
      const completion = await openai.chat.completions.create({
        model: modelName,
        messages: [
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: imageUrl } },
            ],
          },
        ],
        temperature: 0.2,
      });

      const text = completion.choices?.[0]?.message?.content?.trim();
      if (!text) {
        throw new Error("OpenAI returned an empty response");
      }

      return text;
    } catch (error) {
      lastError = error;
    }
  }

  throw lastError || new Error("No supported OpenAI model is available for image analysis");
}
