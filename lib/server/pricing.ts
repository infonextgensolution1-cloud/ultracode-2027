import "server-only";
import { randomUUID } from "node:crypto";
import { QUOTE_SERVICES } from "@/lib/catalog";
import { execute, row, rows } from "@/lib/server/db";
import { cents, text, type Body, type Result } from "@/lib/server/validate";

function common(input: Body) {
  const service = text(input.service, 100), name = text(input.name, 220), unit = text(input.unit, 40);
  if (!QUOTE_SERVICES.includes(service)) throw new Error("Choose a service.");
  if (name.length < 2 || !unit) throw new Error("Enter an item name and unit.");
  return { service, name, unit, note: text(input.note, 300), active: input.is_active === false ? 0 : 1 };
}

// Handles /api/admin/price-items and /api/admin/service-materials.
export async function handleCatalog(resource: "price-items" | "service-materials", method: string, id: string | undefined, input: Body): Promise<Result | null> {
  const prices = resource === "price-items";
  const table = prices ? "price_items" : "service_materials";
  if (!id && method === "GET") return { data: { items: await rows(`SELECT * FROM ${table} ORDER BY service,sort_order,name`) } };
  if (!((!id && method === "POST") || (id && method === "PATCH"))) return null;
  if (id && !await row(`SELECT id FROM ${table} WHERE id=?`, [id])) return { data: { error: "Item not found." }, status: 404 };

  const item = common(input);
  let columns: string[], values: unknown[];
  if (prices) {
    const low = cents(input.rate_low), high = input.rate_high === "" || input.rate_high === undefined ? low : cents(input.rate_high);
    const minimum = Number(input.min_quantity || 0);
    if (high < low) throw new Error("The high rate cannot be below the low rate.");
    if (!Number.isFinite(minimum) || minimum < 0 || minimum > 100000) throw new Error("Enter a valid minimum quantity.");
    columns = ["rate_low_cents", "rate_high_cents", "min_quantity"];
    values = [low, high, minimum];
  } else {
    columns = ["unit_cost_cents"];
    values = [cents(input.unit_cost)];
  }
  columns = ["service", "name", "unit", "note", "is_active", ...columns];
  values = [item.service, item.name, item.unit, item.note, item.active, ...values];

  const key = id ?? randomUUID();
  if (id) {
    await execute(`UPDATE ${table} SET ${columns.map(c => c + "=?").join(",")} WHERE id=?`, [...values, id]);
  } else {
    await execute(`INSERT INTO ${table} (id,code,sort_order,${columns.join(",")}) VALUES (?,?,1000,${columns.map(() => "?").join(",")})`, [key, key, ...values]);
  }
  return {
    data: { item: await row(`SELECT * FROM ${table} WHERE id=?`, [key]) },
    status: id ? 200 : 201,
    audit: { action: id ? "update" : "create", type: table, id: key },
  };
}
