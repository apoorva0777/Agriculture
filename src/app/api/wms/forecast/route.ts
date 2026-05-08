import { NextResponse } from "next/server";
import type { SkuMetric } from "@/lib/wmsStore";

interface ForecastResult {
  sku: string;
  name: string;
  onHand: number;
  storageZone: string;
  forecast7Days: number;
  reorderPoint: number;
  reorderQuantity: number;
  stockDaysCover: number;
  spoilageRisk: "low" | "medium" | "high";
  spoilageSignal: string;
  severity: "low" | "medium" | "high";
  reason: string;
}

const toNumber = (value: unknown) => {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
};

const computeForecast = (sku: SkuMetric): ForecastResult => {
  const onHand = toNumber(sku.onHand);
  const storageZone = sku.storageZone || "Unassigned";
  const dailyDemand = Math.max(0, toNumber(sku.dailyDemand));
  const leadTimeDays = Math.max(1, toNumber(sku.leadTimeDays));
  const safetyStock = Math.max(0, toNumber(sku.safetyStock));
  const daysInStorage = Math.max(0, toNumber(sku.daysInStorage));
  const maxStorageDays = Math.max(1, toNumber(sku.maxStorageDays));

  const forecast7Days = Math.round(dailyDemand * 7);
  const reorderPoint = Math.round((dailyDemand * leadTimeDays) + safetyStock);
  const targetCoverage = Math.round((dailyDemand * (leadTimeDays + 7)) + safetyStock);
  const reorderQuantity = Math.max(0, targetCoverage - onHand);
  const stockDaysCover = dailyDemand > 0 ? Number((onHand / dailyDemand).toFixed(1)) : 999;

  let severity: ForecastResult["severity"] = "low";
  let reason = "Stock position is healthy.";

  let spoilageRisk: ForecastResult["spoilageRisk"] = "low";
  let spoilageSignal = "Freshness window is safe.";

  const spoilageRatio = daysInStorage / maxStorageDays;
  if (spoilageRatio >= 0.9) {
    spoilageRisk = "high";
    spoilageSignal = "Near expiry threshold. Prioritize dispatch.";
  } else if (spoilageRatio >= 0.75) {
    spoilageRisk = "medium";
    spoilageSignal = "Approaching expiry window.";
  }

  if (onHand <= reorderPoint) {
    severity = "high";
    reason = "On-hand inventory is below or equal to reorder point.";
  } else if (stockDaysCover <= leadTimeDays + 2) {
    severity = "medium";
    reason = "Stock cover is close to lead time. Replenishment should be queued.";
  }

  return {
    sku: sku.sku,
    name: sku.name,
    onHand,
    storageZone,
    forecast7Days,
    reorderPoint,
    reorderQuantity,
    stockDaysCover,
    spoilageRisk,
    spoilageSignal,
    severity,
    reason,
  };
};

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { skuMetrics?: SkuMetric[] };
    const skuMetrics = Array.isArray(body.skuMetrics) ? body.skuMetrics : [];

    if (!skuMetrics.length) {
      return NextResponse.json({ error: "At least one SKU metric is required." }, { status: 400 });
    }

    const results = skuMetrics.map(computeForecast);

    const summary = {
      highRisk: results.filter((r) => r.severity === "high").length,
      mediumRisk: results.filter((r) => r.severity === "medium").length,
      lowRisk: results.filter((r) => r.severity === "low").length,
      recommendedImmediatePOs: results.filter((r) => r.reorderQuantity > 0).length,
    };

    return NextResponse.json({
      summary,
      forecasts: results,
    });
  } catch (error) {
    console.error("WMS forecast API error:", error);
    return NextResponse.json({ error: "Unable to compute WMS forecast." }, { status: 500 });
  }
}
