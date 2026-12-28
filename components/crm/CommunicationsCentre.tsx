"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { mailtoUrl, whatsappUrl } from "@/lib/messages";
import "./communications.css";

type Communication = {
  id: string; enquiry_id: string; reference: string; customer_name: string; phone: string; email: string;
  service: string; status: string; channel: string; body: string; occurred_at: string; staff_name: string;
  next_step: string; next_step_at: string | null; origin: string;
};
type Data = { items: Communication[]; enquiries: {id:string;reference:string;customer_name:string;phone:string;email:string;service:string;status:string}[]; summary: { logged: number; inbound_whatsapp: number; open_enquiries: number; overdue_followups: number } };
const templates = [
  { key: "ack", label: "Enquiry acknowledgement", text: (x: Communication) => `Hi ${x.customer_name}, thank you for contacting NextGen Maintenance Solutions about ${x.service}. We have received your enquiry and will be in touch to discuss the requirements.\n\nNextGen Maintenance Solutions` },
  { key: "visit", label: "Site visit arrangement", text: (x: Communication) => `Hi ${x.customer_name}, we'd like to arrange a site visit for your ${x.service} enquiry. Please let us know which day and time would suit you.\n\nNextGen Maintenance Solutions` },
  { key: "quote", label: "Quotation follow-up", text: (x: Communication) => `Hi ${x.customer_name}, we're following up on your ${x.service} enquiry (${x.reference}). Please let us know if you have any questions or would like to discuss the quotation.\n\nNextGen Maintenance Solutions` },
  { key: "appointment", label: "Appointment confirmation", text: (x: Communication) => `Hi ${x.customer_name}, we're confirming the arrangements for your ${x.service} work. Please reply if anything has changed or if you need to update the access arrangements.\n\nNextGen Maintenance Solutions` },
  { key: "completion", label: "Job completion check-in", text: (x: Communication) => `Hi ${x.customer_name}, thank you for choosing NextGen Maintenance Solutions for your ${x.service}. Please let us know if everything is to your satisfaction.` },
];
const channelName: Record<string,string> = { whatsapp: "WhatsApp", email: "Email", call: "Phone call", note: "Internal note", activity: "Activity" };
function date(value: string) { const d = new Date(value.includes("T") ? value : value.replace(" ","T")+"Z"); return Number.isNaN(d.getTime()) ? "—" : d.toLocaleString("en-ZA",{timeZone:"Africa/Johannesburg",dateStyle:"medium",timeStyle:"short"}); }

export default function CommunicationsCentre() {
  const [data,setData]=useState<Data|null>(null);
  const [error,setError]=useState("");
  const [filter,setFilter]=useState("all");
  const [search,setSearch]=useState("");
  const [template,setTemplate]=useState("ack");
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState("");
  const [entry,setEntry]=useState({enquiry_id:"",channel:"whatsapp",body:""});
  const load=useCallback(async()=>{
    try { const r=await fetch("/api/admin/communications",{cache:"no-store"}); const j=await r.json(); if(!r.ok)throw new Error(j.error||"Could not load communications."); setData(j); setError(""); }
    catch(e){setError(e instanceof Error?e.message:"Communications could not be loaded.");}
  },[]);
  useEffect(()=>{void load();},[load]);
  const visible=useMemo(()=>{
    const q=search.trim().toLowerCase();
    return (data?.items??[]).filter(x=>(filter==="all"||x.channel===filter)&&(!q||[x.customer_name,x.reference,x.phone,x.email,x.service,x.body].join(" ").toLowerCase().includes(q)));
  },[data,filter,search]);
  const chosenTemplate=templates.find(x=>x.key===template)??templates[0];
  async function recordTap(item:Communication,channel:"whatsapp"|"email") {
    try { await fetch("/api/admin/enquiries/"+encodeURIComponent(item.enquiry_id)+"/activity",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({kind:channel+"_tap",body:"Opened "+(channel==="whatsapp"?"WhatsApp":"email")+" from the Communications Centre"})}); } catch {}
  }
  async function saveEntry(e:FormEvent){
    e.preventDefault();setSaving(true);setError("");setNotice("");
    try{const r=await fetch("/api/admin/communications",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(entry)});const j=await r.json();if(!r.ok)throw new Error(j.error||"Could not save interaction.");setEntry(v=>({...v,body:""}));setNotice("Interaction saved to the enquiry timeline.");await load();}
    catch(e){setError(e instanceof Error?e.message:"Could not save interaction.");}
    finally{setSaving(false);}
  }
  return <div className="admin-page communications">
    <header className="comms-head"><div><p className="eyebrow">NEXTGEN / CUSTOMER RELATIONSHIPS</p><h1>COMMUNICATIONS</h1><p>One place to review customer contact history and prepare the next response.</p></div><button className="comms-button comms-primary" onClick={()=>void load()}>Refresh activity</button></header>
    {data&&<section className="comms-stats" aria-label="Communication summary">
      <article><span>Logged interactions</span><strong>{Number(data.summary.logged||0).toLocaleString("en-ZA")}</strong></article>
      <article><span>Inbound WhatsApp</span><strong>{Number(data.summary.inbound_whatsapp||0).toLocaleString("en-ZA")}</strong></article>
      <article><span>Open enquiries</span><strong>{Number(data.summary.open_enquiries||0).toLocaleString("en-ZA")}</strong></article>
      <article className="comms-alert"><span>Overdue follow-ups</span><strong>{Number(data.summary.overdue_followups||0).toLocaleString("en-ZA")}</strong></article>
    </section>}
    {notice&&<p className="comms-notice" role="status">{notice}</p>}
    {error&&<p className="comms-error" role="alert">{error}</p>}
    <section className="comms-panel">
      <div className="comms-panel-head"><div><h2>Interaction history</h2><p>Existing enquiry timeline entries and recorded inbound WhatsApp events.</p></div><span>{visible.length} records</span></div>
      <div className="comms-tools"><input type="search" aria-label="Search communications" placeholder="Search customer, reference, service or message…" value={search} onChange={e=>setSearch(e.target.value)}/><div className="comms-filters" aria-label="Filter communications">{[["all","All"],["whatsapp","WhatsApp"],["email","Email"],["call","Calls"],["note","Notes"],["activity","Other"]].map(([k,v])=><button key={k} className={filter===k?"selected":""} onClick={()=>setFilter(k)} type="button" aria-pressed={filter===k}>{v}</button>)}</div></div>
      {!data&&!error?<p role="status" className="comms-empty">Loading communication history…</p>:visible.length===0?<p className="comms-empty">No matching communication records.</p>:<div className="comms-list">{visible.map(item=><article className="comms-item" key={item.origin+"-"+item.id}>
        <div className="comms-item-top"><span className={"comms-channel channel-"+item.channel}>{channelName[item.channel]??item.channel}</span><time>{date(item.occurred_at)}</time></div>
        <div className="comms-item-body"><h3>{item.customer_name}</h3><p className="comms-meta">{item.reference} · {item.service} · {item.status}</p><p>{item.body}</p>{item.staff_name&&<small>Recorded by {item.staff_name}</small>}</div>
        <div className="comms-actions"><Link href={"/admin/enquiries/"+encodeURIComponent(item.enquiry_id)}>Open enquiry</Link>
          {item.phone&&<a href={whatsappUrl(item.phone,chosenTemplate.text(item))} target="_blank" rel="noopener noreferrer" onClick={()=>void recordTap(item,"whatsapp")}>Prepare WhatsApp</a>}
          {item.email&&<a href={mailtoUrl(item.email,"NextGen Maintenance Solutions · "+item.reference,chosenTemplate.text(item))} onClick={()=>void recordTap(item,"email")}>Prepare email</a>}
        </div>
      </article>)}</div>}
    </section>
    <section className="comms-panel comms-log"><div className="comms-panel-head"><div><h2>Log a customer interaction</h2><p>Record what happened after a call, WhatsApp or email. This does not send a message.</p></div></div>
      <form onSubmit={saveEntry} className="comms-form">
        <label>Enquiry<select required value={entry.enquiry_id} onChange={e=>setEntry(v=>({...v,enquiry_id:e.target.value}))}><option value="">Select an enquiry</option>{(data?.enquiries??[]).map(x=><option key={x.id} value={x.id}>{x.customer_name} · {x.reference} · {x.service}</option>)}</select></label>
        <label>Channel<select value={entry.channel} onChange={e=>setEntry(v=>({...v,channel:e.target.value}))}><option value="whatsapp">WhatsApp sent</option><option value="email">Email sent</option><option value="call">Phone call</option><option value="note">Internal note</option></select></label>
        <label className="comms-wide">Summary<textarea required minLength={2} maxLength={4000} rows={3} value={entry.body} onChange={e=>setEntry(v=>({...v,body:e.target.value}))} placeholder="Summarise the conversation or action taken…"/></label>
        <button className="comms-button comms-primary" disabled={saving||!entry.enquiry_id||entry.body.trim().length<2}>{saving?"Saving…":"Save to customer timeline"}</button>
      </form>
    </section>
    <section className="comms-panel"><h2>Message templates</h2><p className="comms-meta">Templates are drafts only. Choose a template above the activity list, then prepare it in WhatsApp or your email app. Review it before sending.</p><label className="comms-template">Default draft<select value={template} onChange={e=>setTemplate(e.target.value)}>{templates.map(t=><option key={t.key} value={t.key}>{t.label}</option>)}</select></label></section>
  </div>;
}
