import "server-only";
import type { PoolConnection } from "mysql2/promise";
import { executeOn } from "@/lib/server/db";
import { quoteReference } from "@/lib/naming";

/** Reserves the next shared job number inside the caller's transaction, skipping any already used by an imported document. */
export async function nextQuoteReference(connection: PoolConnection): Promise<string> {
  const year = new Intl.DateTimeFormat("en-ZA", { timeZone: "Africa/Johannesburg", year: "numeric" }).format(new Date()).slice(-2);
  for (;;) {
    const [result] = await executeOn(connection, "UPDATE number_sequences SET value=LAST_INSERT_ID(value+1) WHERE name='job'");
    if (!result.affectedRows) throw new Error("Job numbering is not set up. Run npm run db:migrate.");
    const n = Number(result.insertId);
    const [used] = await executeOn(connection, "SELECT 1 FROM documents WHERE reference IN (?,?,?,?) LIMIT 1",
      [quoteReference(year, n), `NGMS-INV-${year}-${n}`, `NGMS-INV-${year}-${n}-DEP`, `NGMS-INV-${year}-${n}-FINAL`]);
    if (!(used as unknown[]).length) return quoteReference(year, n);
  }
}
