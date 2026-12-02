import "server-only";

export type Body = Record<string, unknown>;
export type Result = { data: unknown; status?: number; audit?: { action: string; type: string; id: string } };

export function text(value: unknown, max = 2000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}
export function cents(value: unknown): number {
  const number = Number(value || 0);
  if (!Number.isFinite(number) || number < 0 || number > 100000000) throw new Error("Enter a valid non-negative ZAR amount.");
  return Math.round(number * 100);
}
export function optionalDate(value: unknown): string | null {
  const input = text(value, 10);
  if (!input) return null;
  const parsed = new Date(input + "T00:00:00Z");
  if (!/^\d{4}-\d\d-\d\d$/.test(input) || Number.isNaN(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== input) {
    throw new Error("Enter a valid date.");
  }
  return input;
}
