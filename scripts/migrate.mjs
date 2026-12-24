import { readFile } from "node:fs/promises";
import mysql from "mysql2/promise";

const required = ["DB_HOST", "DB_USER", "DB_PASSWORD", "DB_NAME"];
for (const key of required) {
  if (!process.env[key]) {
    console.error(`Missing ${key}. Configure the dedicated HostAfrica database environment first.`);
    process.exit(1);
  }
}

const connection = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT || 3306),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  database: process.env.DB_NAME,
  multipleStatements: false,
  charset: "utf8mb4",
});

try {
  const sql = await readFile(new URL("../database/schema.sql", import.meta.url), "utf8");
  const withoutComments = sql
    .split(/\r?\n/)
    .filter(line => !line.trimStart().startsWith("--"))
    .join("\n");
  const statements = withoutComments
    .split(";")
    .map(part => part.trim())
    .filter(Boolean);
  for (const statement of statements) {
    await connection.query(statement);
  }
  // Changes to existing tables. Each step checks first, so re-running is safe.
  const exists = async (sql, values) => (await connection.query(sql, values))[0].length > 0;
  const column = (table, name) => exists("SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name=? AND column_name=?", [table, name]);
  const index = (table, name) => exists("SELECT 1 FROM information_schema.statistics WHERE table_schema=DATABASE() AND table_name=? AND index_name=?", [table, name]);
  // A quotation can now have a deposit invoice and a balance invoice.
  if (!await column("documents", "invoice_stage")) {
    await connection.query("ALTER TABLE documents ADD COLUMN invoice_stage VARCHAR(10) NOT NULL DEFAULT 'full'");
  }
  if (!await index("documents", "uq_document_source_stage")) {
    await connection.query("ALTER TABLE documents ADD UNIQUE KEY uq_document_source_stage (kind,source_document_id,invoice_stage)");
  }
  if (await index("documents", "uq_document_source_kind")) {
    await connection.query("ALTER TABLE documents DROP INDEX uq_document_source_kind");
  }
  // A quotation link no longer needs an originating enquiry.
  if (await exists("SELECT 1 FROM information_schema.columns WHERE table_schema=DATABASE() AND table_name='quote_public_links' AND column_name='enquiry_id' AND is_nullable='NO'", [])) {
    await connection.query("ALTER TABLE quote_public_links MODIFY enquiry_id CHAR(36) NULL");
  }
  // Allow campaign attribution tags (e.g. facebook:01-solar-panel-cleaning) in enquiries.source.
  if (await column("enquiries", "source")) {
    await connection.query("ALTER TABLE enquiries MODIFY source VARCHAR(80) NOT NULL DEFAULT 'website'");
  }
  // Enquiries CRM, phase 1: next step, lost reason and the customer's last message time.
  const enquiryColumns = [
    ["next_step", "ALTER TABLE enquiries ADD COLUMN next_step VARCHAR(200) NOT NULL DEFAULT ''"],
    ["next_step_at", "ALTER TABLE enquiries ADD COLUMN next_step_at DATETIME NULL"],
    ["lost_reason", "ALTER TABLE enquiries ADD COLUMN lost_reason VARCHAR(80) NOT NULL DEFAULT ''"],
    ["last_customer_message_at", "ALTER TABLE enquiries ADD COLUMN last_customer_message_at DATETIME NULL"],
  ];
  for (const [name, statement] of enquiryColumns) {
    if (!await column("enquiries", name)) await connection.query(statement);
  }
  if (!await index("enquiries", "idx_enquiries_next_step")) {
    await connection.query("ALTER TABLE enquiries ADD KEY idx_enquiries_next_step (status,next_step_at)");
  }
  // Completion report: numbered before/after pairs (1 to 3) on a job's photos. NULL means a loose job photo.
  if (!await column("job_photos", "pair_no")) await connection.query("ALTER TABLE job_photos ADD COLUMN pair_no TINYINT NULL");
  // Seven pipeline stages: the old names Converted and Closed become Won and Lost.
  await connection.query("UPDATE enquiries SET status='Won' WHERE status='Converted'");
  await connection.query("UPDATE enquiries SET status='Lost' WHERE status='Closed'");
  // Enquiries already past New were answered before the timeline existed. Give each one a starting
  // entry so they do not all show as "Waiting on you" on day one. Runs once: it skips any enquiry
  // that already has an entry of yours on its timeline.
  await connection.query(`INSERT INTO enquiry_activity (id,enquiry_id,kind,body,created_at)
    SELECT UUID(), e.id, 'stage_change', CONCAT('Already ', e.status, ' when the timeline started'), GREATEST(e.created_at, e.updated_at)
    FROM enquiries e
    WHERE e.status IN ('Contacted','Site visit','Quoted','On hold')
      AND NOT EXISTS (SELECT 1 FROM enquiry_activity a WHERE a.enquiry_id=e.id
        AND a.kind IN ('call','whatsapp_out','email','stage_change','quote_sent'))`);
  console.log("NextGen Solar HostAfrica database schema applied.");
} finally {
  await connection.end();
}
