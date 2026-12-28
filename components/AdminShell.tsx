"use client";
import type { ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useState } from "react";
import Search from "@/components/centre/Search";
import "@/components/centre/centre.css";
import { Brand } from "@/components/PublicShell";
type Item={href:string;label:string;glyph:string};
const i=(href:string,label:string,glyph:string):Item=>({href,label,glyph});
const groups:{title:string;items:Item[]}[]=[
  {title:"Command centre",items:[i("/admin","Overview","▦"),i("/admin/planner","Planner","▤"),i("/admin/money","Money","R"),i("/admin/sales","Sales","↗"),i("/admin/insights","Intelligence","⌁")]},
  {title:"Work",items:[i("/admin/enquiries","Enquiries","↗"),i("/admin/communications","Communications","✉"),i("/admin/customers","Customers & portal","♙"),i("/admin/jobs","Jobs","◇"),i("/admin/calendar","Calendar","▦"),i("/admin/quotes","Quotations","▤"),i("/admin/invoices","Invoices","R"),i("/admin/claims","Insurance claims","◈"),i("/admin/operations/maintenance","Maintenance plans","↻")]},
  {title:"Stock & people",items:[i("/admin/price-list","Price list & materials","▤"),i("/admin/operations/suppliers","Suppliers","▣"),i("/admin/operations/materials","Materials & stock","▥"),i("/admin/operations/purchases","Purchases","R"),i("/admin/operations/expenses","Expenses","−"),i("/admin/operations/staff","Staff & wages","♙"),i("/admin/operations/subcontractors","Subcontractors","◇")]},
  {title:"Website & files",items:[i("/admin/projects","Projects & before/after","▧"),i("/admin/media","Media library","▧"),i("/admin/slides","Homepage carousel","▣"),i("/admin/content","Website content","☷"),i("/admin/website","Website traffic","▥"),i("/admin/files","File manager","▤"),i("/admin/import","Import old PDFs","⇪")]},
  {title:"System",items:[i("/admin/reports","Reports","▥"),i("/admin/settings","Settings & access","⚙"),i("/admin/tools","Data tools & export","⇪"),i("/admin/activity","Activity log","↻"),i("/admin/health","System health","◈"),i("/admin/account","My account","♙")]},
];
export function AdminShell({children}:{children:ReactNode}) {
 const pathname=usePathname() ?? "";
 const router=useRouter();
 const [signingOut,setSigningOut]=useState(false);
 const [closed,setClosed]=useState<string[]>([]);
 async function signOut(){
   setSigningOut(true);
   try{await fetch("/api/auth/logout",{method:"POST",headers:{"Content-Type":"application/json"}});}finally{router.replace("/login");router.refresh();}
 }
 return <div className="admin-app"><aside className="admin-sidebar"><div className="admin-brand"><Brand/><p>BUSINESS CONTROL</p></div><div className="workspace-card"><span className="workspace-avatar">N</span><div><strong>NextGen Solar Workspace</strong><small>HostAfrica operations</small></div></div><p className="sidebar-label">WORKSPACE</p><nav className="admin-nav" aria-label="Admin navigation">{groups.map(g=><div className="nav-group" key={g.title}><button type="button" aria-expanded={!closed.includes(g.title)} onClick={()=>setClosed(c=>c.includes(g.title)?c.filter(x=>x!==g.title):[...c,g.title])}>{g.title}<span aria-hidden="true">{closed.includes(g.title)?" +":" −"}</span></button><div className="nav-group-links" hidden={closed.includes(g.title)}>{g.items.map(i=><Link key={i.href} href={i.href} className={pathname===i.href||(["/admin/enquiries","/admin/customers"].includes(i.href)&&pathname.startsWith(i.href+"/"))?"active":""} aria-current={pathname===i.href?"page":undefined}><span className="nav-glyph" aria-hidden="true">{i.glyph}</span>{i.label}</Link>)}</div></div>)}</nav><div className="sidebar-bottom"><span className="admin-avatar">N</span><div className="min-w-0"><strong>NextGen Solar Administrator</strong><small>Secure workspace</small></div><button type="button" onClick={signOut} disabled={signingOut} className="ml-auto text-xs font-bold text-[#ff8b58] underline disabled:opacity-50">{signingOut?"Signing out":"Sign out"}</button></div></aside><div className="admin-main"><div className="admin-topbar"><div className="breadcrumb"><Link href="/">Public website</Link><span>/</span><span>Business control</span></div><div className="admin-top-actions"><Link href="/admin/enquiries?add=1" className="crm-top-add" aria-label="Add an enquiry">+<span className="crm-top-add-word"> Enquiry</span></Link><Search/><span className="preview-pill">HOSTAFRICA</span><button type="button" onClick={signOut} disabled={signingOut} className="mobile-signout">{signingOut?"Signing out":"Sign out"}</button><span className="admin-avatar">N</span></div></div><main className="admin-content">{children}</main></div></div>;
}
export function ApiStatusNotice(){return <div className="api-notice" role="status"><span className="notice-dot" aria-hidden="true"/><div><strong>HostAfrica application backend</strong><p>Business records are stored in the dedicated HostAfrica database. Media files are stored outside the public web directory.</p></div></div>;}
