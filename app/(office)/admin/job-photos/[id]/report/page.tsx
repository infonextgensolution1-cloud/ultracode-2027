import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getSessionUser } from "@/lib/server/auth";
import { row, rows } from "@/lib/server/db";
import {
  buildCompletionPairs,
  completionPhotoUrl,
  missingCompletionPhotos,
  type ReportPhoto,
} from "@/lib/completion-report";
import PrintButton from "@/components/PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Completion report", robots: { index: false, follow: false } };

const printStyles = `
  .completion-report { background: #fff; color: #0a0b0d; padding: 24px; max-width: 960px; margin: 0 auto; }
  .completion-report header { background: #0a0b0d; color: #fff; padding: 16px 20px; display: flex; align-items: center; gap: 16px; }
  .completion-report header img { height: 56px; width: auto; }
  .completion-report h1 { font-size: 28px; margin: 0; text-transform: uppercase; color: #fff; }
  .completion-report .meta { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 8px 24px; margin: 16px 0; font-size: 14px; }
  .completion-report .meta strong { display: block; font-size: 11px; text-transform: uppercase; color: #555; }
  .completion-report .pair { border-top: 3px solid #ff5514; padding-top: 12px; margin-top: 16px; break-inside: avoid; }
  .completion-report .pair h2 { font-size: 16px; margin: 0 0 8px; text-transform: uppercase; }
  .completion-report .pair-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
  .completion-report .pair-grid figure { margin: 0; }
  .completion-report .pair-grid img { width: 100%; aspect-ratio: 4 / 3; object-fit: cover; display: block; }
  .completion-report figcaption { font-size: 12px; text-transform: uppercase; margin-top: 4px; font-weight: 700; }
  .completion-report .empty { aspect-ratio: 4 / 3; border: 1px dashed #999; display: grid; place-items: center; font-size: 12px; color: #666; }
  .completion-report .notes { margin-top: 16px; font-size: 14px; white-space: pre-wrap; }
  @media print {
    body * { visibility: hidden; }
    .completion-report, .completion-report * { visibility: visible; }
    .completion-report { position: absolute; left: 0; top: 0; width: 100%; padding: 12mm; box-shadow: none; }
    .no-print { display: none !important; }
    @page { margin: 10mm; }
  }
`;

export default async function CompletionReportPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user || !["owner", "admin", "manager"].includes(user.role)) redirect("/login");
  const { id } = await params;
  const job = await row("SELECT id,reference,customer_name,service,area,details FROM jobs WHERE id=? LIMIT 1", [id]);
  if (!job) notFound();

  const photoRows = await rows(
    "SELECT stage,pair_no,media_id FROM job_photos WHERE job_id=? AND pair_no IS NOT NULL ORDER BY pair_no",
    [id],
  );
  const photos: ReportPhoto[] = photoRows.map((photo) => ({
    stage: String(photo.stage),
    pair_no: photo.pair_no === null || photo.pair_no === undefined ? null : Number(photo.pair_no),
    media_id: String(photo.media_id),
  }));
  const pairs = buildCompletionPairs(photos);
  const missing = missingCompletionPhotos(photos);

  return (
    <main className="completion-report">
      <style dangerouslySetInnerHTML={{ __html: printStyles }} />
      <div className="no-print" style={{ display: "flex", gap: 8, justifyContent: "space-between", marginBottom: 12 }}>
        <Link href={"/admin/job-photos/" + encodeURIComponent(String(job.id))} style={{ textDecoration: "underline" }}>
          Back to job photos
        </Link>
        <PrintButton />
      </div>

      <header>
        <img src="/logo.png" alt="NextGen Solar" />
        <div>
          <p style={{ margin: 0, fontSize: 12, color: "#ff5514", textTransform: "uppercase" }}>Completion report</p>
          <h1>{String(job.reference)}</h1>
        </div>
      </header>

      <div className="meta">
        <div>
          <strong>Customer</strong>
          {String(job.customer_name || "-")}
        </div>
        <div>
          <strong>Service</strong>
          {String(job.service || "-")}
        </div>
        <div>
          <strong>Location</strong>
          {String(job.area || "-")}
        </div>
      </div>

      {job.details ? <p className="notes">{String(job.details)}</p> : null}

      {missing > 0 && (
        <p className="no-print" style={{ color: "#a33", fontWeight: 700 }}>
          {missing} of 6 photos still missing. Add them on the job photos page before printing.
        </p>
      )}

      {pairs.map((pair) => (
        <section className="pair" key={pair.pair}>
          <h2>Pair {pair.pair}</h2>
          <div className="pair-grid">
            <figure>
              {pair.before ? <img src={completionPhotoUrl(pair.before)} alt={`Before, pair ${pair.pair}`} /> : <div className="empty">Photo missing</div>}
              <figcaption>Before</figcaption>
            </figure>
            <figure>
              {pair.after ? <img src={completionPhotoUrl(pair.after)} alt={`After, pair ${pair.pair}`} /> : <div className="empty">Photo missing</div>}
              <figcaption>After</figcaption>
            </figure>
          </div>
        </section>
      ))}
    </main>
  );
}
