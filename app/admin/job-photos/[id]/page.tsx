import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/auth";
import { row } from "@/lib/server/db";
import JobPhotosClient from "@/components/JobPhotosClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Job photos", robots: { index: false, follow: false } };

export default async function JobPhotosPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !["owner", "admin", "manager"].includes(user.role)) redirect("/login");
  const { id } = await params;
  const job = await row("SELECT id,reference,customer_name,service FROM jobs WHERE id=? LIMIT 1", [id]);
  if (!job) notFound();
  return <JobPhotosClient jobId={String(job.id)} title={`${job.reference} · ${job.customer_name}`} service={String(job.service)} />;
}
