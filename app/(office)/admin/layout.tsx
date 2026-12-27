import type {ReactNode} from "react";
import {redirect} from "next/navigation";
import {AdminShell} from "@/components/AdminShell";
import {getSessionUser} from "@/lib/server/auth";
import {canAccessAdmin} from "@/lib/admin-access";

export const metadata={title:"NextGen Solar Business Control",robots:{index:false,follow:false}};

export default async function AdminLayout({children}:{children:ReactNode}){
  let user=null;
  try { user=await getSessionUser(); } catch { user=null; }
  if(!canAccessAdmin(user)) redirect("/login");
  return <AdminShell>{children}</AdminShell>;
}
