import { Suspense } from "react";
import EnquiryInbox from "@/components/crm/EnquiryInbox";

export const metadata = { title: "Enquiries", robots: { index: false, follow: false } };

export default function EnquiriesPage() {
  return <Suspense fallback={<p role="status">Loading enquiries…</p>}><EnquiryInbox /></Suspense>;
}
