import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/server/auth";
import { collectDueAutomations, runDueAutomations } from "@/lib/server/automations";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && timingSafeEqual(ab, bb);
}

async function isAuthorized(request: Request): Promise<boolean> {
  const bearer = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "").trim();
  const secrets = [process.env.CRON_SECRET?.trim(), process.env.DEPLOY_WEBHOOK_SECRET?.trim()].filter(
    (s): s is string => Boolean(s && s.length >= 20),
  );
  if (bearer && secrets.some((sec) => safeEqual(bearer, sec))) return true;

  const user = await getSessionUser();
  return Boolean(user && ["owner", "admin", "manager"].includes(user.role));
}

export async function GET(request: Request) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }
  const url = new URL(request.url);
  if (url.searchParams.get("run") === "1") {
    return NextResponse.json(await runDueAutomations(), { headers: { "Cache-Control": "no-store" } });
  }
  const due = await collectDueAutomations();
  return NextResponse.json({ due_count: due.length, items: due }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  if (!(await isAuthorized(request))) {
    return NextResponse.json({ error: "Unauthorised." }, { status: 401 });
  }
  return NextResponse.json(await runDueAutomations(), { headers: { "Cache-Control": "no-store" } });
}
