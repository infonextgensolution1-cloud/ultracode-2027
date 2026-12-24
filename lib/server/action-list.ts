import "server-only";
import { rows } from "@/lib/server/db";

const TODAY = "DATE(DATE_ADD(UTC_TIMESTAMP(),INTERVAL 2 HOUR))"; // South African date
const PAID = "(SELECT COALESCE(SUM(p.amount_cents),0) FROM invoice_payments p WHERE p.document_id=d.id)";

/** What needs attention on the dashboard, most urgent groups first. */
export async function actionList() {
  const [enquiries, followUps, accepted, invoices, jobs, completionReports] = await Promise.all([
    rows("SELECT id,customer_name,service,area,phone,email,created_at FROM enquiries WHERE status='New' ORDER BY created_at LIMIT 50"),
    // Sent quotations with no answer two days or more after the last customer link.
    rows(`SELECT d.id,d.reference,d.customer_name,d.amount_cents,c.primary_phone AS phone,c.primary_email AS email,
        DATEDIFF(UTC_DATE(),DATE(COALESCE((SELECT MAX(l.created_at) FROM quote_public_links l WHERE l.document_id=d.id),d.updated_at))) AS days
      FROM documents d LEFT JOIN customers c ON c.id=d.customer_id
      WHERE d.kind='Quotation' AND d.status='Sent' HAVING days>=2 ORDER BY days DESC LIMIT 50`),
    rows("SELECT id,reference,customer_name,amount_cents,status FROM documents WHERE kind='Invoice' AND status='Draft' ORDER BY created_at LIMIT 50"),
    rows(`SELECT d.id,d.reference,d.customer_name,d.due_date,c.primary_phone AS phone,c.primary_email AS email,
        d.amount_cents-${PAID} AS balance_cents,${PAID} AS paid_cents,(d.due_date IS NOT NULL AND d.due_date<${TODAY}) AS overdue
      FROM documents d LEFT JOIN customers c ON c.id=d.customer_id
      WHERE d.kind='Invoice' AND d.status IN ('Sent','Overdue') HAVING balance_cents>0 ORDER BY overdue DESC,d.due_date LIMIT 50`),
    rows(`SELECT j.id,j.reference,j.customer_name,j.service,j.area,j.status,'' AS title FROM jobs j
        WHERE j.status NOT IN ('Completed','Cancelled') AND DATE(DATE_ADD(j.scheduled_start,INTERVAL 2 HOUR))=${TODAY}
      UNION ALL SELECT s.id,'' AS reference,s.customer_name,s.service,s.area,s.status,s.title FROM schedules s
        WHERE s.status NOT IN ('Completed','Cancelled') AND DATE(DATE_ADD(s.scheduled_start,INTERVAL 2 HOUR))=${TODAY}`),
    // Completed jobs whose completion report still lacks one of its six photos (three before/after pairs).
    rows(`SELECT j.id,j.reference,j.customer_name,j.service,j.area,
        (SELECT COUNT(*) FROM job_photos jp WHERE jp.job_id=j.id AND jp.pair_no IS NOT NULL) AS report_photos
      FROM jobs j WHERE j.status='Completed'
      HAVING report_photos<6 ORDER BY j.updated_at DESC LIMIT 50`),
  ]);
  return { enquiries, followUps, draftInvoices: accepted, invoices, jobs, completionReports };
}
