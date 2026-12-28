"use client";

import { useMemo } from "react";
import { Page, Panel, Table, useAdmin } from "./shared";
import "./insights.css";

type Row = Record<string, unknown>;
type Insight = { label: string; value: string; note: string; tone?: "good" | "warn" | "bad" };

const value = (row: Row, ...keys: string[]) => {
  for (const key of keys) if (row[key] !== undefined && row[key] !== null && String(row[key]).trim() !== "") return row[key];
  return "";
};
const status = (row: Row) => String(value(row, "status", "stage")).trim().toLowerCase();
const dateOf = (row: Row, ...keys: string[]) => {
  const raw = value(row, ...keys);
  if (!raw) return null;
  const date = new Date(String(raw).includes("T") ? String(raw) : String(raw).replace(" ", "T") + "Z");
  return Number.isNaN(date.getTime()) ? null : date;
};
const money = (cents: number) => new Intl.NumberFormat("en-ZA", { style: "currency", currency: "ZAR", maximumFractionDigits: 0 }).format(cents / 100);
const ageDays = (date: Date | null, now: Date) => date ? Math.max(0, Math.floor((now.getTime() - date.getTime()) / 86400000)) : null;
const countBy = (items: Row[], key: string) => {
  const map = new Map<string, number>();
  for (const item of items) {
    const label = String(value(item, key) || "Not recorded");
    map.set(label, (map.get(label) ?? 0) + 1);
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
};

export default function OperationsInsights() {
  const enquiries = useAdmin<Row[]>("enquiries");
  const jobs = useAdmin<Row[]>("jobs");
  const documents = useAdmin<Row[]>("documents");
  const customers = useAdmin<Row[]>("customers");
  const schedules = useAdmin<Row[]>("schedules");
  const reports = useAdmin<Row[]>("reports");

  const loading = [enquiries, jobs, documents, customers, schedules, reports].some(x => !x.data && !x.error);
  const error = [enquiries, jobs, documents, customers, schedules, reports].map(x => x.error).filter(Boolean).join(" ");
  const dataReady = [enquiries, jobs, documents, customers, schedules, reports].every(x => Array.isArray(x.data));
  const insights = useMemo(() => {
    if (!dataReady) return null;
    const now = new Date();
    const e = enquiries.data ?? [];
    const j = jobs.data ?? [];
    const d = documents.data ?? [];
    const c = customers.data ?? [];
    const s = schedules.data ?? [];
    const invoices = d.filter(x => String(value(x, "kind", "document_type")).toLowerCase() === "invoice");
    const quotes = d.filter(x => String(value(x, "kind", "document_type")).toLowerCase() === "quotation");
    const openEnquiries = e.filter(x => !["closed", "converted", "cancelled", "won"].includes(status(x)));
    const activeJobs = j.filter(x => !["completed", "cancelled", "closed"].includes(status(x)));
    const draftQuotes = quotes.filter(x => status(x) === "draft");
    const waitingQuotes = quotes.filter(x => ["sent", "issued", "pending"].includes(status(x)));
    const acceptedQuotes = quotes.filter(x => ["accepted", "approved"].includes(status(x)));
    const overdueInvoices = invoices.filter(x => status(x) === "overdue" || (dateOf(x, "due_date") && dateOf(x, "due_date")! < now && !["paid", "cancelled", "void"].includes(status(x))));
    const unpaidInvoices = invoices.filter(x => !["paid", "cancelled", "void", "draft"].includes(status(x)));
    const staleEnquiries = openEnquiries.filter(x => (ageDays(dateOf(x, "updated_at", "created_at"), now) ?? 0) >= 7);
    const missingContact = openEnquiries.filter(x => !value(x, "phone", "primary_phone") && !value(x, "email", "primary_email"));
    const unassignedEnquiries = openEnquiries.filter(x => !value(x, "assigned_to", "assigned_staff", "owner_name"));
    const unassignedJobs = activeJobs.filter(x => !value(x, "assigned_to", "assigned_staff", "contractor_name"));
    const overdueJobs = activeJobs.filter(x => {
      const due = dateOf(x, "due_date", "scheduled_end", "target_date");
      return due !== null && due < now;
    });
    const nextWeek = new Date(now.getTime() + 7 * 86400000);
    const upcomingJobs = activeJobs.filter(x => {
      const due = dateOf(x, "due_date", "scheduled_start", "target_date");
      return due !== null && due >= now && due <= nextWeek;
    });
    const completedRecently = j.filter(x => ["completed", "closed"].includes(status(x)) && (ageDays(dateOf(x, "updated_at", "completed_at"), now) ?? 999) <= 30);
    const nextAppointments = s.filter(x => {
      const start = dateOf(x, "scheduled_start", "start_at");
      return start !== null && start >= now && start <= nextWeek && !["cancelled", "completed"].includes(status(x));
    });
    const appointmentClashes = s.filter(x => x.clash === true || x.conflict === true);
    const repeatCustomerCount = c.filter(x => Number(value(x, "job_count", "completed_jobs", "total_jobs") || 0) > 1).length;
    const invoiceFaceValue = unpaidInvoices.reduce((sum, x) => sum + Math.max(0, Number(value(x, "amount_cents", "total_cents") || 0)), 0);
    const enquiryServices = countBy(openEnquiries, "service");
    const jobAreas = countBy(activeJobs, "area");
    const quoteAged = waitingQuotes.filter(x => (ageDays(dateOf(x, "updated_at", "created_at", "issue_date"), now) ?? 0) >= 7);
    const recentEnquiries = [...e].sort((a,b) => (dateOf(b,"created_at")?.getTime() ?? 0) - (dateOf(a,"created_at")?.getTime() ?? 0)).slice(0,6);
    const report = (name: string) => (reports.data ?? []).find(x => String(value(x, "metric", "name")) === name);
    const reportValue = (name: string) => {
      const item = report(name);
      if (!item) return "Not supplied by report API";
      const raw = value(item, "value");
      return String(value(item, "format")) === "ZAR_CENTS" ? money(Number(raw || 0)) : String(raw || "0");
    };
    const insights: Insight[] = [
      {label:"Active enquiry pipeline",value:String(openEnquiries.length),note:"Open enquiries, excluding closed and cancelled"},
      {label:"New enquiries",value:String(openEnquiries.filter(x => status(x) === "new").length),note:"New records needing first review"},
      {label:"Enquiries aged 7+ days",value:String(staleEnquiries.length),note:"Use the CRM to review the next action",tone:staleEnquiries.length?"warn":"good"},
      {label:"Enquiries missing contact details",value:String(missingContact.length),note:"No phone number or email recorded",tone:missingContact.length?"warn":"good"},
      {label:"Unassigned enquiries",value:String(unassignedEnquiries.length),note:"No owner or assignee recorded",tone:unassignedEnquiries.length?"warn":"good"},
      {label:"Draft quotations",value:String(draftQuotes.length),note:"Prepared but not yet issued"},
      {label:"Quotes awaiting a decision",value:String(waitingQuotes.length),note:"Sent, issued or pending"},
      {label:"Quotes aged 7+ days",value:String(quoteAged.length),note:"Awaiting a decision for at least a week",tone:quoteAged.length?"warn":"good"},
      {label:"Accepted quotations",value:String(acceptedQuotes.length),note:"Accepted or approved quotation records",tone:"good"},
      {label:"Overdue invoices",value:String(overdueInvoices.length),note:"Past due date and not marked paid",tone:overdueInvoices.length?"bad":"good"},
      {label:"Unpaid invoice face value",value:money(invoiceFaceValue),note:"Invoice totals, not verified remaining balances"},
      {label:"Active jobs",value:String(activeJobs.length),note:"Excludes completed and cancelled jobs"},
      {label:"Overdue jobs",value:String(overdueJobs.length),note:"Past recorded due or target date",tone:overdueJobs.length?"bad":"good"},
      {label:"Jobs without an assignee",value:String(unassignedJobs.length),note:"No staff or contractor assignment recorded",tone:unassignedJobs.length?"warn":"good"},
      {label:"Jobs due in 7 days",value:String(upcomingJobs.length),note:"Upcoming due dates or target dates"},
      {label:"Jobs completed in 30 days",value:String(completedRecently.length),note:"Based on completed status and last update"},
      {label:"Appointments next 7 days",value:String(nextAppointments.length),note:"Scheduled records from the calendar"},
      {label:"Appointment conflict flags",value:String(appointmentClashes.length),note:"Conflict flags returned by the schedule API",tone:appointmentClashes.length?"bad":"good"},
      {label:"Repeat customers",value:String(repeatCustomerCount),note:"Only where CRM job-count fields are supplied"},
      {label:"Maintenance due within 30 days",value:reportValue("Maintenance due within 30 days"),note:"Existing operations report metric"},
    ];
    return {insights, recentEnquiries, serviceMix:enquiryServices.slice(0,7), areaMix:jobAreas.slice(0,7), reportValue, overdueJobs, staleEnquiries, quoteAged, nextAppointments};
  }, [dataReady, enquiries.data, jobs.data, documents.data, customers.data, schedules.data, reports.data]);

  return <Page title="Operations intelligence" intro="Twenty additional decision-support signals calculated from your existing HostAfrica business records. No sample figures or invented customer data." error={error} loading={loading}>
    {insights && <>
      <div className="insight-toolbar"><span>LIVE RECORD ANALYSIS</span><span>South African time · ZAR</span></div>
      <section className="insight-grid" aria-label="Twenty operational insights">
        {insights.insights.map((item,index)=><article className={"insight-card " + (item.tone ?? "")} key={item.label}>
          <span className="insight-index">{String(index+1).padStart(2,"0")}</span>
          <span className="insight-label">{item.label}</span>
          <strong>{item.value}</strong>
          <small>{item.note}</small>
        </article>)}
      </section>
      <div className="insight-columns">
        <Panel title="Enquiry service mix"><Table empty="No enquiry services recorded." head={["Service","Open enquiries"]} rows={insights.serviceMix.map(([name,count])=>[name,String(count)])}/></Panel>
        <Panel title="Active jobs by area"><Table empty="No active job areas recorded." head={["Area","Active jobs"]} rows={insights.areaMix.map(([name,count])=>[name,String(count)])}/></Panel>
      </div>
      <Panel title="Recent enquiries to review"><Table empty="No enquiry records returned." head={["Customer","Service","Area","Status","Created"]} rows={insights.recentEnquiries.map(x=>[String(value(x,"customer_name","name")||"Customer not recorded"),String(value(x,"service")||"—"),String(value(x,"area")||"—"),String(value(x,"status")||"—"),String(value(x,"created_at")||"—")])}/></Panel>
      <p className="insight-disclaimer">Decision-support only: these indicators use fields available in the current API response. Missing due dates, assignments, completion timestamps or customer job counts cannot be inferred. Unpaid invoice face value is not a statement balance. Verify records in the relevant module before acting.</p>
    </>}
  </Page>;
}
