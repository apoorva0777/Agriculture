import { Groq } from "groq-sdk";
import { NextRequest, NextResponse } from "next/server";

const groqApiKey = process.env.GROQ_API_KEY;

// Simple in-memory cache for responses (stores up to 100 queries)
const responseCache = new Map<string, { result: string; timestamp: number }>();
const CACHE_TTL = 3600000; // 1 hour in milliseconds
const MAX_CACHE_SIZE = 100;

function getCacheKey(message: string): string {
  return message.toLowerCase().trim();
}

function getFromCache(message: string): string | null {
  const key = getCacheKey(message);
  const cached = responseCache.get(key);
  
  if (!cached) return null;
  
  // Check if cache entry expired
  if (Date.now() - cached.timestamp > CACHE_TTL) {
    responseCache.delete(key);
    return null;
  }
  
  return cached.result;
}

function setInCache(message: string, response: string): void {
  const key = getCacheKey(message);
  
  // Simple eviction if cache gets too large
  if (responseCache.size >= MAX_CACHE_SIZE && !responseCache.has(key)) {
    const firstKey = responseCache.keys().next().value;
    responseCache.delete(firstKey);
  }
  
  responseCache.set(key, { result: response, timestamp: Date.now() });
}

// Fallback knowledge base for agricultural advice
const agriculturalKnowledgeBase: { [key: string]: string } = {
  "water": "💧 **Watering Tips:**\n- Water early morning or late evening to reduce evaporation\n- Soil should be moist but not waterlogged\n- Most crops need 1-2 inches of water per week\n- Use drip irrigation for efficient water use\n- Check soil 2-3 inches deep; if dry, water is needed",
  "fertilizer": "🌱 **Fertilizer Guide:**\n- NPK (Nitrogen, Phosphorus, Potassium) ratios:\n  - Leafy crops: Higher nitrogen (10-10-10)\n  - Fruiting crops: Lower nitrogen, higher potassium (5-10-10)\n- Apply fertilizer every 3-4 weeks during growing season\n- Use organic compost for sustainable farming\n- Avoid over-fertilizing to prevent nutrient burn",
  "pest": "🐛 **Pest Management:**\n- Inspect plants regularly for signs of infestation\n- Use neem oil or organic pesticides first\n- Introduce beneficial insects like ladybugs\n- Remove affected leaves and dispose properly\n- Crop rotation helps prevent pest buildup",
  "disease": "🌾 **Disease Prevention:**\n- Ensure proper spacing for air circulation\n- Water at soil level, not on leaves\n- Remove diseased plants to prevent spread\n- Use fungicides if fungal disease appears\n- Sanitize tools between uses",
  "soil": "🏜️ **Soil Health:**\n- Test soil pH and nutrient levels annually\n- Add organic matter (compost, manure) regularly\n- pH 6-7 is ideal for most crops\n- Good soil should have 5-10% organic matter\n- Avoid compacting soil with heavy equipment",
  "temperature": "🌡️ **Temperature Management:**\n- Most crops prefer 60-85°F (15-29°C)\n- Frost damages most vegetable crops\n- Use row covers for frost protection\n- High heat (>95°F) can reduce yields\n- Different crops have different temperature needs",
  "harvest": "🚜 **Harvesting Tips:**\n- Harvest in early morning when cool\n- Use clean, sharp tools to avoid bruising\n- Most vegetables are best harvested at peak ripeness\n- Handle harvested produce gently\n- Store properly to extend shelf life",
  "planting": "🌱 **Planting Guide:**\n- Start seeds indoors 6-8 weeks before last frost\n- Space plants according to mature size\n- Plant at proper depth (usually 2-3x seed size)\n- Water immediately after planting\n- Mulch around plants to retain moisture",
  "default": "🌾 **Agricultural Information:**\nI can help with:\n- Watering strategies\n- Fertilizer management\n- Pest and disease control\n- Soil preparation\n- Planting seasons\n- Harvesting techniques\n\nAsk about any specific crop or farming practice for detailed advice!"
};

// Match user query to knowledge base
function getKnowledgeBaseResponse(message: string): string | null {
  const lowerMessage = message.toLowerCase();
  
  for (const [keyword, response] of Object.entries(agriculturalKnowledgeBase)) {
    if (lowerMessage.includes(keyword)) {
      return response;
    }
  }
  
  return null;
}

export async function POST(request: NextRequest) {
  try {
    // Parse the incoming request JSON
    const { message } = await request.json();

    // Validate the input to ensure all required fields are present
    if (!message) {
      return NextResponse.json({ error: "Message is required." }, { status: 400 });
    }

    // Check cache first - this is free and fast
    const cachedResponse = getFromCache(message);
    if (cachedResponse) {
      console.log("Returning cached response for message");
      return NextResponse.json({ result: cachedResponse, cached: true });
    }

    // Use Groq API exclusively
    if (!groqApiKey) {
      console.error("Groq API key is not configured");
      const fallbackResponse = agriculturalKnowledgeBase.default;
      return NextResponse.json({
        result: fallbackResponse + "\n\n⚠️ *Groq API key not configured. Using offline knowledge base.*"
      });
    }

    try {
      const groq = new Groq({ apiKey: groqApiKey });
      
      console.log("Calling Groq API with message:", message.substring(0, 50) + "...");
      
      const completion = await groq.chat.completions.create({
        messages: [
          {
            role: "user",
            content: message
          }
        ],
        model: "llama-3.1-8b-instant",
        temperature: 0.7,
        max_tokens: 1024,
      });

      const text = completion.choices[0]?.message?.content || "";
      
      if (text) {
        // Cache successful response
        setInCache(message, text);
        console.log("Groq API call successful");
        return NextResponse.json({ result: text, provider: "groq" });
      }
    } catch (groqError: any) {
      const errorMsg = groqError?.message || JSON.stringify(groqError);
      const errorStatus = groqError?.status || "unknown";
      console.error(`Groq API error [${errorStatus}]: ${errorMsg}`);
      
      // Use knowledge base fallback if Groq fails
      const knowledgeResponse = getKnowledgeBaseResponse(message);
      if (knowledgeResponse) {
        setInCache(message, knowledgeResponse);
        return NextResponse.json({ 
          result: knowledgeResponse,
          source: "knowledge_base",
          warning: `Groq API failed: ${errorMsg}`
        });
      }
      
      const fallbackResponse = agriculturalKnowledgeBase.default;
      return NextResponse.json({
        result: fallbackResponse + `\n\n⚠️ *Groq API Error: ${errorMsg}. Using offline knowledge base.*`
      });
    }

  } catch (error) {
    console.error("Error in chat API:", error);
    
    // Try to provide fallback response even on error
    const fallbackResponse = agriculturalKnowledgeBase.default;
    return NextResponse.json({
      result: fallbackResponse + "\n\n⚠️ *Using fallback response due to service issue.*"
    });
  }
}
