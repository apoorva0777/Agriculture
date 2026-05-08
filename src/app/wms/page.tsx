"use client";

import { useMemo, useState } from "react";
import {
  Bell,
  Boxes,
  Brain,
  LayoutDashboard,
  Package2,
  RefreshCw,
  Search,
  ShoppingCart,
  UserCog,
  Warehouse,
} from "lucide-react";

type ModuleKey = "dashboard" | "orders" | "products" | "warehouses" | "inventory" | "insights" | "users";

type SkuMetric = {
  sku: string;
  name: string;
  onHand: number;
  storageZone: string;
  dailyDemand: number;
  leadTimeDays: number;
  safetyStock: number;
  daysInStorage: number;
  maxStorageDays: number;
};

type MovementLog = {
  id: string;
  type: "inbound" | "outbound";
  sku: string;
  quantity: number;
  zone: string;
  timestamp: string;
};

type WmsOrder = {
  id: string;
  customer: string;
  sku: string;
  quantity: number;
  warehouse: string;
  status: "pending" | "fulfilled";
  createdAt: string;
  etaDays: number;
};

type WmsUserRole = {
  id: string;
  name: string;
  role: "admin" | "manager" | "operator" | "viewer";
};

type ForecastItem = {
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
};

type StructuredRecommendation = {
  title: string;
  kpiObservations: Array<{ metric: string; value: string; insight: string }>;
  prioritizedActions: string[];
  automationIdeas: string[];
  risk: { issue: string; mitigation: string };
};

type WmsResponse = {
  recommendation: StructuredRecommendation;
  provider: "gemini" | "fallback";
};

const defaultSkus: SkuMetric[] = [
  { sku: "FERT-001", name: "Nitrogen Mix", onHand: 210, storageZone: "WH-A", dailyDemand: 20, leadTimeDays: 5, safetyStock: 40, daysInStorage: 30, maxStorageDays: 90 },
  { sku: "SEED-014", name: "Maize Hybrid", onHand: 90, storageZone: "WH-B", dailyDemand: 18, leadTimeDays: 6, safetyStock: 30, daysInStorage: 52, maxStorageDays: 75 },
  { sku: "TOOL-022", name: "Drip Valve Set", onHand: 65, storageZone: "WH-C", dailyDemand: 9, leadTimeDays: 8, safetyStock: 20, daysInStorage: 10, maxStorageDays: 180 },
];

const defaultOrders: WmsOrder[] = [
  { id: "ORD-001", customer: "Anita Farms", sku: "SEED-014", quantity: 35, warehouse: "WH-B", status: "fulfilled", createdAt: "2026-04-05", etaDays: 3 },
  { id: "ORD-002", customer: "Green Valley", sku: "FERT-001", quantity: 60, warehouse: "WH-A", status: "pending", createdAt: "2026-04-06", etaDays: 4 },
  { id: "ORD-003", customer: "Kisan Group", sku: "TOOL-022", quantity: 10, warehouse: "WH-C", status: "fulfilled", createdAt: "2026-04-06", etaDays: 3 },
];

const defaultUsers: WmsUserRole[] = [
  { id: "U-01", name: "Apoorva", role: "admin" },
  { id: "U-02", name: "Ravi", role: "manager" },
  { id: "U-03", name: "Suman", role: "operator" },
];

const defaultMovements: MovementLog[] = [
  { id: "MV-1", type: "inbound", sku: "FERT-001", quantity: 120, zone: "WH-A", timestamp: "2026-04-06 09:30" },
  { id: "MV-2", type: "outbound", sku: "SEED-014", quantity: 45, zone: "WH-B", timestamp: "2026-04-06 14:10" },
];

const modules: Array<{ key: ModuleKey; label: string; icon: React.ReactNode }> = [
  { key: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="h-4 w-4" /> },
  { key: "orders", label: "Orders", icon: <ShoppingCart className="h-4 w-4" /> },
  { key: "products", label: "Products", icon: <Package2 className="h-4 w-4" /> },
  { key: "warehouses", label: "Warehouses", icon: <Warehouse className="h-4 w-4" /> },
  { key: "inventory", label: "Inventory", icon: <Boxes className="h-4 w-4" /> },
  { key: "insights", label: "AI Insights", icon: <Brain className="h-4 w-4" /> },
  { key: "users", label: "Users & Roles", icon: <UserCog className="h-4 w-4" /> },
];

export default function SmartWmsPage() {
  const [activeModule, setActiveModule] = useState<ModuleKey>("dashboard");
  const [search, setSearch] = useState("");
  const [warehouseName, setWarehouseName] = useState("Central Agri Hub");
  const [storageCapacity, setStorageCapacity] = useState(3000);

  const [skuMetrics, setSkuMetrics] = useState<SkuMetric[]>(defaultSkus);
  const [orders, setOrders] = useState<WmsOrder[]>(defaultOrders);
  const [users, setUsers] = useState<WmsUserRole[]>(defaultUsers);
  const [movementLogs, setMovementLogs] = useState<MovementLog[]>(defaultMovements);

  const [objective, setObjective] = useState("Improve dispatch speed and reduce stock congestion.");
  const [constraints, setConstraints] = useState("Limited labor shifts and seasonal demand spikes.");

  const [isLoadingState, setIsLoadingState] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isForecasting, setIsForecasting] = useState(false);
  const [isPlanning, setIsPlanning] = useState(false);

  const [forecasts, setForecasts] = useState<ForecastItem[]>([]);
  const [recommendation, setRecommendation] = useState<StructuredRecommendation | null>(null);
  const [provider, setProvider] = useState<"gemini" | "fallback" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const inventoryUnits = useMemo(() => skuMetrics.reduce((sum, item) => sum + item.onHand, 0), [skuMetrics]);
  const pendingOrders = useMemo(() => orders.filter((order) => order.status === "pending").length, [orders]);
  const fulfilledOrders = useMemo(() => orders.filter((order) => order.status === "fulfilled").length, [orders]);
  const fulfillmentRate = useMemo(() => (orders.length ? Math.round((fulfilledOrders / orders.length) * 1000) / 10 : 0), [orders.length, fulfilledOrders]);
  const avgDeliveryDays = useMemo(() => {
    const completed = orders.filter((order) => order.status === "fulfilled");
    if (!completed.length) return 0;
    return Math.round((completed.reduce((sum, order) => sum + order.etaDays, 0) / completed.length) * 10) / 10;
  }, [orders]);

  const lowStockSkus = useMemo(() => skuMetrics.filter((item) => item.onHand <= 20).length, [skuMetrics]);
  const nearExpiry = useMemo(() => skuMetrics.filter((item) => item.daysInStorage >= item.maxStorageDays * 0.8).length, [skuMetrics]);
  const activeWarehouses = useMemo(() => new Set(skuMetrics.map((item) => item.storageZone)).size, [skuMetrics]);

  const warehouseStats = useMemo(() => {
    const map = new Map<string, number>();
    skuMetrics.forEach((sku) => map.set(sku.storageZone, (map.get(sku.storageZone) || 0) + sku.onHand));
    return Array.from(map.entries()).map(([zone, stock]) => ({
      zone,
      stock,
      utilization: storageCapacity > 0 ? Math.min(100, Math.round((stock / storageCapacity) * 100)) : 0,
    }));
  }, [skuMetrics, storageCapacity]);

  const filteredOrders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((order) => `${order.id} ${order.customer} ${order.sku} ${order.warehouse}`.toLowerCase().includes(q));
  }, [orders, search]);

  const filteredProducts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return skuMetrics;
    return skuMetrics.filter((item) => `${item.sku} ${item.name} ${item.storageZone}`.toLowerCase().includes(q));
  }, [skuMetrics, search]);

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter((item) => `${item.id} ${item.name} ${item.role}`.toLowerCase().includes(q));
  }, [users, search]);

  const saveData = async () => {
    try {
      setIsSaving(true);
      setError(null);
      const response = await fetch("/api/wms/state", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseName,
          storageCapacity,
          inventoryUnits,
          pendingOrders,
          objective,
          constraints,
          skuMetrics,
          movementLogs,
          orders,
          users,
        }),
      });
      if (!response.ok) throw new Error("Failed to save data");
      setMessage("Data saved");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Save failed");
    } finally {
      setIsSaving(false);
    }
  };

  const loadData = async () => {
    try {
      setIsLoadingState(true);
      setError(null);
      const response = await fetch(`/api/wms/state?warehouseName=${encodeURIComponent(warehouseName)}`);
      if (!response.ok) throw new Error("No saved data found");

      const data = (await response.json()) as {
        snapshot: {
          storageCapacity: number;
          objective: string;
          constraints: string;
          skuMetrics: SkuMetric[];
          movementLogs?: MovementLog[];
          orders?: WmsOrder[];
          users?: WmsUserRole[];
        };
      };

      setStorageCapacity(Number(data.snapshot.storageCapacity) || 0);
      setObjective(data.snapshot.objective || "");
      setConstraints(data.snapshot.constraints || "");
      setSkuMetrics(Array.isArray(data.snapshot.skuMetrics) ? data.snapshot.skuMetrics : []);
      setMovementLogs(Array.isArray(data.snapshot.movementLogs) ? data.snapshot.movementLogs : []);
      setOrders(Array.isArray(data.snapshot.orders) ? data.snapshot.orders : []);
      setUsers(Array.isArray(data.snapshot.users) ? data.snapshot.users : []);
      setMessage("Data loaded");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Load failed");
    } finally {
      setIsLoadingState(false);
    }
  };

  const runForecast = async () => {
    try {
      setIsForecasting(true);
      setError(null);
      const response = await fetch("/api/wms/forecast", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ skuMetrics }),
      });
      if (!response.ok) throw new Error("Forecast failed");
      const data = (await response.json()) as { forecasts: ForecastItem[] };
      setForecasts(data.forecasts || []);
      setMessage("Forecast ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Forecast failed");
    } finally {
      setIsForecasting(false);
    }
  };

  const generateAiPlan = async () => {
    try {
      setIsPlanning(true);
      setError(null);
      const response = await fetch("/api/wms/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseName,
          inventoryUnits,
          pendingOrders,
          storageCapacity,
          objective,
          constraints,
          skuMetrics,
        }),
      });
      if (!response.ok) throw new Error("AI plan failed");
      const data = (await response.json()) as WmsResponse;
      setRecommendation(data.recommendation);
      setProvider(data.provider);
      setMessage("AI recommendation ready");
    } catch (err) {
      setError(err instanceof Error ? err.message : "AI plan failed");
    } finally {
      setIsPlanning(false);
    }
  };

  const markFulfilled = (id: string) => {
    setOrders((prev) => prev.map((order) => (order.id === id ? { ...order, status: "fulfilled" } : order)));
  };

  const moduleTitle = modules.find((m) => m.key === activeModule)?.label || "Dashboard";

  return (
    <main className="min-h-screen bg-slate-950 text-slate-100">
      <div className="mx-auto flex max-w-[1500px] gap-4 px-4 py-4">
        <aside className="hidden w-64 rounded-xl border border-slate-800 bg-slate-900 p-3 lg:block">
          <div className="mb-5 text-3xl font-bold">SmartWMS</div>
          <div className="space-y-2">
            {modules.map((module) => (
              <button
                key={module.key}
                type="button"
                onClick={() => setActiveModule(module.key)}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm ${
                  module.key === activeModule ? "bg-indigo-600" : "bg-slate-800 hover:bg-slate-700"
                }`}
              >
                {module.icon}
                {module.label}
              </button>
            ))}
          </div>
        </aside>

        <section className="flex-1 space-y-4">
          <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
            <div className="mb-3 flex items-start justify-between">
              <div>
                <h1 className="text-4xl font-bold">{moduleTitle}</h1>
                <p className="text-sm text-slate-400">Live operational view driven by current warehouse and inventory records</p>
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={loadData} disabled={isLoadingState} className="rounded-lg border border-slate-700 bg-slate-800 p-2" aria-label="refresh">
                  <RefreshCw className="h-5 w-5" />
                </button>
                <button type="button" className="rounded-lg border border-slate-700 bg-slate-800 p-2" aria-label="notifications">
                  <Bell className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search orders, customers, locations..."
                className="w-full rounded-lg border border-slate-700 bg-slate-800 py-2 pl-10 pr-3 text-sm outline-none"
              />
            </div>
          </div>

          {activeModule === "dashboard" ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <StatCard title="Total Orders" value={`${orders.length}`} hint={`${fulfilledOrders} fulfilled`} />
                <StatCard title="Fulfillment Rate" value={`${fulfillmentRate}%`} hint={`${fulfilledOrders}/${orders.length} allocated or shipped`} />
                <StatCard title="Pending Orders" value={`${pendingOrders}`} hint="Awaiting action" />
                <StatCard title="Avg. Delivery Time" value={`${avgDeliveryDays || 0} days`} hint="Expected window" />
                <StatCard title="Total Products" value={`${skuMetrics.length}`} hint="Active SKUs" />
                <StatCard title="Active Warehouses" value={`${activeWarehouses}`} hint="Capacity usage" />
                <StatCard title="Near Expiry Batches" value={`${nearExpiry}`} hint="Within threshold" />
                <StatCard title="Low Stock SKUs" value={`${lowStockSkus}`} hint="<= 20 units" />
              </div>

              <div className="grid gap-3 lg:grid-cols-2">
                <SimplePanel title="Stock Health Trend" subtitle="Derived from expiry and low-stock risk levels">
                  <ul className="space-y-1 text-sm text-slate-300">
                    <li>Mon: Stable</li>
                    <li>Tue: Moderate risk</li>
                    <li>Wed: Stable</li>
                    <li>Thu: Improved after replenishment</li>
                  </ul>
                </SimplePanel>
                <SimplePanel title="Warehouse Utilization" subtitle="Current utilization by warehouse">
                  <div className="space-y-2">
                    {warehouseStats.map((row) => (
                      <div key={row.zone}>
                        <div className="mb-1 flex items-center justify-between text-sm">
                          <span>{row.zone}</span>
                          <span>{row.utilization}%</span>
                        </div>
                        <div className="h-2 rounded-full bg-slate-700">
                          <div className={`h-2 rounded-full bg-indigo-500 ${utilizationWidthClass(row.utilization)}`} />
                        </div>
                      </div>
                    ))}
                  </div>
                </SimplePanel>
              </div>
            </>
          ) : null}

          {activeModule === "orders" ? (
            <SimplePanel title="Orders" subtitle="Simple order tracking">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="text-slate-400">
                    <tr>
                      <th className="py-2">Order</th><th>Customer</th><th>SKU</th><th>Qty</th><th>Status</th><th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredOrders.map((order) => (
                      <tr key={order.id} className="border-t border-slate-800">
                        <td className="py-2">{order.id}</td>
                        <td>{order.customer}</td>
                        <td>{order.sku}</td>
                        <td>{order.quantity}</td>
                        <td className={order.status === "fulfilled" ? "text-emerald-300" : "text-amber-300"}>{order.status}</td>
                        <td>
                          {order.status === "pending" ? (
                            <button type="button" onClick={() => markFulfilled(order.id)} className="rounded bg-emerald-700 px-2 py-1 text-xs">Fulfill</button>
                          ) : "-"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </SimplePanel>
          ) : null}

          {activeModule === "products" ? (
            <SimplePanel title="Products" subtitle="SKU list">
              <div className="space-y-2 text-sm">
                {filteredProducts.map((item) => (
                  <div key={item.sku} className="grid grid-cols-4 rounded border border-slate-800 bg-slate-950 px-3 py-2">
                    <span>{item.sku}</span>
                    <span>{item.name}</span>
                    <span>{item.storageZone}</span>
                    <span>{item.onHand}</span>
                  </div>
                ))}
              </div>
            </SimplePanel>
          ) : null}

          {activeModule === "warehouses" ? (
            <SimplePanel title="Warehouses" subtitle="Stock by warehouse">
              <div className="space-y-2">
                {warehouseStats.map((item) => (
                  <div key={item.zone} className="grid grid-cols-3 rounded border border-slate-800 bg-slate-950 px-3 py-2 text-sm">
                    <span>{item.zone}</span>
                    <span>{item.stock} units</span>
                    <span>{item.utilization}%</span>
                  </div>
                ))}
              </div>
            </SimplePanel>
          ) : null}

          {activeModule === "inventory" ? (
            <SimplePanel title="Inventory" subtitle="Inbound and outbound logs">
              <div className="space-y-2 text-sm">
                {movementLogs.map((row) => (
                  <div key={row.id} className="grid grid-cols-5 rounded border border-slate-800 bg-slate-950 px-3 py-2">
                    <span className={row.type === "inbound" ? "text-emerald-300" : "text-amber-300"}>{row.type}</span>
                    <span>{row.sku}</span>
                    <span>{row.quantity}</span>
                    <span>{row.zone}</span>
                    <span>{row.timestamp}</span>
                  </div>
                ))}
              </div>
            </SimplePanel>
          ) : null}

          {activeModule === "insights" ? (
            <SimplePanel title="AI Insights" subtitle="Forecast and recommendation">
              <div className="mb-3 grid gap-2 sm:grid-cols-2">
                <input value={warehouseName} onChange={(e) => setWarehouseName(e.target.value)} className="rounded border border-slate-700 bg-slate-800 px-2 py-2 text-sm" placeholder="Warehouse Name" />
                <input type="number" value={storageCapacity} onChange={(e) => setStorageCapacity(Number(e.target.value) || 0)} className="rounded border border-slate-700 bg-slate-800 px-2 py-2 text-sm" placeholder="Storage Capacity" />
                <textarea value={objective} onChange={(e) => setObjective(e.target.value)} className="rounded border border-slate-700 bg-slate-800 px-2 py-2 text-sm" placeholder="Objective" />
                <textarea value={constraints} onChange={(e) => setConstraints(e.target.value)} className="rounded border border-slate-700 bg-slate-800 px-2 py-2 text-sm" placeholder="Constraints" />
              </div>
              <div className="mb-3 grid gap-2 sm:grid-cols-3">
                <button type="button" onClick={runForecast} disabled={isForecasting} className="rounded bg-indigo-600 px-3 py-2 text-sm font-semibold hover:bg-indigo-500 disabled:opacity-60">{isForecasting ? "Running..." : "Run Forecast"}</button>
                <button type="button" onClick={generateAiPlan} disabled={isPlanning} className="rounded bg-emerald-600 px-3 py-2 text-sm font-semibold hover:bg-emerald-500 disabled:opacity-60">{isPlanning ? "Generating..." : "Generate AI Plan"}</button>
                <button type="button" onClick={saveData} disabled={isSaving} className="rounded bg-slate-700 px-3 py-2 text-sm font-semibold hover:bg-slate-600 disabled:opacity-60">{isSaving ? "Saving..." : "Save Data"}</button>
              </div>
              <p className="mb-2 text-xs text-slate-400">Provider: {provider || "idle"}</p>
              {recommendation ? <StructuredRecommendationPanel recommendation={recommendation} /> : null}
              {forecasts.length ? (
                <div className="mt-3 space-y-1">
                  {forecasts.slice(0, 5).map((row) => (
                    <div key={row.sku} className="rounded border border-slate-800 bg-slate-950 px-3 py-2 text-xs">
                      {row.sku} | ROP {row.reorderPoint} | Reorder {row.reorderQuantity}
                    </div>
                  ))}
                </div>
              ) : null}
            </SimplePanel>
          ) : null}

          {activeModule === "users" ? (
            <SimplePanel title="Users & Roles" subtitle="Access list">
              <div className="space-y-2 text-sm">
                {filteredUsers.map((user) => (
                  <div key={user.id} className="grid grid-cols-3 rounded border border-slate-800 bg-slate-950 px-3 py-2">
                    <span>{user.id}</span>
                    <span>{user.name}</span>
                    <span className="uppercase text-indigo-300">{user.role}</span>
                  </div>
                ))}
              </div>
            </SimplePanel>
          ) : null}

          {error ? <p className="rounded-lg border border-rose-700 bg-rose-900/30 px-3 py-2 text-sm text-rose-300">{error}</p> : null}
          {message ? <p className="rounded-lg border border-emerald-700 bg-emerald-900/30 px-3 py-2 text-sm text-emerald-300">{message}</p> : null}
        </section>
      </div>
    </main>
  );
}

function StatCard({ title, value, hint }: { title: string; value: string; hint: string }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="text-sm text-slate-400">{title}</p>
      <p className="mt-2 text-4xl font-bold">{value}</p>
      <p className="mt-1 text-sm text-emerald-300">{hint}</p>
    </div>
  );
}

function SimplePanel({ title, subtitle, children }: { title: string; subtitle: string; children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <h3 className="text-3xl font-bold">{title}</h3>
      <p className="mb-3 text-sm text-slate-400">{subtitle}</p>
      {children}
    </div>
  );
}

function StructuredRecommendationPanel({ recommendation }: { recommendation: StructuredRecommendation }) {
  return (
    <div className="space-y-2 rounded border border-slate-800 bg-slate-950 p-3 text-sm">
      <h4 className="text-lg font-semibold text-emerald-300">{recommendation.title}</h4>
      <p className="font-semibold">KPIs</p>
      {recommendation.kpiObservations.map((kpi) => (
        <p key={kpi.metric} className="text-xs text-slate-300">{kpi.metric}: {kpi.value} - {kpi.insight}</p>
      ))}
      <p className="font-semibold">Actions</p>
      <ol className="list-decimal pl-5 text-xs text-slate-300">
        {recommendation.prioritizedActions.map((action, index) => (
          <li key={`${index}-${action}`}>{action}</li>
        ))}
      </ol>
      <p className="font-semibold">Automation</p>
      <ul className="list-disc pl-5 text-xs text-slate-300">
        {recommendation.automationIdeas.map((idea, index) => (
          <li key={`${index}-${idea}`}>{idea}</li>
        ))}
      </ul>
      <p className="text-xs text-amber-300">Risk: {recommendation.risk.issue}</p>
      <p className="text-xs text-emerald-300">Mitigation: {recommendation.risk.mitigation}</p>
    </div>
  );
}

function utilizationWidthClass(utilization: number) {
  if (utilization >= 90) return "w-full";
  if (utilization >= 80) return "w-5/6";
  if (utilization >= 70) return "w-4/5";
  if (utilization >= 60) return "w-3/4";
  if (utilization >= 50) return "w-2/3";
  if (utilization >= 40) return "w-1/2";
  if (utilization >= 30) return "w-2/5";
  if (utilization >= 20) return "w-1/3";
  if (utilization >= 10) return "w-1/4";
  return "w-1/6";
}
