import "server-only";
import { randomUUID } from "node:crypto";
import { execute, executeOn, row, rows, transaction } from "@/lib/server/db";
import { requestIpHash, type StaffUser } from "@/lib/server/auth";
import {
  CONTACT_CHANNELS, CONTACT_ROLES, CUSTOMER_TYPES, PROPERTY_TYPES, matchCustomers, optionalCount, pickFrom, type MatchCandidate,
} from "@/lib/customer-crm";

type Body = Record<string, unknown>;
type Row = Record<string, unknown>;

const json = (data: unknown, status = 200) =>
  Response.json(data, { status, headers: { "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff" } });
const text = (value: unknown, max = 2000) => (typeof value === "string" ? value.trim().slice(0, max) : "");
const s = (value: unknown) => (value === null || value === undefined ? "" : String(value));
const isId = (value: unknown) => /^[0-9a-f-]{36}$/i.test(s(value));
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

async function audit(user: StaffUser, request: Request, action: string, type: string, id: string, details: unknown = {}) {
  await execute(
    "INSERT INTO audit_logs (id,actor_id,action,entity_type,entity_id,details_json,ip_hash) VALUES (?,?,?,?,?,?,?)",
    [randomUUID(), user.id, action, type, id, JSON.stringify(details), requestIpHash(request)],
  );
}

/** Everything about one customer on one page. Owed counts sent and overdue invoices, less payments. */
export async function customerProfile(id: string) {
  const customer = await row("SELECT * FROM customers WHERE id=? LIMIT 1", [id]);
  if (!customer) return null;
  const [properties, contacts, enquiries, quotes, invoices, jobs] = await Promise.all([
    rows("SELECT * FROM properties WHERE customer_id=? ORDER BY archived, created_at", [id]),
    rows("SELECT * FROM customer_contacts WHERE customer_id=? ORDER BY is_primary DESC, created_at", [id]),
    rows("SELECT id,reference,service,area,status,property_id,next_step,next_step_at,created_at FROM enquiries WHERE customer_id=? ORDER BY created_at DESC LIMIT 100", [id]),
    rows("SELECT id,reference,status,amount_cents,issue_date FROM documents WHERE customer_id=? AND kind='Quotation' ORDER BY created_at DESC LIMIT 100", [id]),
    rows(`SELECT d.id,d.reference,d.status,d.amount_cents,d.issue_date,d.due_date,
            COALESCE((SELECT SUM(p.amount_cents) FROM invoice_payments p WHERE p.document_id=d.id),0) AS paid_cents
          FROM documents d WHERE d.customer_id=? AND d.kind='Invoice' ORDER BY d.created_at DESC LIMIT 100`, [id]),
    rows("SELECT id,reference,service,area,status,scheduled_start FROM jobs WHERE customer_id=? ORDER BY created_at DESC LIMIT 100", [id]),
  ]);
  const owedCents = invoices
    .filter(inv => ["Sent", "Overdue"].includes(s(inv.status)))
    .reduce((sum, inv) => sum + Math.max(0, Number(inv.amount_cents) - Number(inv.paid_cents)), 0);
  return { customer, properties, contacts, enquiries, quotes, invoices, jobs, owed_cents: owedCents };
}

async function updateDetails(id: string, input: Body, user: StaffUser, request: Request) {
  const name = text(input.display_name, 180);
  if (name.length < 2) throw new Error("Enter the customer's name.");
  const email = text(input.primary_email, 254).toLowerCase();
  if (email && !EMAIL.test(email)) throw new Error("Enter a valid email address.");
  const values = [
    name,
    pickFrom(CUSTOMER_TYPES, input.customer_type, "Individual"),
    text(input.primary_phone, 40),
    email,
    text(input.billing_address, 500),
    pickFrom(CONTACT_CHANNELS, input.preferred_channel, ""),
    text(input.notes, 8000),
    id,
  ];
  const result = await execute(
    "UPDATE customers SET display_name=?,customer_type=?,primary_phone=?,primary_email=?,billing_address=?,preferred_channel=?,notes=? WHERE id=?",
    values,
  );
  if (!result.affectedRows) return null;
  await audit(user, request, "update", "customer", id, { fields: "details" });
  return customerProfile(id);
}

function propertyValues(input: Body) {
  const label = text(input.label, 160);
  const address = text(input.address, 500);
  if (!label && !address) throw new Error("Enter a label or an address for the property.");
  return {
    label: label || address.slice(0, 160),
    address,
    suburb: text(input.suburb, 160),
    property_type: pickFrom(PROPERTY_TYPES, input.property_type, "House"),
    panel_count: optionalCount(input.panel_count, "the panel count", 10000),
    roof_type: text(input.roof_type, 80),
    storeys: optionalCount(input.storeys, "the number of storeys", 60),
    units: optionalCount(input.units, "the number of units", 10000),
    has_pool: input.has_pool === true || input.has_pool === 1 || input.has_pool === "1" ? 1 : 0,
    access_notes: text(input.access_notes, 4000),
  };
}

async function addProperty(customerId: string, input: Body, user: StaffUser, request: Request) {
  if (!await row("SELECT id FROM customers WHERE id=?", [customerId])) return null;
  const p = propertyValues(input);
  const id = randomUUID();
  await execute(
    `INSERT INTO properties (id,customer_id,label,address,suburb,property_type,panel_count,roof_type,storeys,units,has_pool,access_notes)
     VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`,
    [id, customerId, p.label, p.address, p.suburb, p.property_type, p.panel_count, p.roof_type, p.storeys, p.units, p.has_pool, p.access_notes],
  );
  await audit(user, request, "create", "property", id, { customer_id: customerId });
  return customerProfile(customerId);
}

async function updateProperty(customerId: string, propertyId: string, input: Body, user: StaffUser, request: Request) {
  // Archiving hides a property from pickers but keeps it on old enquiries, quotes and jobs.
  if (Object.keys(input).length === 1 && "archived" in input) {
    const result = await execute("UPDATE properties SET archived=? WHERE id=? AND customer_id=?", [input.archived ? 1 : 0, propertyId, customerId]);
    if (!result.affectedRows) return null;
    await audit(user, request, input.archived ? "archive" : "restore", "property", propertyId);
    return customerProfile(customerId);
  }
  const p = propertyValues(input);
  const result = await execute(
    `UPDATE properties SET label=?,address=?,suburb=?,property_type=?,panel_count=?,roof_type=?,storeys=?,units=?,has_pool=?,access_notes=?
     WHERE id=? AND customer_id=?`,
    [p.label, p.address, p.suburb, p.property_type, p.panel_count, p.roof_type, p.storeys, p.units, p.has_pool, p.access_notes, propertyId, customerId],
  );
  if (!result.affectedRows) return null;
  await audit(user, request, "update", "property", propertyId);
  return customerProfile(customerId);
}

function contactValues(input: Body) {
  const name = text(input.name, 160);
  if (name.length < 2) throw new Error("Enter the contact's name.");
  const phone = text(input.phone, 40);
  const email = text(input.email, 254).toLowerCase();
  if (!phone && !email) throw new Error("Enter a phone number or email address for the contact.");
  if (email && !EMAIL.test(email)) throw new Error("Enter a valid email address.");
  return { name, role: pickFrom(CONTACT_ROLES, input.role, "Other"), phone, email, is_primary: input.is_primary ? 1 : 0 };
}

async function saveContact(customerId: string, contactId: string | null, input: Body, user: StaffUser, request: Request) {
  if (!await row("SELECT id FROM customers WHERE id=?", [customerId])) return null;
  const c = contactValues(input);
  const id = contactId ?? randomUUID();
  const saved = await transaction(async connection => {
    if (c.is_primary) await executeOn(connection, "UPDATE customer_contacts SET is_primary=0 WHERE customer_id=?", [customerId]);
    if (contactId) {
      const [result] = await executeOn(connection,
        "UPDATE customer_contacts SET name=?,role=?,phone=?,email=?,is_primary=? WHERE id=? AND customer_id=?",
        [c.name, c.role, c.phone, c.email, c.is_primary, contactId, customerId]);
      return result.affectedRows > 0;
    }
    await executeOn(connection,
      "INSERT INTO customer_contacts (id,customer_id,name,role,phone,email,is_primary) VALUES (?,?,?,?,?,?,?)",
      [id, customerId, c.name, c.role, c.phone, c.email, c.is_primary]);
    return true;
  });
  if (!saved) return null;
  await audit(user, request, contactId ? "update" : "create", "customer_contact", id, { customer_id: customerId });
  return customerProfile(customerId);
}

async function removeContact(customerId: string, contactId: string, user: StaffUser, request: Request) {
  const result = await execute("DELETE FROM customer_contacts WHERE id=? AND customer_id=?", [contactId, customerId]);
  if (!result.affectedRows) return null;
  await audit(user, request, "delete", "customer_contact", contactId, { customer_id: customerId });
  return customerProfile(customerId);
}

/** Customers that look like the person on an enquiry, for you to confirm. Nothing is linked here. */
export async function enquiryMatches(enquiryId: string) {
  const enquiry = await row("SELECT id,customer_id,phone,email,property_id FROM enquiries WHERE id=?", [enquiryId]);
  if (!enquiry) return null;
  const digits = s(enquiry.phone).replace(/\D/g, "");
  const tail = digits.length >= 9 ? digits.slice(-9) : "";
  const email = s(enquiry.email).trim().toLowerCase();
  let matches: ReturnType<typeof matchCustomers> = [];
  if (tail || email) {
    // A wide first pass in SQL (last nine digits, or the email), then the exact rule in code.
    const candidates = await rows(`
      SELECT c.id,c.display_name,c.primary_phone,c.primary_email,
        GROUP_CONCAT(DISTINCT cc.phone SEPARATOR '|') AS contact_phones,
        GROUP_CONCAT(DISTINCT cc.email SEPARATOR '|') AS contact_emails
      FROM customers c LEFT JOIN customer_contacts cc ON cc.customer_id=c.id
      WHERE (? <> '' AND (REPLACE(REPLACE(REPLACE(REPLACE(c.primary_phone,' ',''),'-',''),'+',''),'(','') LIKE CONCAT('%',?)
                          OR REPLACE(REPLACE(REPLACE(REPLACE(cc.phone,' ',''),'-',''),'+',''),'(','') LIKE CONCAT('%',?)))
         OR (? <> '' AND (LOWER(c.primary_email)=? OR LOWER(cc.email)=?))
      GROUP BY c.id LIMIT 20`, [tail, tail, tail, email, email, email]);
    matches = matchCustomers(enquiry.phone, enquiry.email, candidates as unknown as MatchCandidate[])
      .filter(m => m.id !== s(enquiry.customer_id));
  }
  const properties = enquiry.customer_id
    ? await rows("SELECT id,label,address,suburb,property_type FROM properties WHERE customer_id=? AND archived=0 ORDER BY created_at", [enquiry.customer_id])
    : [];
  return { matches, properties, customer_id: enquiry.customer_id ?? null, property_id: enquiry.property_id ?? null };
}

/** Links an enquiry to a customer you chose, or to a new customer made from the enquiry. */
async function linkCustomer(enquiryId: string, input: Body, user: StaffUser, request: Request) {
  const createNew = input.create_new === true;
  const chosen = s(input.customer_id);
  if (!createNew && !isId(chosen)) throw new Error("Choose a customer to link, or create a new one.");
  const linked = await transaction(async connection => {
    const [found] = await executeOn(connection, "SELECT * FROM enquiries WHERE id=? FOR UPDATE", [enquiryId]);
    const enquiry = (found as Row[])[0];
    if (!enquiry) return null;
    let customerId = chosen;
    let newPropertyId: string | null = null;
    if (createNew) {
      customerId = randomUUID();
      await executeOn(connection,
        "INSERT INTO customers (id,display_name,customer_type,primary_phone,primary_email,first_source) VALUES (?,?,'Individual',?,?,?)",
        [customerId, s(enquiry.customer_name).slice(0, 180) || "Customer", s(enquiry.phone).slice(0, 40), s(enquiry.email).slice(0, 254), s(enquiry.source).slice(0, 80)]);
      if (s(enquiry.area).trim()) {
        newPropertyId = randomUUID();
        await executeOn(connection, "INSERT INTO properties (id,customer_id,label,suburb) VALUES (?,?,?,?)",
          [newPropertyId, customerId, s(enquiry.area).slice(0, 160), s(enquiry.area).slice(0, 160)]);
      }
    } else {
      const [customers] = await executeOn(connection, "SELECT id FROM customers WHERE id=?", [customerId]);
      if (!(customers as Row[])[0]) throw new Error("That customer record no longer exists.");
    }
    // A property belongs to one customer, so a change of customer clears it.
    // A new customer's first property is this enquiry's site.
    await executeOn(connection, "UPDATE enquiries SET property_id=IF(customer_id=?,property_id,?),customer_id=? WHERE id=?", [customerId, newPropertyId, customerId, enquiryId]);
    return customerId;
  });
  if (!linked) return null;
  await audit(user, request, "link_customer", "enquiry", enquiryId, { customer_id: linked, created: createNew });
  return enquiryMatches(enquiryId);
}

async function setEnquiryProperty(enquiryId: string, input: Body, user: StaffUser, request: Request) {
  const propertyId = input.property_id ? s(input.property_id) : null;
  const enquiry = await row("SELECT customer_id FROM enquiries WHERE id=?", [enquiryId]);
  if (!enquiry) return null;
  if (propertyId) {
    if (!isId(propertyId)) throw new Error("Choose one of the customer's properties.");
    const property = await row("SELECT id FROM properties WHERE id=? AND customer_id=?", [propertyId, s(enquiry.customer_id)]);
    if (!property) throw new Error("That property belongs to another customer.");
  }
  await execute("UPDATE enquiries SET property_id=? WHERE id=?", [propertyId, enquiryId]);
  await audit(user, request, "set_property", "enquiry", enquiryId, { property_id: propertyId });
  return enquiryMatches(enquiryId);
}

/** Customer profile, property, contact and enquiry-matching endpoints. Returns null for anything it does not handle. */
export async function handleCustomerCrm(request: Request, method: string, path: string[], input: Body, user: StaffUser): Promise<Response | null> {
  const [resource, id, action, extraId] = path;
  if (!id || !isId(id)) return null;
  let result: unknown = undefined;
  if (resource === "customers") {
    if (action === "profile" && !extraId && method === "GET") result = await customerProfile(id);
    else if (action === "details" && !extraId && method === "PATCH") result = await updateDetails(id, input, user, request);
    else if (action === "properties" && !extraId && method === "POST") result = await addProperty(id, input, user, request);
    else if (action === "properties" && isId(extraId) && method === "PATCH") result = await updateProperty(id, extraId, input, user, request);
    else if (action === "contacts" && !extraId && method === "POST") result = await saveContact(id, null, input, user, request);
    else if (action === "contacts" && isId(extraId) && method === "PATCH") result = await saveContact(id, extraId, input, user, request);
    else if (action === "contacts" && isId(extraId) && method === "DELETE") result = await removeContact(id, extraId, user, request);
    else return null;
  } else if (resource === "enquiries") {
    if (action === "matches" && !extraId && method === "GET") result = await enquiryMatches(id);
    else if (action === "link-customer" && !extraId && method === "POST") result = await linkCustomer(id, input, user, request);
    else if (action === "property" && !extraId && method === "PATCH") result = await setEnquiryProperty(id, input, user, request);
    else return null;
  } else return null;
  return result ? json(result, method === "POST" ? 201 : 200) : json({ error: "Record not found." }, 404);
}
