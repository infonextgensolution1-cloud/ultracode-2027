"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import "./centre.css";

type Hit = { kind: string; id: string; title: string; detail: string; href: string };
export default function Search() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [hits, setHits] = useState<Hit[]>([]);
  const [note, setNote] = useState("Type at least two characters.");
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(o => !o); }
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    setHits([]);
    if (q.trim().length < 2) { setNote("Type at least two characters."); return; }
    const controller = new AbortController();
    setNote("Searching…");
    const timer = setTimeout(() => fetch("/api/admin/search?q=" + encodeURIComponent(q), { signal: controller.signal })
      .then(async r => { if (!r.ok) throw new Error(); const body = await r.json(); setHits(body.items); setNote(body.items.length ? "" : "No matches."); })
      .catch(() => { if (!controller.signal.aborted) setNote("Search is unavailable."); }), 250);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [q]);
  return <>
    <button type="button" className="centre-search-button" onClick={() => setOpen(true)}>Search (Ctrl K)</button>
    {open && <div className="centre-overlay" onClick={() => setOpen(false)}><div className="centre-search" role="dialog" aria-modal="true" aria-label="Search records" onClick={e => e.stopPropagation()}>
      <input autoFocus aria-label="Search" placeholder="Customer, phone, reference…" value={q} onChange={e => setQ(e.target.value)} />
      {note && <p role="status">{note}</p>}
      {hits.map(h => <Link key={h.kind + h.id} href={h.href} onClick={() => setOpen(false)}><strong>{h.title}</strong><small>{h.kind} · {h.detail}</small></Link>)}
    </div></div>}
  </>;
}
