import "server-only";
import { randomUUID } from "node:crypto";
import { execute, row, rows } from "@/lib/server/db";
import { text, type Body, type Result } from "@/lib/server/validate";

// Handles /api/admin/quote-templates.
export async function handleTemplates(method: string, id: string | undefined, input: Body, userId: string): Promise<Result | null> {
  if (!id && method === "GET") {
    const items = await rows("SELECT id,name,lines_json FROM quote_templates ORDER BY name");
    return { data: { items: items.map(i => ({ id: i.id, name: i.name, lines: JSON.parse(String(i.lines_json)) })) } };
  }
  if (!id && method === "POST") {
    const name = text(input.name, 120);
    const source = Array.isArray(input.lines) ? input.lines as Body[] : [];
    if (name.length < 2) throw new Error("Enter a template name.");
    if (!source.length || source.length > 100) throw new Error("A template needs between 1 and 100 lines.");
    const lines = source.map(line => {
      const description = text(line.description, 500), quantity = Number(line.quantity), price = Number(line.unit_price);
      if (!description || !(quantity > 0 && quantity <= 100000) || !(price >= 0 && price <= 10000000)) throw new Error("Complete every line before saving a template.");
      return { description, quantity: String(quantity), unit: text(line.unit, 40) || "item", unit_price: price.toFixed(2), service: text(line.service, 100) };
    });
    if (await row("SELECT id FROM quote_templates WHERE name=?", [name])) throw new Error("A template with this name already exists.");
    const key = randomUUID();
    await execute("INSERT INTO quote_templates (id,name,lines_json,created_by) VALUES (?,?,?,?)", [key, name, JSON.stringify(lines), userId]);
    return { data: { item: { id: key, name, lines } }, status: 201, audit: { action: "create", type: "quote_templates", id: key } };
  }
  if (id && method === "DELETE") {
    const removed = await execute("DELETE FROM quote_templates WHERE id=?", [id]);
    if (!removed.affectedRows) return { data: { error: "Template not found." }, status: 404 };
    return { data: { deleted: true }, audit: { action: "delete", type: "quote_templates", id } };
  }
  return null;
}
