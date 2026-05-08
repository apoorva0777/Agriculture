import { mongoClientPromise } from "@/lib/mongodb";

export interface SkuMetric {
  sku: string;
  name: string;
  onHand: number;
  storageZone: string;
  dailyDemand: number;
  leadTimeDays: number;
  safetyStock: number;
  daysInStorage: number;
  maxStorageDays: number;
}

export interface MovementLog {
  id: string;
  type: "inbound" | "outbound";
  sku: string;
  quantity: number;
  zone: string;
  timestamp: string;
}

export interface WmsOrder {
  id: string;
  customer: string;
  sku: string;
  quantity: number;
  warehouse: string;
  status: "pending" | "fulfilled";
  createdAt: string;
  etaDays: number;
}

export interface WmsUserRole {
  id: string;
  name: string;
  role: "admin" | "manager" | "operator" | "viewer";
}

export interface WmsStatePayload {
  warehouseName: string;
  inventoryUnits: number;
  pendingOrders: number;
  storageCapacity: number;
  objective: string;
  constraints: string;
  skuMetrics: SkuMetric[];
  movementLogs: MovementLog[];
  orders: WmsOrder[];
  users: WmsUserRole[];
}

interface WmsSnapshot extends WmsStatePayload {
  normalizedWarehouseName: string;
  updatedAt: string;
}

const DB_NAME = process.env.MONGODB_DB_NAME || "agrivision";
const COLLECTION_NAME = "wms_snapshots";

const normalizeKey = (warehouseName: string) => warehouseName.trim().toLowerCase();

async function getCollection() {
  const client = await mongoClientPromise;
  const db = client.db(DB_NAME);
  const collection = db.collection<WmsSnapshot>(COLLECTION_NAME);
  await collection.createIndex({ normalizedWarehouseName: 1 }, { unique: true });
  return collection;
}

export async function getWmsSnapshot(warehouseName: string): Promise<WmsSnapshot | null> {
  const collection = await getCollection();
  const normalizedWarehouseName = normalizeKey(warehouseName);
  return collection.findOne({ normalizedWarehouseName });
}

export async function saveWmsSnapshot(payload: WmsStatePayload): Promise<WmsSnapshot> {
  const collection = await getCollection();
  const normalizedWarehouseName = normalizeKey(payload.warehouseName);
  const snapshot: WmsSnapshot = {
    ...payload,
    normalizedWarehouseName,
    updatedAt: new Date().toISOString(),
  };

  await collection.updateOne(
    { normalizedWarehouseName },
    { $set: snapshot },
    { upsert: true }
  );

  return snapshot;
}
