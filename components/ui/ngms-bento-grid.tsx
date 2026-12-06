import Link from "next/link";

export type BentoStat = { label: string; value: string; note: string; href: string };
export type BentoMonth = { key: string; label: string; invoicedCents: number; enquiries: number };

const card = "rounded-lg border border-solid border-black/10 bg-white p-5";
const dark = "rounded-lg bg-[#0a0b0d] p-5 text-white";
const rand = (cents: number) => "R " + Math.round(cents / 100).toLocaleString("en-ZA");

function Bars({ months, pick, format, onDark }: { months: BentoMonth[]; pick: (m: BentoMonth) => number; format: (n: number) => string; onDark?: boolean }) {
  const max = Math.max(1, ...months.map(pick));
  return <ul className="m-0 mt-5 flex h-36 list-none items-end gap-2 p-0">
    {months.map((m, i) => <li key={m.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-2" aria-label={`${m.label}: ${format(pick(m))}`} title={format(pick(m))}>
      <span className={`w-full max-w-8 rounded-t ${i === months.length - 1 ? "bg-[#b7ff00]" : "bg-[#ff5514]"}`} style={{ height: `${Math.max(3, (pick(m) / max) * 100)}%` }} />
      <span className={`text-[10px] font-bold uppercase ${onDark ? "text-white/70" : "text-[#4c515c]"}`}>{m.label}</span>
    </li>)}
  </ul>;
}

export default function NgmsBentoGrid({ stats, months, ready }: { stats: BentoStat[]; months: BentoMonth[]; ready: boolean }) {
  const current = months[months.length - 1];
  const links = [["New quotation", "/admin/quotes"], ["Invoices", "/admin/invoices"], ["Jobs", "/admin/jobs"], ["Media", "/admin/media"]];
  return <section aria-label="Business overview" className="mb-6 grid grid-cols-1 gap-3 lg:grid-cols-2">
    <div className={`${dark} lg:col-span-2`}>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-xs font-bold uppercase tracking-widest text-white/70">Invoiced this month</span>
        <strong className="text-4xl font-black text-[#b7ff00]">{ready && current ? rand(current.invoicedCents) : "—"}</strong>
      </div>
      {ready ? <Bars months={months} pick={m => m.invoicedCents} format={rand} onDark /> : <p className="text-sm text-white/70">Waiting for live data.</p>}
    </div>
    <div className="grid grid-cols-2 gap-3">
      {stats.map(s => <Link key={s.label} href={s.href} className={`${card} block text-[#0e1014] hover:border-[#ff5514]`}>
        <span className="block text-[11px] font-bold uppercase tracking-wider text-[#4c515c]">{s.label}</span>
        <strong className="my-2 block break-words text-xl font-black sm:text-3xl">{s.value}</strong>
        <small className="block text-xs text-[#4c515c]">{s.note}</small>
      </Link>)}
    </div>
    <div className="flex flex-col gap-3">
      <div className={card}>
        <span className="text-xs font-bold uppercase tracking-widest text-[#4c515c]">Enquiries per month</span>
        {ready ? <Bars months={months} pick={m => m.enquiries} format={n => `${n} enquiries`} /> : <p className="text-sm">Waiting for live data.</p>}
      </div>
      <nav aria-label="Quick actions" className="grid grid-cols-2 gap-3">
        {links.map(([label, href]) => <Link key={href} href={href} className="rounded-lg bg-[#0a0b0d] px-4 py-4 text-sm font-extrabold uppercase tracking-wide text-white hover:text-[#b7ff00]">{label} ↗</Link>)}
      </nav>
    </div>
  </section>;
}
