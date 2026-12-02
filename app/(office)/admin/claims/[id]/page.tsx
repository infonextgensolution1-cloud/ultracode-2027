import ClaimDetailClient from "@/components/ClaimDetailClient";

export default async function ClaimPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ClaimDetailClient id={id}/>;
}
