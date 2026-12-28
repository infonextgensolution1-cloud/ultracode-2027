"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { whatsappUrl } from "@/lib/messages";
import { firstReplyMessage } from "@/lib/enquiry-crm";
import QuickAddForm from "./QuickAddForm";
import { api, logContact, relative, sourceLabel, stageClass, telUrl, type Enquiry } from "./shared";
import "./crm.css";

type InboxData = { items: Enquiry[]; counts: Record<string, number>; waiting_on_you: number; overdue: number; stages: string[] };
const OPEN = ["New", "Contacted", "Site visit", "Quoted", "On hold"];

export default function EnquiryInbox() {
  const params = useSearchParams();
  const router = useRouter();
  const [data, setData] = useState<InboxData | null>(null);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("open");
  const [search, setSearch] = useState("");
  const [adding, setAdding] = useState(params?.get("add") === "1");

  const load = useCallback(async () => {
    try { setData(await api<InboxData>("enquiries/inbox")); setError(""); }
    catch (e) { setError(e instanceof Error ? e.message : "Enquiries could not be loaded."); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { if (params?.get("add") === "1") setAdding(true); }, [params]);

  const visible = useMemo(() => {
    const words = search.trim().toLowerCase();
    return (data?.items ?? []).filter(item => {
      if (filter === "open" && !OPEN.includes(item.status)) return false;
      if (filter === "waiting" && !item.waiting_on_you) return false;
      if (filter === "overdue" && !item.overdue) return false;
      if (!["open", "waiting", "overdue", "all"].includes(filter) && item.status !== filter) return false;
      if (!words) return true;
      return [item.customer_name, item.phone, item.email, item.service, item.area, item.reference].join(" ").toLowerCase().includes(words);
    });
  }, [data, filter, search]);

  const openCount = OPEN.reduce((total, stage) => total + (data?.counts[stage] ?? 0), 0);
  const chips: [string, string, number][] = [
    ["open", "Open", openCount],
    ["waiting", "Waiting on you", data?.waiting_on_you ?? 0],
    ["overdue", "Overdue", data?.overdue ?? 0],
    ...(data?.stages ?? []).map((stage): [string, string, number] => [stage, stage, data?.counts[stage] ?? 0]),
    ["all", "All", data?.items.length ?? 0],
  ];

  return <div className="admin-page crm">
    <header className="crm-top">
      <div>
        <p className="eyebrow">NEXTGEN SOLAR / ENQUIRIES</p>
        <h1>ENQUIRIES</h1>
        <p className="crm-summary">{data ? `${data.waiting_on_you} waiting on you · ${data.overdue} overdue · ${openCount} open` : "Loading…"}</p>
      </div>
      <button type="button" className="crm-button crm-button-primary" onClick={() => { if (adding && params?.get("add")) router.replace("/admin/enquiries"); setAdding(value => !value); }} aria-expanded={adding}>+ Add enquiry</button>
    </header>

    {adding && <QuickAddForm onClose={() => { setAdding(false); if (params?.get("add")) router.replace("/admin/enquiries"); }} />}
    {error && <p className="crm-error" role="alert">{error} <button type="button" className="crm-link" onClick={() => void load()}>Try again</button></p>}

    <div className="crm-filters">
      <input type="search" aria-label="Search enquiries" placeholder="Search name, number, suburb…" value={search} onChange={event => setSearch(event.target.value)} />
      <div className="crm-chip-row" role="tablist" aria-label="Filter enquiries">
        {chips.map(([key, label, count]) => <button key={key} type="button" role="tab" aria-selected={filter === key} className={"crm-chip" + (filter === key ? " is-active" : "")} onClick={() => setFilter(key)}>{label} <span>{count}</span></button>)}
      </div>
    </div>

    {!data && !error ? <p className="crm-empty" role="status">Loading enquiries…</p>
      : visible.length === 0 ? <p className="crm-empty">No enquiries here.</p>
      : <ul className="crm-cards">{visible.map(item => <EnquiryCard key={item.id} item={item} />)}</ul>}
  </div>;
}

function EnquiryCard({ item }: { item: Enquiry }) {
  const href = "/admin/enquiries/" + encodeURIComponent(item.id);
  return <li className={"crm-card" + (item.waiting_on_you ? " is-waiting" : "") + (item.overdue ? " is-overdue" : "")}>
    <Link href={href} className="crm-card-main">
      <div className="crm-card-title"><strong>{item.customer_name}</strong><span className={"crm-rating crm-rating-" + item.rating.toLowerCase()}>{item.rating} {item.score}</span></div>
      <p className="crm-card-job">{item.service}{item.area ? " · " + item.area : ""}</p>
      <div className="crm-tags">
        <span className={stageClass(item.status)}>{item.status}</span>
        {item.waiting_on_you && <span className="crm-flag crm-flag-waiting">Waiting on you</span>}
        {item.overdue && <span className="crm-flag crm-flag-overdue">Overdue</span>}
        <span className="crm-meta">{sourceLabel(item.source)}{item.photo_count ? ` · ${item.photo_count} photo${item.photo_count === 1 ? "" : "s"}` : ""} · {item.age_days === 0 ? "today" : item.age_days + " d old"}</span>
      </div>
      {item.next_step && <p className="crm-next">Next: {item.next_step}{item.next_step_at ? " · " + relative(item.next_step_at) : ""}</p>}
    </Link>
    <div className="crm-card-actions">
      {item.phone && <a className="crm-button" href={telUrl(item.phone)} onClick={() => logContact(item.id, "call_tap", "Tapped Call from the inbox")}>Call</a>}
      {item.phone && <a className="crm-button crm-button-wa" href={whatsappUrl(item.phone, firstReplyMessage(item.customer_name, item.service))} target="_blank" rel="noopener noreferrer" onClick={() => logContact(item.id, "whatsapp_tap", "Opened WhatsApp from the inbox")}>WhatsApp</a>}
      <Link className="crm-button crm-button-dark" href={href}>Open</Link>
    </div>
  </li>;
}
