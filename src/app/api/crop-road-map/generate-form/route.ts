import { NextRequest, NextResponse } from 'next/server';
import { generateTextWithGemini, isGeminiConfigured } from '@/lib/gemini';

type CropRoadmapPayload = {
  cropType?: string;
  region?: string;
  soilType?: string;
  season?: string;
  sowingDate?: string;
  expectedHarvestDate?: string;
};

export async function POST(request: NextRequest) {
  try {
    if (!isGeminiConfigured()) {
      return NextResponse.json(
        { error: 'Gemini API key is not configured' },
        { status: 500 }
      );
    }

    const body = (await request.json()) as CropRoadmapPayload;
    const {
      cropType,
      region,
      soilType,
      season,
      sowingDate,
      expectedHarvestDate,
    } = body;

    const cropTypeStr = (cropType || '').trim();
    const regionStr = (region || '').trim();
    const soilTypeStr = (soilType || '').trim();
    const seasonStr = (season || '').trim();
    const sowingDateStr = (sowingDate || '').trim();
    const expectedHarvestDateStr = (expectedHarvestDate || '').trim();

    if (
      !cropTypeStr ||
      !regionStr ||
      !soilTypeStr ||
      !seasonStr ||
      !sowingDateStr ||
      !expectedHarvestDateStr
    ) {
      return NextResponse.json(
        { error: 'Please fill out all required fields.' },
        { status: 400 }
      );
    }

    const prompt = `You are an expert agricultural advisor. Generate a detailed crop production roadmap based on the following information:

Crop Type: ${cropTypeStr}
Region/Location: ${regionStr}
Soil Type: ${soilTypeStr}
Season: ${seasonStr}
Sowing Date: ${sowingDateStr}
Expected Harvest Date: ${expectedHarvestDateStr}

Please provide a comprehensive roadmap including:
1. Pre-planting preparations (soil testing, preparation methods)
2. Planting process and seed selection
3. Growth stages and care instructions at each stage
4. Pest and disease management strategies
5. Irrigation and fertilization schedule
6. Monitoring and maintenance tips
7. Harvest preparation and optimal timing
8. Post-harvest handling and storage recommendations
9. Expected yield and quality indicators`;

    const text = await generateTextWithGemini(prompt);

    return NextResponse.json({ result: text });
  } catch (error: any) {
    console.error('Error generating crop roadmap:', error.message || error);
    return NextResponse.json(
      { error: 'Failed to generate roadmap. Please try again later.' },
      { status: 500 }
    );
  }
}
