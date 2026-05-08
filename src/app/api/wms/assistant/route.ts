import { NextResponse } from "next/server";
import { generateTextWithGemini, isGeminiConfigured } from "@/lib/gemini";

interface StructuredRecommendation {
  title: string;
  kpiObservations: Array<{ metric: string; value: string; insight: string }>;
  prioritizedActions: string[];
  automationIdeas: string[];
  risk: { issue: string; mitigation: string };
}

interface WmsRequestBody {
  warehouseName?: string;
  inventoryUnits?: number;
  pendingOrders?: number;
  storageCapacity?: number;
  objective?: string;
  constraints?: string;
  skuMetrics?: Array<{
    sku?: string;
    name?: string;
    onHand?: number;
    storageZone?: string;
    dailyDemand?: number;
    leadTimeDays?: number;
    safetyStock?: number;
    daysInStorage?: number;
    maxStorageDays?: number;
  }>;
}

const fallbackRecommendation = (
  input: Required<Pick<WmsRequestBody, "inventoryUnits" | "pendingOrders" | "storageCapacity" | "objective">>,
  skuMetrics: NonNullable<WmsRequestBody["skuMetrics"]>
): StructuredRecommendation => {
  const occupancy = input.storageCapacity > 0
    ? Math.min(100, Math.round((input.inventoryUnits / input.storageCapacity) * 100))
    : 0;

  const backlogPressure = input.inventoryUnits > 0
    ? Math.round((input.pendingOrders / input.inventoryUnits) * 100)
    : input.pendingOrders > 0
      ? 100
      : 0;

  return {
    title: "Smart WMS AI Plan (fallback mode)",
    kpiObservations: [
      {
        metric: "Capacity Occupancy",
        value: `${occupancy}%`,
        insight: occupancy >= 85 ? "High utilization zone. Consider overflow strategy." : "Capacity within manageable range.",
      },
      {
        metric: "Dispatch Pressure",
        value: `${backlogPressure}%`,
        insight: backlogPressure >= 20 ? "Backlog pressure is elevated." : "Backlog pressure is controlled.",
      },
      {
        metric: "SKU Coverage",
        value: `${skuMetrics.length} tracked SKUs`,
        insight: "Demand matrix available for reorder and lane prioritization.",
      },
    ],
    prioritizedActions: [
      "Create fast-pick lanes for top 20% high-turn SKUs.",
      "Replenish picking bins twice daily aligned to wave peaks.",
      "Apply FEFO/FIFO assignment for perishables and short shelf-life inventory.",
      "Trigger occupancy exception workflow when storage crosses 85%.",
      `Align labor deployment to objective: ${input.objective}`,
    ],
    automationIdeas: [
      "Auto-create replenishment tasks when projected stock cover drops below lead-time threshold.",
      "Use rule-based slotting optimization to rebalance aisles based on rolling 7-day demand.",
    ],
    risk: {
      issue: "Demand spikes may create same-day pick bottlenecks.",
      mitigation: "Pre-build wave templates and reserve overflow pick zones for top movers.",
    },
  };
};

const parseStructuredRecommendation = (raw: string): StructuredRecommendation | null => {
  try {
    const jsonMatch = raw.match(/\{[\s\S]*\}/);
    const candidate = jsonMatch ? jsonMatch[0] : raw;
    const parsed = JSON.parse(candidate) as Partial<StructuredRecommendation>;

    if (!parsed || typeof parsed !== "object") {
      return null;
    }

    if (
      typeof parsed.title !== "string" ||
      !Array.isArray(parsed.kpiObservations) ||
      !Array.isArray(parsed.prioritizedActions) ||
      !Array.isArray(parsed.automationIdeas) ||
      !parsed.risk ||
      typeof parsed.risk !== "object"
    ) {
      return null;
    }

    return {
      title: parsed.title,
      kpiObservations: parsed.kpiObservations
        .filter((item): item is { metric: string; value: string; insight: string } =>
          Boolean(item && typeof item === "object" && typeof item.metric === "string" && typeof item.value === "string" && typeof item.insight === "string")
        )
        .slice(0, 3),
      prioritizedActions: parsed.prioritizedActions
        .filter((item): item is string => typeof item === "string")
        .slice(0, 5),
      automationIdeas: parsed.automationIdeas
        .filter((item): item is string => typeof item === "string")
        .slice(0, 2),
      risk: {
        issue: typeof parsed.risk.issue === "string" ? parsed.risk.issue : "Operational risk not specified.",
        mitigation: typeof parsed.risk.mitigation === "string" ? parsed.risk.mitigation : "Mitigation not specified.",
      },
    };
  } catch {
    return null;
  }
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as WmsRequestBody;

    const warehouseName = body.warehouseName?.trim() || "Main Warehouse";
    const inventoryUnits = Number.isFinite(body.inventoryUnits) ? Number(body.inventoryUnits) : 0;
    const pendingOrders = Number.isFinite(body.pendingOrders) ? Number(body.pendingOrders) : 0;
    const storageCapacity = Number.isFinite(body.storageCapacity) ? Number(body.storageCapacity) : 0;
    const objective = body.objective?.trim() || "Reduce dispatch delay while keeping storage stable.";
    const constraints = body.constraints?.trim() || "Limited forklifts, variable labor shifts, and seasonal demand spikes.";
    const skuMetrics = Array.isArray(body.skuMetrics) ? body.skuMetrics : [];

    if (!isGeminiConfigured()) {
      const recommendation = fallbackRecommendation({ inventoryUnits, pendingOrders, storageCapacity, objective }, skuMetrics);
      return NextResponse.json({
        recommendation,
        provider: "fallback",
      });
    }

    const skuSummary = skuMetrics.length
      ? skuMetrics
          .slice(0, 20)
          .map((sku) => {
            const label = sku.name || sku.sku || "Unknown";
            return `${label}: onHand=${Number(sku.onHand) || 0}, zone=${sku.storageZone || "NA"}, demand/day=${Number(sku.dailyDemand) || 0}, leadTime=${Number(sku.leadTimeDays) || 0}, safety=${Number(sku.safetyStock) || 0}, daysInStorage=${Number(sku.daysInStorage) || 0}, maxStorageDays=${Number(sku.maxStorageDays) || 0}`;
          })
          .join("\n")
      : "No SKU metrics provided.";

    const prompt = [
      "You are a smart warehouse management AI assistant.",
      "Return output in strict JSON only, with no markdown and no extra text.",
      "",
      `Warehouse: ${warehouseName}`,
      `Current inventory units: ${inventoryUnits}`,
      `Pending orders: ${pendingOrders}`,
      `Storage capacity units: ${storageCapacity}`,
      `Objective: ${objective}`,
      `Constraints: ${constraints}`,
      "SKU metrics:",
      skuSummary,
      "",
      "Output JSON schema:",
      "{",
      '  "title": "string",',
      '  "kpiObservations": [{ "metric": "string", "value": "string", "insight": "string" }],',
      '  "prioritizedActions": ["string"],',
      '  "automationIdeas": ["string"],',
      '  "risk": { "issue": "string", "mitigation": "string" }',
      "}",
      "Constraints:",
      "- exactly 3 KPI observations",
      "- exactly 5 prioritized actions",
      "- exactly 2 automation ideas",
    ].join("\n");

    const raw = await generateTextWithGemini(prompt);
    const recommendation = parseStructuredRecommendation(raw)
      || fallbackRecommendation({ inventoryUnits, pendingOrders, storageCapacity, objective }, skuMetrics);

    return NextResponse.json({
      recommendation,
      provider: "gemini",
    });
  } catch (error) {
    console.error("Error in WMS AI API:", error);
    return NextResponse.json({ error: "Unable to generate WMS recommendation." }, { status: 500 });
  }
}
