import { notFound } from "next/navigation";
import EnquiryDetail from "@/components/crm/EnquiryDetail";

export const metadata = { title: "Enquiry", robots: { index: false, follow: false } };

export default async function EnquiryPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  return <EnquiryDetail id={id} />;
}
