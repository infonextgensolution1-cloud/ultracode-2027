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
  console.log("NextGen Solar HostAfrica database schema applied.");
} finally {
  await connection.end();
}
