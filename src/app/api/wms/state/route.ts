import { NextResponse } from "next/server";
import { getWmsSnapshot, saveWmsSnapshot, type WmsStatePayload } from "@/lib/wmsStore";

export const runtime = "nodejs";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const warehouseName = searchParams.get("warehouseName")?.trim();

    if (!warehouseName) {
      return NextResponse.json({ error: "warehouseName query param is required." }, { status: 400 });
    }

    const snapshot = await getWmsSnapshot(warehouseName);

    if (!snapshot) {
      return NextResponse.json({ error: "No saved WMS snapshot found for this warehouse." }, { status: 404 });
    }

    return NextResponse.json({ snapshot });
  } catch (error) {
    console.error("WMS state GET error:", error);
    return NextResponse.json({ error: "Unable to load WMS state." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<WmsStatePayload>;

    if (!body.warehouseName?.trim()) {
      return NextResponse.json({ error: "warehouseName is required." }, { status: 400 });
    }

    const payload: WmsStatePayload = {
      warehouseName: body.warehouseName.trim(),
      inventoryUnits: Number(body.inventoryUnits) || 0,
      pendingOrders: Number(body.pendingOrders) || 0,
      storageCapacity: Number(body.storageCapacity) || 0,
      objective: body.objective?.trim() || "",
      constraints: body.constraints?.trim() || "",
      skuMetrics: Array.isArray(body.skuMetrics) ? body.skuMetrics : [],
      movementLogs: Array.isArray(body.movementLogs) ? body.movementLogs : [],
      orders: Array.isArray(body.orders) ? body.orders : [],
      users: Array.isArray(body.users) ? body.users : [],
    };

    const snapshot = await saveWmsSnapshot(payload);
    return NextResponse.json({ snapshot });
  } catch (error) {
    console.error("WMS state POST error:", error);
    return NextResponse.json({ error: "Unable to save WMS state." }, { status: 500 });
  }
}
