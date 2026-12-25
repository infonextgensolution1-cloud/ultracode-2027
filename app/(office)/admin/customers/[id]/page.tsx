import { notFound } from "next/navigation";
import CustomerProfile from "@/components/crm/CustomerProfile";

export const metadata = { title: "Customer", robots: { index: false, follow: false } };

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  return <CustomerProfile id={id} />;
}
