"use client";
import { ReactNode, useCallback, useEffect, useState } from "react";
import "../quoting.css";
import "./centre.css";

export function useAdmin<T>(path: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/admin/" + path, { cache: "no-store", signal: controller.signal })
      .then(async r => { const body = await r.json().catch(() => null); if (!r.ok) throw new Error(body?.error || "Could not load this page."); setData(body); setError(""); })
      .catch(e => { if (!controller.signal.aborted) setError(e.message); });
    return () => controller.abort();
  }, [path, version]);
  return { data, error, reload: useCallback(() => setVersion(v => v + 1), []) };
}

export function Page({ title, intro, error, loading, children }: { title: string; intro: string; error: string; loading: boolean; children: ReactNode }) {
  return <div className="admin-page centre"><header><p className="eyebrow">NEXTGEN SOLAR / COMMAND CENTRE</p><h1>{title}</h1><p>{intro}</p></header>
    {error ? <p className="centre-error" role="alert">{error}</p> : loading ? <p role="status">Loading…</p> : children}</div>;
}

export function Panel({ title, children }: { title: string; children: ReactNode }) {
  return <section className="centre-panel"><h2>{title}</h2>{children}</section>;
}

export function Table({ head, rows, empty = "Nothing to show." }: { head: string[]; rows: ReactNode[][]; empty?: string }) {
  if (!rows.length) return <p className="centre-empty">{empty}</p>;
  return <div className="centre-scroll"><table><thead><tr>{head.map(h => <th key={h} scope="col">{h}</th>)}</tr></thead>
    <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>;
}

export const saTime = (value: unknown) => value ? new Date(String(value).includes("T") ? String(value) : String(value).replace(" ", "T") + "Z").toLocaleString("en-ZA", { timeZone: "Africa/Johannesburg", dateStyle: "medium", timeStyle: "short" }) : "—";
