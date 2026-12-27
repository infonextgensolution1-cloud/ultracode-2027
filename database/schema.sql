-- NGMS HostAfrica / MySQL schema. Run only against the dedicated nextgen staging database.
CREATE TABLE IF NOT EXISTS schema_migrations (
  version VARCHAR(80) NOT NULL PRIMARY KEY,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS staff_users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(160) NOT NULL,
  email VARCHAR(254) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role ENUM('owner','admin','manager','staff') NOT NULL DEFAULT 'staff',
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_staff_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS staff_sessions (
  id CHAR(48) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  user_agent VARCHAR(255) NOT NULL DEFAULT '',
  ip_hash CHAR(64) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_staff_sessions_user (user_id,expires_at),
  CONSTRAINT fk_staff_sessions_user FOREIGN KEY (user_id) REFERENCES staff_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS setup_state (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  completed_at DATETIME NULL,
  completed_by CHAR(36) NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO setup_state (id,completed_at,completed_by) VALUES (1,NULL,NULL);

CREATE TABLE IF NOT EXISTS customers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  display_name VARCHAR(180) NOT NULL,
  customer_type VARCHAR(40) NOT NULL DEFAULT 'Individual',
  primary_phone VARCHAR(40) NOT NULL DEFAULT '',
  primary_email VARCHAR(254) NOT NULL DEFAULT '',
  service_address VARCHAR(500) NOT NULL DEFAULT '',
  billing_address VARCHAR(500) NOT NULL DEFAULT '',
  notes TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_customers_name (display_name),
  KEY idx_customers_email (primary_email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS enquiries (
  id CHAR(36) NOT NULL PRIMARY KEY,
  reference VARCHAR(40) NOT NULL,
  customer_id CHAR(36) NULL,
  customer_name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(254) NOT NULL DEFAULT '',
  service VARCHAR(180) NOT NULL,
  area VARCHAR(180) NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'New',
  submission_key VARCHAR(80) NULL,
  preferred_date DATE NULL,
  source VARCHAR(40) NOT NULL DEFAULT 'website',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_enquiry_reference (reference),
  UNIQUE KEY uq_enquiry_submission (submission_key),
  KEY idx_enquiries_status_created (status,created_at),
  KEY idx_enquiries_customer (customer_id),
  CONSTRAINT fk_enquiries_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS jobs (
  id CHAR(36) NOT NULL PRIMARY KEY,
  reference VARCHAR(40) NOT NULL,
  customer_id CHAR(36) NULL,
  source_document_id CHAR(36) NULL,
  customer_name VARCHAR(180) NOT NULL,
  service VARCHAR(180) NOT NULL,
  area VARCHAR(180) NOT NULL DEFAULT '',
  details TEXT NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'New',
  scheduled_start DATETIME NULL,
  scheduled_end DATETIME NULL,
  assigned_to VARCHAR(180) NOT NULL DEFAULT '',
  labour_cost_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  material_cost_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_job_reference (reference),
  KEY idx_jobs_status_schedule (status,scheduled_start),
  KEY idx_jobs_customer (customer_id),
  CONSTRAINT fk_jobs_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS documents (
  id CHAR(36) NOT NULL PRIMARY KEY,
  reference VARCHAR(40) NOT NULL,
  customer_id CHAR(36) NULL,
  customer_name VARCHAR(180) NOT NULL,
  kind ENUM('Quotation','Invoice') NOT NULL,
  amount_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  subtotal_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  discount_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  vat_enabled TINYINT(1) NOT NULL DEFAULT 0,
  vat_rate_basis_points INT UNSIGNED NOT NULL DEFAULT 1500,
  vat_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'Draft',
  issue_date DATE NOT NULL,
  due_date DATE NULL,
  notes TEXT NULL,
  source_document_id CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_document_reference (reference),
  UNIQUE KEY uq_document_source_kind (kind,source_document_id),
  KEY idx_documents_kind_status (kind,status,created_at),
  KEY idx_documents_customer (customer_id),
  KEY idx_documents_source (source_document_id),
  CONSTRAINT fk_documents_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_documents_source FOREIGN KEY (source_document_id) REFERENCES documents(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS document_lines (
  id CHAR(36) NOT NULL PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  description VARCHAR(500) NOT NULL,
  quantity DECIMAL(12,3) NOT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT 'item',
  unit_price_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  line_total_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  KEY idx_document_lines_document (document_id,sort_order),
  CONSTRAINT fk_document_lines_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS invoice_payments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  amount_cents BIGINT UNSIGNED NOT NULL,
  method VARCHAR(30) NOT NULL,
  paid_at DATETIME NOT NULL,
  reference VARCHAR(160) NOT NULL DEFAULT '',
  notes TEXT NULL,
  recorded_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_invoice_payments_document (document_id,paid_at),
  CONSTRAINT fk_invoice_payments_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
  CONSTRAINT fk_invoice_payments_user FOREIGN KEY (recorded_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS schedules (
  id CHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  customer_id CHAR(36) NULL,
  customer_name VARCHAR(180) NOT NULL DEFAULT '',
  service VARCHAR(180) NOT NULL DEFAULT '',
  area VARCHAR(180) NOT NULL DEFAULT '',
  assigned_to VARCHAR(180) NOT NULL DEFAULT '',
  scheduled_start DATETIME NOT NULL,
  scheduled_end DATETIME NOT NULL,
  notes TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Scheduled',
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_schedules_start (scheduled_start,status),
  CONSTRAINT fk_schedules_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_schedules_user FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS calendar_feeds (
  user_id CHAR(36) NOT NULL PRIMARY KEY,
  token_hash CHAR(64) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_calendar_token (token_hash),
  CONSTRAINT fk_calendar_feed_user FOREIGN KEY (user_id) REFERENCES staff_users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS media_assets (
  id CHAR(36) NOT NULL PRIMARY KEY,
  object_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(240) NOT NULL,
  content_type VARCHAR(120) NOT NULL,
  size_bytes BIGINT UNSIGNED NOT NULL,
  category VARCHAR(80) NOT NULL DEFAULT 'Uncategorised',
  alt_text VARCHAR(500) NOT NULL DEFAULT '',
  tags_json TEXT NOT NULL,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  uploaded_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_media_object (object_name),
  KEY idx_media_category (category,created_at),
  KEY idx_media_published (is_published,category),
  CONSTRAINT fk_media_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS job_photos (
  id CHAR(36) NOT NULL PRIMARY KEY,
  job_id CHAR(36) NOT NULL,
  media_id CHAR(36) NOT NULL,
  stage VARCHAR(10) NOT NULL,
  pair_no TINYINT NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_job_photo_media (media_id),
  KEY idx_job_photos_job (job_id,stage,created_at),
  CONSTRAINT fk_job_photos_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE CASCADE,
  CONSTRAINT fk_job_photos_media FOREIGN KEY (media_id) REFERENCES media_assets(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS projects (
  id CHAR(36) NOT NULL PRIMARY KEY,
  title VARCHAR(180) NOT NULL,
  service VARCHAR(180) NOT NULL,
  location VARCHAR(180) NOT NULL DEFAULT '',
  description TEXT NULL,
  completed_at DATE NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Draft',
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_projects_status_date (status,completed_at),
  CONSTRAINT fk_projects_user FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS project_photos (
  id CHAR(36) NOT NULL PRIMARY KEY,
  project_id CHAR(36) NOT NULL,
  media_id CHAR(36) NOT NULL,
  stage ENUM('before','after','general') NOT NULL DEFAULT 'general',
  sort_order INT NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_project_photos_project (project_id,stage,sort_order),
  CONSTRAINT fk_project_photos_project FOREIGN KEY (project_id) REFERENCES projects(id) ON DELETE CASCADE,
  CONSTRAINT fk_project_photos_media FOREIGN KEY (media_id) REFERENCES media_assets(id) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS site_content (
  content_key VARCHAR(100) NOT NULL PRIMARY KEY,
  content_json LONGTEXT NOT NULL,
  updated_by CHAR(36) NULL,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_site_content_user FOREIGN KEY (updated_by) REFERENCES staff_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS publication_requests (
  id CHAR(36) NOT NULL PRIMARY KEY,
  module_key VARCHAR(80) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Pending',
  requested_by CHAR(36) NOT NULL,
  reviewed_by CHAR(36) NULL,
  review_note TEXT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at DATETIME NULL,
  KEY idx_publication_requests_status (status,created_at),
  CONSTRAINT fk_publication_requester FOREIGN KEY (requested_by) REFERENCES staff_users(id),
  CONSTRAINT fk_publication_reviewer FOREIGN KEY (reviewed_by) REFERENCES staff_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS publication_versions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  module_key VARCHAR(80) NOT NULL,
  slug VARCHAR(120) NOT NULL,
  content_json LONGTEXT NOT NULL,
  content_hash CHAR(64) NOT NULL,
  published_by CHAR(36) NOT NULL,
  published_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_publication_module (module_key,published_at),
  CONSTRAINT fk_publication_user FOREIGN KEY (published_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS publication_audit (
  id CHAR(36) NOT NULL PRIMARY KEY,
  module_key VARCHAR(80) NOT NULL,
  request_id CHAR(36) NULL,
  publication_id CHAR(36) NULL,
  action VARCHAR(40) NOT NULL,
  actor CHAR(36) NOT NULL,
  details_json LONGTEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_publication_audit_module (module_key,created_at),
  CONSTRAINT fk_publication_audit_user FOREIGN KEY (actor) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS quote_public_links (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  enquiry_id CHAR(36) NOT NULL,
  customer_id CHAR(36) NOT NULL,
  decision VARCHAR(20) NULL,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  job_id CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_quote_link_document (document_id),
  CONSTRAINT fk_quote_link_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE,
  CONSTRAINT fk_quote_link_enquiry FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
  CONSTRAINT fk_quote_link_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  CONSTRAINT fk_quote_link_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS audit_logs (
  id CHAR(36) NOT NULL PRIMARY KEY,
  actor_id CHAR(36) NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id VARCHAR(80) NOT NULL,
  details_json LONGTEXT NOT NULL,
  ip_hash CHAR(64) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_audit_entity (entity_type,entity_id,created_at),
  KEY idx_audit_created (created_at),
  CONSTRAINT fk_audit_actor FOREIGN KEY (actor_id) REFERENCES staff_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS public_intake_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  ip_hash CHAR(64) NOT NULL,
  attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_public_intake_rate (ip_hash,attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS login_attempts (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  email_hash CHAR(64) NOT NULL,
  ip_hash CHAR(64) NOT NULL,
  attempted_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_login_attempts (email_hash,ip_hash,attempted_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('001_hostafrica_core');

-- Operations Manager extensions: suppliers, inventory, purchases, expenses,
-- staff, subcontractors, wages and recurring maintenance plans.

CREATE TABLE IF NOT EXISTS suppliers (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  contact_name VARCHAR(160) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(254) NOT NULL DEFAULT '',
  category VARCHAR(100) NOT NULL DEFAULT '',
  address VARCHAR(500) NOT NULL DEFAULT '',
  notes TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_suppliers_name (name),
  KEY idx_suppliers_status (status),
  CONSTRAINT fk_suppliers_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS materials (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(180) NOT NULL,
  sku VARCHAR(100) NOT NULL DEFAULT '',
  category VARCHAR(100) NOT NULL DEFAULT '',
  unit VARCHAR(40) NOT NULL DEFAULT 'unit',
  quantity DECIMAL(14,3) NOT NULL DEFAULT 0,
  minimum_quantity DECIMAL(14,3) NOT NULL DEFAULT 0,
  unit_cost_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  supplier_id CHAR(36) NULL,
  notes TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'In stock',
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_materials_name (name),
  KEY idx_materials_status (status),
  KEY idx_materials_supplier (supplier_id),
  CONSTRAINT fk_materials_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
  CONSTRAINT fk_materials_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS purchase_records (
  id CHAR(36) NOT NULL PRIMARY KEY,
  supplier_id CHAR(36) NULL,
  material_id CHAR(36) NULL,
  invoice_reference VARCHAR(120) NOT NULL DEFAULT '',
  description VARCHAR(500) NOT NULL,
  quantity DECIMAL(14,3) NOT NULL DEFAULT 1,
  unit_cost_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  total_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  purchased_at DATE NOT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Recorded',
  notes TEXT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_purchase_date (purchased_at,status),
  KEY idx_purchase_supplier (supplier_id),
  CONSTRAINT fk_purchase_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
  CONSTRAINT fk_purchase_material FOREIGN KEY (material_id) REFERENCES materials(id) ON DELETE SET NULL,
  CONSTRAINT fk_purchase_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS expenses (
  id CHAR(36) NOT NULL PRIMARY KEY,
  expense_date DATE NOT NULL,
  category VARCHAR(100) NOT NULL DEFAULT 'General',
  description VARCHAR(500) NOT NULL,
  amount_cents BIGINT UNSIGNED NOT NULL,
  job_id CHAR(36) NULL,
  supplier_id CHAR(36) NULL,
  invoice_reference VARCHAR(120) NOT NULL DEFAULT '',
  status VARCHAR(30) NOT NULL DEFAULT 'Pending',
  notes TEXT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_expenses_date_status (expense_date,status),
  KEY idx_expenses_job (job_id),
  KEY idx_expenses_supplier (supplier_id),
  CONSTRAINT fk_expenses_job FOREIGN KEY (job_id) REFERENCES jobs(id) ON DELETE SET NULL,
  CONSTRAINT fk_expenses_supplier FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE SET NULL,
  CONSTRAINT fk_expenses_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS staff_profiles (
  id CHAR(36) NOT NULL PRIMARY KEY,
  staff_user_id CHAR(36) NULL,
  full_name VARCHAR(180) NOT NULL,
  phone VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(254) NOT NULL DEFAULT '',
  position VARCHAR(120) NOT NULL DEFAULT '',
  employment_type VARCHAR(40) NOT NULL DEFAULT 'Employee',
  hourly_rate_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'Active',
  notes TEXT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_staff_profile_user (staff_user_id),
  KEY idx_staff_profiles_name (full_name),
  KEY idx_staff_profiles_status (status),
  CONSTRAINT fk_staff_profile_user FOREIGN KEY (staff_user_id) REFERENCES staff_users(id) ON DELETE SET NULL,
  CONSTRAINT fk_staff_profile_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS subcontractors (
  id CHAR(36) NOT NULL PRIMARY KEY,
  company_name VARCHAR(180) NOT NULL,
  contact_name VARCHAR(160) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(254) NOT NULL DEFAULT '',
  service VARCHAR(180) NOT NULL DEFAULT '',
  compliance_notes TEXT NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Pending approval',
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_subcontractors_company (company_name),
  KEY idx_subcontractors_status (status),
  CONSTRAINT fk_subcontractors_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS wage_records (
  id CHAR(36) NOT NULL PRIMARY KEY,
  staff_profile_id CHAR(36) NOT NULL,
  period_start DATE NOT NULL,
  period_end DATE NOT NULL,
  hours_worked DECIMAL(10,2) NOT NULL DEFAULT 0,
  rate_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  overtime_hours DECIMAL(10,2) NOT NULL DEFAULT 0,
  overtime_rate_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  holiday_hours DECIMAL(10,2) NOT NULL DEFAULT 0,
  holiday_rate_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  gross_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  uif_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  paye_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  advance_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  other_deductions_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  deductions_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  net_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'Draft',
  notes TEXT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_wages_period (period_start,period_end,status),
  CONSTRAINT fk_wages_staff_profile FOREIGN KEY (staff_profile_id) REFERENCES staff_profiles(id),
  CONSTRAINT fk_wages_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS maintenance_plans (
  id CHAR(36) NOT NULL PRIMARY KEY,
  customer_id CHAR(36) NULL,
  customer_name VARCHAR(180) NOT NULL,
  service VARCHAR(180) NOT NULL,
  property_area VARCHAR(180) NOT NULL DEFAULT '',
  frequency VARCHAR(40) NOT NULL,
  start_date DATE NULL,
  next_due_date DATE NULL,
  amount_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'Draft',
  notes TEXT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_maintenance_due (status,next_due_date),
  KEY idx_maintenance_customer (customer_id),
  CONSTRAINT fk_maintenance_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_maintenance_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS maintenance_visits (
  id CHAR(36) NOT NULL PRIMARY KEY,
  plan_id CHAR(36) NOT NULL,
  scheduled_date DATE NOT NULL,
  completed_at DATETIME NULL,
  status VARCHAR(30) NOT NULL DEFAULT 'Scheduled',
  notes TEXT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_maintenance_visits_date (scheduled_date,status),
  CONSTRAINT fk_maintenance_visit_plan FOREIGN KEY (plan_id) REFERENCES maintenance_plans(id) ON DELETE CASCADE,
  CONSTRAINT fk_maintenance_visit_created_by FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('002_hostafrica_operations');


CREATE TABLE IF NOT EXISTS homepage_slides (
  id CHAR(36) NOT NULL PRIMARY KEY,
  media_id CHAR(36) NOT NULL,
  eyebrow VARCHAR(120) NOT NULL DEFAULT '',
  title VARCHAR(220) NOT NULL,
  description VARCHAR(600) NOT NULL DEFAULT '',
  button_label VARCHAR(80) NOT NULL DEFAULT 'Get a quote',
  button_url VARCHAR(500) NOT NULL DEFAULT '/quote',
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 0,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_homepage_slides_active_order (is_active,sort_order),
  CONSTRAINT fk_homepage_slide_media FOREIGN KEY (media_id) REFERENCES media_assets(id),
  CONSTRAINT fk_homepage_slide_user FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('003_hostafrica_homepage_slides');

CREATE TABLE IF NOT EXISTS customer_portal_links (
  token_hash CHAR(64) NOT NULL PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_customer_portal_customer (customer_id,expires_at),
  CONSTRAINT fk_customer_portal_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  CONSTRAINT fk_customer_portal_creator FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('004_hostafrica_customer_portal');

-- Price list, service materials and insurance claims.
CREATE TABLE IF NOT EXISTS price_items (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(100) NOT NULL,
  service VARCHAR(100) NOT NULL,
  name VARCHAR(220) NOT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT 'item',
  rate_low_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  rate_high_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  min_quantity DECIMAL(12,3) NOT NULL DEFAULT 0,
  note VARCHAR(300) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_price_item_code (code),
  KEY idx_price_items_service (service,sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS service_materials (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(100) NOT NULL,
  service VARCHAR(100) NOT NULL,
  name VARCHAR(220) NOT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT 'each',
  unit_cost_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  note VARCHAR(300) NOT NULL DEFAULT '',
  sort_order INT NOT NULL DEFAULT 0,
  is_active TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_service_material_code (code),
  KEY idx_service_materials_service (service,sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS document_materials (
  id CHAR(36) NOT NULL PRIMARY KEY,
  document_id CHAR(36) NOT NULL,
  name VARCHAR(220) NOT NULL,
  unit VARCHAR(40) NOT NULL DEFAULT 'each',
  quantity DECIMAL(12,3) NOT NULL,
  unit_cost_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  KEY idx_document_materials_document (document_id,sort_order),
  CONSTRAINT fk_document_materials_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS insurance_claims (
  id CHAR(36) NOT NULL PRIMARY KEY,
  reference VARCHAR(40) NOT NULL,
  customer_id CHAR(36) NULL,
  customer_name VARCHAR(180) NOT NULL,
  property_address VARCHAR(500) NOT NULL DEFAULT '',
  insurer VARCHAR(180) NOT NULL,
  policy_number VARCHAR(100) NOT NULL DEFAULT '',
  claim_number VARCHAR(100) NOT NULL DEFAULT '',
  assessor_name VARCHAR(180) NOT NULL DEFAULT '',
  assessor_phone VARCHAR(40) NOT NULL DEFAULT '',
  assessor_email VARCHAR(254) NOT NULL DEFAULT '',
  incident_date DATE NULL,
  assessment_date DATE NULL,
  damage_type VARCHAR(80) NOT NULL DEFAULT 'Other',
  damage_description TEXT NULL,
  cause_findings TEXT NULL,
  excess_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  approved_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  status VARCHAR(30) NOT NULL DEFAULT 'New',
  quote_document_id CHAR(36) NULL,
  notes TEXT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  UNIQUE KEY uq_claim_reference (reference),
  KEY idx_claims_status (status,created_at),
  KEY idx_claims_quote (quote_document_id),
  CONSTRAINT fk_claim_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE SET NULL,
  CONSTRAINT fk_claim_quote FOREIGN KEY (quote_document_id) REFERENCES documents(id) ON DELETE SET NULL,
  CONSTRAINT fk_claim_user FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS claim_photos (
  id CHAR(36) NOT NULL PRIMARY KEY,
  claim_id CHAR(36) NOT NULL,
  media_id CHAR(36) NOT NULL,
  stage VARCHAR(12) NOT NULL,
  caption VARCHAR(300) NOT NULL DEFAULT '',
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  UNIQUE KEY uq_claim_photo_media (media_id),
  KEY idx_claim_photos_claim (claim_id,stage,created_at),
  CONSTRAINT fk_claim_photos_claim FOREIGN KEY (claim_id) REFERENCES insurance_claims(id) ON DELETE CASCADE,
  CONSTRAINT fk_claim_photos_media FOREIGN KEY (media_id) REFERENCES media_assets(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- Starting rates. INSERT IGNORE keeps any later edits made in the admin.
INSERT IGNORE INTO price_items (id,code,service,name,unit,rate_low_cents,rate_high_cents,min_quantity,note,sort_order) VALUES
('a6f021a3-7329-5040-8427-b58686ef6f7f','solar-10','Solar Panel Cleaning','Solar panel clean, up to 10 panels','job',55000,55000,0,'Gentle soft wash',0),
('18839a40-5b3a-54b1-86e8-145081ff8226','solar-20','Solar Panel Cleaning','Solar panel clean, 11-20 panels','job',95000,95000,0,'Most common residential size',1),
('b0857737-3a73-5097-a6b8-f1878cad9ea4','solar-30','Solar Panel Cleaning','Solar panel clean, 21-30 panels','job',135000,135000,0,'',2),
('b5c8cd55-58a5-55f1-b374-fabec273a807','solar-40','Solar Panel Cleaning','Solar panel clean, 31-40 panels','job',170000,170000,0,'',3),
('0fccc281-84e0-5243-9161-9996a74f783f','solar-41','Solar Panel Cleaning','Solar panel clean, 41+ panels','panel',5000,5000,41,'Volume pricing',4),
('52bc1c9c-cc35-54c1-9e45-64a4058cfdd8','hp-paving','High-Pressure Cleaning','High-pressure clean, driveway / paving','m²',2800,2800,0,'Light to medium soiling',5),
('a211b7b8-01a7-52ce-a13a-8614aedece44','hp-walls','High-Pressure Cleaning','High-pressure clean, exterior walls','m²',2500,2500,0,'',6),
('57e92664-3666-5d15-b426-9b8211a5a2db','hp-roof','High-Pressure Cleaning','Roof soft wash','m²',3200,3200,0,'Tile or metal',7),
('a1f2357d-d3ab-5454-9113-823f969b4174','hp-boundary','High-Pressure Cleaning','High-pressure clean, boundary walls','m²',3000,3000,0,'Both sides quoted separately',8),
('1d55f7e9-6517-50f2-8b3e-aaaf091f9e2d','hp-package','High-Pressure Cleaning','Full exterior cleaning package','package',220000,220000,0,'Typical single-storey',9),
('9641fd6a-e458-58c2-8940-d413c8612844','paint-interior','Painting','Interior walls, 2 coats','m²',7500,11000,120,'Good condition, mid-range acrylic',10),
('04cbab85-74ec-5301-908c-7ab271ddfe4c','paint-exterior','Painting','Exterior walls, 2 coats','m²',8500,13000,0,'Coastal-grade paint recommended',11),
('511efac2-d490-56d4-a7aa-776cb423dc14','paint-ceiling','Painting','Ceilings','m²',6500,9500,0,'',12),
('7d617373-f4af-5744-a713-9ba843fd7ffa','paint-roof','Painting','Roof painting, metal / tile','m²',5500,9500,0,'Includes wash and prep',13),
('ca87d94d-b11d-53c5-bb1e-26802634fbe6','paint-feature','Painting','Feature wall / feature colour surcharge','m²',2500,2500,0,'Added to the wall rate',14),
('49445317-deb4-5695-bfcc-dbdefece7c1f','paint-crack','Painting','Crack repair','m',6500,6500,0,'',15),
('63326d77-2514-5ce8-b23d-f3c02bbcf332','paint-strip','Painting','Old paint stripping','m²',8000,8000,0,'',16),
('75b186f1-054d-5aa2-b5b0-192a47d12f17','wp-acrylic','Waterproofing','Acrylic / liquid membrane','m²',18000,28000,0,'Balconies, parapets, light roofs',17),
('b3c55095-2d77-5528-a853-08b806a657a2','wp-torch1','Waterproofing','Torch-on bitumen, single layer','m²',26000,38000,0,'Flat roofs',18),
('a600b619-fce2-5654-a5ca-63222a504210','wp-torch2','Waterproofing','Torch-on, double layer','m²',34000,48000,0,'High-exposure or long-life',19),
('ee39d21d-2d10-5e67-8cc9-311bcfc04d29','wp-damp','Waterproofing','Wall damp treatment','m²',12000,18000,0,'Rising / penetrating damp',20),
('277dcdaa-d144-5726-8c06-f414d1e9c0bc','wp-balcony','Waterproofing','Balcony full rebuild','m²',140000,140000,0,'Tiles extra',21),
('84ae9ec0-2aef-59e3-8d2e-8d4fa9693a3f','gutter','Handyman Services','Gutter cleaning and flush','house',65000,65000,0,'Single storey',22),
('f850039a-f20e-5b6c-b70c-0333c5b0b7c7','handyman-hour','Handyman Services','Handyman labour','hour',38000,38000,2,'Minimum 2 hours',23),
('e44e4d63-8125-5b1e-8460-988175feb799','plumb-callout','Plumbing','Plumbing call-out + 1 hour','call-out',85000,85000,0,'Labour only',24),
('f9c90cec-1271-5e8b-9b7e-3429e37869de','elec-callout','Electrical','Electrical call-out + 1 hour','call-out',95000,95000,0,'COC extra if required',25),
('7920faba-b7c5-501e-9c2c-319159725c08','pool-lining','Pool Fibre Lining','Pool fibre lining','m²',45000,45000,0,'Includes surface prep',26),
('1ef576c3-4b3f-50bf-935a-b030a5a7c40c','paving-new','Paving','New paving, supply and lay','m²',28000,28000,0,'Stock subject to availability',27),
('6552cd4d-e9fc-59a4-b1de-2589c11bdc41','steel-hour','Steelwork & Welding','Steelwork / welding labour','hour',65000,65000,0,'Materials additional',28),
('74a1a169-b844-503c-81a9-d82bb3902bf5','rubble-load','Rubble Removal','Rubble removal','bakkie load',180000,180000,0,'',29),
('67059b30-3cde-5c08-87fe-b3a5f3c6ae34','callout-out','General','Call-out fee outside the Helderberg','call-out',35000,35000,0,'',30);
INSERT IGNORE INTO service_materials (id,code,service,name,unit,sort_order) VALUES
('3b4c5ad8-6b1d-5753-b546-a301bfd3a5db','solar-panel-cleaning-deionised-water','Solar Panel Cleaning','Deionised water','litre',0),
('06cc6714-fb73-5fba-8532-19262fae99f1','solar-panel-cleaning-solar-safe-cleaning-solution','Solar Panel Cleaning','Solar-safe cleaning solution','litre',1),
('b65e538e-47fe-5500-8aaa-c851890e76eb','solar-panel-cleaning-soft-brush-head','Solar Panel Cleaning','Soft brush head','each',2),
('c4383727-5e76-5f90-9826-dd619679f8a7','solar-panel-cleaning-microfibre-cloths','Solar Panel Cleaning','Microfibre cloths','pack',3),
('405bee23-239b-546c-a134-965dd7c91647','solar-panel-cleaning-squeegee-rubber','Solar Panel Cleaning','Squeegee rubber','each',4),
('9d42b26b-9973-5509-b847-a2dc25a23cb5','painting-interior-acrylic-paint-20-l','Painting','Interior acrylic paint 20 L','drum',5),
('21e193bb-3508-5e7a-ad71-d044923a4def','painting-exterior-acrylic-paint-20-l','Painting','Exterior acrylic paint 20 L','drum',6),
('2d2d6fc7-f47f-5a1f-8fb9-6e65259beef9','painting-ceiling-paint-20-l','Painting','Ceiling paint 20 L','drum',7),
('913f67ee-60e0-5872-b9cb-e4e89bd7ddf7','painting-roof-paint-20-l','Painting','Roof paint 20 L','drum',8),
('1ca74d94-a1ca-5834-b9f9-6cd8c6d2a704','painting-plaster-primer-5-l','Painting','Plaster primer 5 L','tin',9),
('6d781cb3-4224-5f2b-bd50-f5bd24546135','painting-bonding-liquid-5-l','Painting','Bonding liquid 5 L','tin',10),
('85beb694-b4c7-598a-8219-78998d512179','painting-crack-filler','Painting','Crack filler','kg',11),
('bcc1ee56-99fb-58a1-adc4-0a86a6477f4a','painting-sandpaper','Painting','Sandpaper','sheet',12),
('6ca211d5-1150-5a59-b18a-3efb65057cdd','painting-masking-tape','Painting','Masking tape','roll',13),
('a2befbb5-f271-56f2-be47-f42459030eac','painting-drop-sheets','Painting','Drop sheets','each',14),
('09a88cd4-c632-5b8e-b7d6-7a408b81bd59','painting-roller-and-tray-set','Painting','Roller and tray set','set',15),
('f16de03d-e43b-56c4-a42c-c406aa06b49e','painting-paint-brushes','Painting','Paint brushes','each',16),
('2356aaff-4b6d-5653-a9e5-f381bf6dc330','waterproofing-acrylic-waterproofing-compound-20-l','Waterproofing','Acrylic waterproofing compound 20 L','drum',17),
('edd00fca-51d5-54e1-a5bb-d095bdd36717','waterproofing-waterproofing-membrane','Waterproofing','Waterproofing membrane','roll',18),
('9ae20f46-729b-5bbd-8ba4-d34aa011b177','waterproofing-torch-on-membrane-4-mm','Waterproofing','Torch-on membrane 4 mm','roll',19),
('25483ca4-0911-54d3-880f-11db3bcdcf56','waterproofing-bitumen-primer-20-l','Waterproofing','Bitumen primer 20 L','drum',20),
('c45258c9-f0cf-5cd9-9911-0403a6c73ea6','waterproofing-aluminium-bitumen-paint-5-l','Waterproofing','Aluminium bitumen paint 5 L','tin',21),
('89e34d23-bf23-50ae-b1e9-f0b1919cf8de','waterproofing-polyurethane-sealant','Waterproofing','Polyurethane sealant','tube',22),
('b59922a5-e5a4-51a2-a2e3-4fb2efd95bad','waterproofing-damp-proofing-slurry','Waterproofing','Damp-proofing slurry','bag',23),
('3fdd884c-6c5f-5b17-9f1d-4596505c7546','waterproofing-gas-refill','Waterproofing','Gas refill','each',24),
('f8a39050-fe97-5f70-96c1-0b74183edb92','paving-paving-bricks','Paving','Paving bricks','m²',25),
('fe2801e3-7f1a-5d13-8ece-a3f932ff2ffa','paving-building-sand','Paving','Building sand','m³',26),
('bafd3274-92f4-5c07-b400-7c6c524e0578','paving-river-sand','Paving','River sand','m³',27),
('ed8e11b3-8dfd-5105-89a9-e09ded662d4b','paving-crusher-dust','Paving','Crusher dust','m³',28),
('1a9a6cbe-1dc3-54bd-9e35-6bdfd738dd84','paving-cement-50-kg','Paving','Cement 50 kg','bag',29),
('9b5c0381-fe92-5fe4-9ec8-d9f81d032679','paving-edging-blocks','Paving','Edging blocks','m',30),
('54e71274-1caf-53eb-bd93-5aa413fe9190','paving-weed-barrier-sheet','Paving','Weed barrier sheet','m²',31),
('18740eff-f77f-57a0-8270-b2b1dea21550','paving-jointing-sand','Paving','Jointing sand','bag',32),
('b86c5917-34e7-5e4a-87df-2db076feb4ee','plumbing-copper-pipe-15-mm','Plumbing','Copper pipe 15 mm','m',33),
('f24af53a-032a-5e12-a4aa-8778f123331f','plumbing-copper-pipe-22-mm','Plumbing','Copper pipe 22 mm','m',34),
('2d940f07-c5df-5c99-ba42-563e6a1870cf','plumbing-pvc-waste-pipe-110-mm','Plumbing','PVC waste pipe 110 mm','m',35),
('b5ff7275-1a39-5491-b300-930d916b6ea2','plumbing-compression-fittings','Plumbing','Compression fittings','each',36),
('fca6d1a9-48e0-590e-8692-8076a4b70011','plumbing-isolation-valve','Plumbing','Isolation valve','each',37),
('0a03659b-aa8d-50c0-9f48-bf091650e2c2','plumbing-mixer-tap','Plumbing','Mixer tap','each',38),
('41893d26-e42d-53b7-b607-a4a597cff085','plumbing-geyser-pressure-control-valve','Plumbing','Geyser pressure control valve','each',39),
('343b2147-77e3-5833-b642-f040e6a9ad97','plumbing-geyser-element','Plumbing','Geyser element','each',40),
('7fb3bf0c-1207-5ddc-9cd1-8d8080a91635','plumbing-geyser-thermostat','Plumbing','Geyser thermostat','each',41),
('97a6e692-9a04-57a7-b01f-6b6c8bb74738','plumbing-thread-seal-tape','Plumbing','Thread seal tape','roll',42),
('214bb8f2-8137-5b47-aadd-5eb2b439bb7e','plumbing-silicone-sealant','Plumbing','Silicone sealant','tube',43),
('868271e5-6323-5ea2-874a-40e62fb96b6b','electrical-twin-and-earth-cable-2-5-mm','Electrical','Twin and earth cable 2.5 mm²','m',44),
('81765495-4b6a-56cb-97b4-d93ee75d08c9','electrical-cable-1-5-mm','Electrical','Cable 1.5 mm²','m',45),
('9bee28b4-fdcf-5bd3-bcb7-19cfd5d1549e','electrical-circuit-breaker','Electrical','Circuit breaker','each',46),
('1676d005-0c4a-5942-bc58-51ae5da50e91','electrical-earth-leakage-unit','Electrical','Earth leakage unit','each',47),
('6f80c255-fd95-504b-97ae-ecbfc70d2fc1','electrical-surge-protection-device','Electrical','Surge protection device','each',48),
('3388ce80-924c-5081-b80a-995fa2fb5631','electrical-double-socket-outlet','Electrical','Double socket outlet','each',49),
('7248a645-8398-5635-a020-3f62f88df008','electrical-light-switch','Electrical','Light switch','each',50),
('ca475e30-9385-5f30-a543-addbb1d7f92f','electrical-led-downlight','Electrical','LED downlight','each',51),
('59227fc2-7c24-5666-a784-a7de6438f371','electrical-led-fitting','Electrical','LED fitting','each',52),
('7e032a54-7ffc-5e50-abae-35790c3107a3','electrical-conduit','Electrical','Conduit','m',53),
('a4f473e0-1f12-540a-aff6-6fb262749d35','electrical-junction-box','Electrical','Junction box','each',54),
('72f1a94f-f36d-5559-8cbd-2a1152d3ba05','pool-fibre-lining-polyester-resin','Pool Fibre Lining','Polyester resin','kg',55),
('faca9b11-5f2b-580a-bae0-219273316c49','pool-fibre-lining-fibreglass-chopped-strand-mat','Pool Fibre Lining','Fibreglass chopped strand mat','m²',56),
('2869a04c-51b9-5922-a9fe-cee69786df8c','pool-fibre-lining-gelcoat-flowcoat','Pool Fibre Lining','Gelcoat / flowcoat','kg',57),
('9d0ad839-3612-5e95-99c5-a81741688b01','pool-fibre-lining-catalyst','Pool Fibre Lining','Catalyst','litre',58),
('ff3c9a4e-e46e-55f0-9756-44e291b8838f','pool-fibre-lining-acetone','Pool Fibre Lining','Acetone','litre',59),
('1dbb75ac-dfc6-54af-beda-6a17e753deb5','pool-fibre-lining-grinding-discs','Pool Fibre Lining','Grinding discs','each',60),
('4e303969-aae8-5bf7-b5e7-79ac8bd655f6','pool-fibre-lining-pool-fittings','Pool Fibre Lining','Pool fittings','each',61),
('0c3c8960-a3cc-5ad9-bdb1-9a656b00b68b','high-pressure-cleaning-surface-cleaner-degreaser-5-l','High-Pressure Cleaning','Surface cleaner / degreaser 5 L','tin',62),
('9bbc8b6e-79ad-56b9-8d1a-d23fd93aa490','high-pressure-cleaning-moss-and-algae-treatment-5-l','High-Pressure Cleaning','Moss and algae treatment 5 L','tin',63),
('5136eb2c-8e0c-54e4-87b3-21e637190fda','high-pressure-cleaning-pressure-washer-fuel','High-Pressure Cleaning','Pressure washer fuel','litre',64),
('6696ae98-d543-5507-b1fb-ba9fe7989831','high-pressure-cleaning-replacement-nozzles','High-Pressure Cleaning','Replacement nozzles','each',65),
('9d3bca09-fb65-5a83-bdde-d2aed5cb7628','rubble-removal-rubble-bags','Rubble Removal','Rubble bags','each',66),
('8e15b37b-9522-5984-9819-ccaa4b23bfa3','rubble-removal-dump-site-fee','Rubble Removal','Dump site fee','load',67),
('7b7c5d8f-4e55-5665-b691-4b13e3ee8ea7','rubble-removal-bakkie-fuel','Rubble Removal','Bakkie fuel','litre',68),
('65c0b7ec-4056-5d0e-8080-b65eee91a234','rubble-removal-skip-hire','Rubble Removal','Skip hire','each',69),
('5a7da3fd-99d5-5f86-88c2-aaf8fbfe047b','steelwork-welding-square-tubing','Steelwork & Welding','Square tubing','length',70),
('ed8882db-2367-5fec-9485-8d91a72211c9','steelwork-welding-flat-bar','Steelwork & Welding','Flat bar','length',71),
('e5dc5dc6-930b-5c6d-921e-3ee74279a950','steelwork-welding-angle-iron','Steelwork & Welding','Angle iron','length',72),
('5f71c540-3a9e-5d09-b7cf-9850efa7ebf9','steelwork-welding-welding-rods','Steelwork & Welding','Welding rods','box',73),
('35f21e6a-6586-5ee9-8dcd-8e9cd6189575','steelwork-welding-cutting-discs','Steelwork & Welding','Cutting discs','each',74),
('21c2f641-9862-5688-9c1b-c6aa70d07adc','steelwork-welding-grinding-discs','Steelwork & Welding','Grinding discs','each',75),
('e19c5917-b472-5ff7-883b-fc1b0d71cd4d','steelwork-welding-metal-primer-5-l','Steelwork & Welding','Metal primer 5 L','tin',76),
('4b0fc812-09e2-5ad1-8906-af7f6b3fb9fe','steelwork-welding-enamel-paint-5-l','Steelwork & Welding','Enamel paint 5 L','tin',77),
('c41c0cd8-9d59-54c1-845e-d7a0a6dacfb5','steelwork-welding-hinges','Steelwork & Welding','Hinges','pair',78),
('c0ccaa3f-e110-5e72-9035-d5d29ab749c6','handyman-services-wall-plugs','Handyman Services','Wall plugs','pack',79),
('3fb10b3f-330a-56dd-a180-bc78e26ebb95','handyman-services-screws','Handyman Services','Screws','box',80),
('c7c30664-7ace-5c08-bcff-3858da375652','handyman-services-silicone-sealant','Handyman Services','Silicone sealant','tube',81),
('3b868292-73be-5f45-a603-905b65b70985','handyman-services-construction-adhesive','Handyman Services','Construction adhesive','tube',82),
('d750b0cf-1218-5224-857e-351f6dd86016','handyman-services-door-lockset','Handyman Services','Door lockset','each',83),
('00418e01-8a55-51e7-99ee-75ae4a697a0c','handyman-services-cabinet-hinges','Handyman Services','Cabinet hinges','pair',84),
('d6fd334f-9f96-593b-9641-90773e3cf5d5','handyman-services-filler','Handyman Services','Filler','kg',85);

INSERT IGNORE INTO schema_migrations (version) VALUES ('005_pricing_and_insurance_claims');

-- Quote templates and internal quote costs.
CREATE TABLE IF NOT EXISTS quote_templates (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  lines_json LONGTEXT NOT NULL,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_quote_template_name (name),
  CONSTRAINT fk_quote_template_user FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS document_costs (
  document_id CHAR(36) NOT NULL PRIMARY KEY,
  labour_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  transport_cents BIGINT UNSIGNED NOT NULL DEFAULT 0,
  CONSTRAINT fk_document_costs_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT IGNORE INTO schema_migrations (version) VALUES ('006_quote_invoice_flow');

-- Builders Warehouse Somerset West material costs, collected 1 December 2026.
-- INSERT IGNORE keeps any cost the owner has since edited.
INSERT IGNORE INTO service_materials (id,code,service,name,unit,unit_cost_cents,note,sort_order) VALUES
('625a69e2-a1f3-57da-8ac4-f1d64009e223','builders-b01','General','PPC Surecem 32.5N cement 50 kg','bag',12200,'Builders Somerset West, 1 Dec 2026.',100),
('9720da9b-8d28-5541-be2a-75ad46145b73','builders-b02','General','PPC Surebuild 42.5N cement 50 kg','bag',14400,'Builders Somerset West, 1 Dec 2026.',101),
('fd49adea-0d0f-57ce-a1d6-ebbf03246394','builders-b03','General','Builders General Purpose 32.5N cement 50 kg','bag',12700,'Builders Somerset West, 1 Dec 2026.',102),
('6260adbe-429c-5c7e-b746-cf3750016b79','builders-b04','General','Philippi sand 40 kg','bag',4200,'Builders Somerset West, 1 Dec 2026.',103),
('8614e08f-3277-5574-8180-49d59efe8b1e','builders-b05','General','Malmesbury sand 40 kg','bag',4200,'Builders Somerset West, 1 Dec 2026.',104),
('fe8e9200-46e1-5522-aa84-3280ee6d89f0','builders-b06','General','Philippi building sand, bulk yard','m³',43900,'Builders Somerset West, 1 Dec 2026.',105),
('0e933d3b-5294-5b2c-ac41-83b8843da18b','builders-b07','General','Malmesbury building sand, bulk yard','m³',49900,'Builders Somerset West, 1 Dec 2026.',106),
('49803779-de16-5b39-8642-167fa4555789','builders-b08','General','Builders 19 mm concrete stone 40 kg','bag',5500,'Builders Somerset West, 1 Dec 2026.',107),
('a13e8d2e-9fcf-5f0b-99aa-ea9960c61eb5','builders-b09','General','Builders concrete mix 40 kg','bag',8900,'Builders Somerset West, 1 Dec 2026.',108),
('976a0611-cbb7-5e3d-84ec-9cf334e312b3','builders-b10','General','Supamix mortar mix 40 kg','bag',8500,'Builders Somerset West, 1 Dec 2026.',109),
('9b1e00c5-70cb-59fb-ac1a-c9b750998a1c','builders-b11','General','Mobicast 7 MPa cement stock brick 220x100x70','each',329,'Builders Somerset West, 1 Dec 2026.',110),
('23ff1982-be80-5cbc-8402-80cf221e0429','builders-b12','General','Denken 7 MPa cement maxi brick 230x115x90','each',339,'Builders Somerset West, 1 Dec 2026.',111),
('86d8db83-681f-5489-a44e-a72abdc9ac89','builders-b13','General','Magnum 7 MPa clay maxi brick 290x140x90','each',549,'Builders Somerset West, 1 Dec 2026.',112),
('7ffdb179-b325-5925-9a56-1b136eae31c5','builders-p01','Painting','Builders multi-purpose crack filler 2.5 kg','tub',7900,'Builders Somerset West, 1 Dec 2026. Entry level.',113),
('e895eeb0-9858-5f50-b2be-c2a9cc87bf09','builders-p02','Painting','Plascon Polyfilla exterior powder 12 kg','pack',21900,'Builders Somerset West, 1 Dec 2026. Special, normally R259. Premium.',114),
('3088adae-bffb-5490-8635-5a8b8d1e4929','builders-p03','Painting','Crest 3-in-1 plaster primer 20 L','20 L',54900,'Builders Somerset West, 1 Dec 2026. Special, normally R759. Entry level.',115),
('825bb485-4cc3-5259-b858-5c8ac4a61e77','builders-p04','Painting','Fired Earth Painters Pro plaster primer 20 L','20 L',69900,'Builders Somerset West, 1 Dec 2026. Special, normally R829. Mid range.',116),
('21180976-b9bd-5608-865d-2ee7b2d89bdc','builders-p05','Painting','Plascon Sure Coat plaster primer 20 L','20 L',119900,'Builders Somerset West, 1 Dec 2026. Special, normally R1399. Premium.',117),
('6c51c1a4-c276-5a3c-82ce-52a2ad370522','builders-p06','Painting','Citycoat Contractors PVA white 20 L','20 L',32900,'Builders Somerset West, 1 Dec 2026. Special, normally R399. Entry level, interior.',118),
('de65bc55-6e8a-5829-bbae-0964f3b025e2','builders-p07','Painting','Bergermaster Nukote PVA white 20 L','20 L',59900,'Builders Somerset West, 1 Dec 2026. Special, normally R749. Entry level. Check it suits exterior walls.',119),
('e8d73d5f-4394-587b-a93f-7063f0601e67','builders-p08','Painting','Plascon Polvin white 20 L','20 L',109900,'Builders Somerset West, 1 Dec 2026. Special, normally R1299. Premium, interior.',120),
('b951f728-1c4e-5bfd-aad4-ac571e0ece01','builders-p09','Painting','Dulux Weatherguard fine textured white 20 L','20 L',114900,'Builders Somerset West, 1 Dec 2026. Special, normally R1299. Premium, exterior.',121),
('7aa491e8-3f7a-57c5-9d44-62e55b44e02f','builders-p11','Painting','Dulux Maxicover roof cover brown 20 L','20 L',115900,'Builders Somerset West, 1 Dec 2026. Entry level, roof.',122),
('f42a1172-2f2f-5e69-8841-dbe786e12d5e','builders-p12','Painting','Dulux Roofguard roof paint 20 L','20 L',139900,'Builders Somerset West, 1 Dec 2026. Special, normally R1759. Premium, roof.',123),
('0b1a4c67-819a-5371-bae8-2cdde3c5604b','builders-p13','Painting','Builders 6-piece interior painters set 225 mm','set',9900,'Builders Somerset West, 1 Dec 2026. Special, normally R149. Entry level.',124),
('caba60ad-13e6-521e-afca-94019b489ecd','builders-p14','Painting','Go Paint Trade One roller 225 mm','each',9000,'Builders Somerset West, 1 Dec 2026.',125),
('ded62fa2-ea6f-5af4-9624-0722a93d7970','builders-p15','Painting','Sellotape masking tape 36 mm x 40 m','roll',4500,'Builders Somerset West, 1 Dec 2026. Special, normally R49.',126),
('5e83e801-1d75-5dec-9e11-fb78d3859490','builders-p16','Painting','Upper Edge pre-taped drop sheet 20 m x 1.8 m','roll',12900,'Builders Somerset West, 1 Dec 2026. Special, normally R150.',127),
('87ab748b-b187-58df-959f-2c3892416771','builders-p17','Painting','Academy cabinet paper 120 grit','sheet',1000,'Builders Somerset West, 1 Dec 2026.',128),
('694eaf10-5186-5307-bfee-d3c40ad6703b','builders-p18','Painting','Alcolin acrylic sealant white 300 ml','tube',4500,'Builders Somerset West, 1 Dec 2026.',129),
('1eb03e05-facf-5e0b-92ab-11838181ac72','builders-w01','Waterproofing','Fired Earth DampX waterproof crack filler 2.5 kg','tub',7900,'Builders Somerset West, 1 Dec 2026. Special, normally R90. Entry level.',130),
('114feab9-8f1e-59fe-b9a0-cee4f0b26aa3','builders-w02','Waterproofing','Fixit PrePaint Dampshield 5 L','5 L',59900,'Builders Somerset West, 1 Dec 2026.',131),
('0cd80650-6c01-58e8-b8a6-3836f34ec1fb','builders-w03','Waterproofing','Dulux Fixit Dampshield 20 L','20 L',169900,'Builders Somerset West, 1 Dec 2026. Premium.',132),
('07a5ca88-7eb7-564b-b3fc-a2b0910d790e','builders-w04','Waterproofing','Fired Earth DampX membrane 200 mm x 10 m','roll',6900,'Builders Somerset West, 1 Dec 2026. Entry level.',133),
('82465cbd-14ca-5428-95a4-48db44514f34','builders-w05','Waterproofing','Duram Duramesh 200 mm x 10 m','roll',7900,'Builders Somerset West, 1 Dec 2026. Premium.',134),
('a2477b74-0ced-5fce-bf68-c5b167cc171c','builders-w06','Waterproofing','Duram Flexikote 5 L','5 L',22900,'Builders Somerset West, 1 Dec 2026. Entry level.',135),
('91c42617-905e-5c5d-b3ab-34eeed269575','builders-w07','Waterproofing','Duram Rainkote Fibre Tech 5 L','5 L',42900,'Builders Somerset West, 1 Dec 2026. Premium.',136),
('0c88f312-4f4a-5ef4-9b26-3def41460e27','builders-w08','Waterproofing','a.b.e torch-on membrane 1 m x 10 m','roll',129900,'Builders Somerset West, 1 Dec 2026. Special, normally R1449. Entry level.',137),
('cbad5af7-2989-5dc4-9f33-cc7f9bde1476','builders-w09','Waterproofing','Sika Index membrane 4 mm 1 m x 10 m','roll',189700,'Builders Somerset West, 1 Dec 2026. Premium.',138),
('6bf6598e-8ad2-59f1-b164-0e43babe8410','builders-w10','Waterproofing','Duram Durabit black 20 L','20 L',106900,'Builders Somerset West, 1 Dec 2026.',139),
('372f07af-5a08-5ef7-a4bb-1aa2dc4ca663','builders-w11','Waterproofing','Sika Blackseal primer 20 L','20 L',306900,'Builders Somerset West, 1 Dec 2026.',140),
('7012e137-f9ba-5d9b-95f3-ee296be060bf','builders-v01','Paving','Columbia cement paver 50 mm grey','each',379,'Builders Somerset West, 1 Dec 2026. Check paver size before ordering.',141),
('d32854d2-08b7-5a35-b974-92cf1277efc8','builders-v02','Paving','Columbia cement paver 50 mm charcoal','each',399,'Builders Somerset West, 1 Dec 2026. Check paver size before ordering.',142),
('6077cadf-f380-570c-8319-ca697158cb86','builders-v03','Paving','Celmar non-slip slab 450 x 450','each',7900,'Builders Somerset West, 1 Dec 2026.',143),
('163f4312-c5fc-5acd-82f0-62a7f183d714','builders-v04','Paving','Stonemarket landscape paver 500x500x40','each',16500,'Builders Somerset West, 1 Dec 2026. Premium.',144),
('da1922c5-d663-55b0-8e9a-495b53919ad2','builders-v05','Paving','Concrete kerb 1 m','each',9900,'Builders Somerset West, 1 Dec 2026.',145),
('9ad04bba-c387-52e5-93c2-a07ec692dc4e','builders-v06','Paving','Gripseal Pavecote paving paint 20 L','20 L',127900,'Builders Somerset West, 1 Dec 2026.',146),
('838e18bc-bcee-555d-b2e4-723268f376e7','builders-l01','Plumbing','Marley PVC waste pipe 40 mm x 2 m','length',7500,'Builders Somerset West, 1 Dec 2026.',147),
('70f138a5-f9ff-5165-9989-c4c280f6ef38','builders-l02','Plumbing','Marley PVC waste pipe 50 mm x 2 m','length',8500,'Builders Somerset West, 1 Dec 2026.',148),
('909dd2c3-05e9-5a12-9531-31e4a6a903a1','builders-l03','Plumbing','Marley PVC waste socket 40 mm','each',1200,'Builders Somerset West, 1 Dec 2026.',149),
('41b179fa-74ae-55bd-b2ef-d0b47ecafafa','builders-l04','Plumbing','Builders Nova basin mixer','each',35900,'Builders Somerset West, 1 Dec 2026. Entry level.',150),
('eb4a35e0-ad7d-5fae-b265-13ca985b4c4d','builders-l05','Plumbing','Builders Allure basin mixer, cast spout','each',120900,'Builders Somerset West, 1 Dec 2026. Premium.',151),
('44b081a5-be97-5cc9-acad-ddce3fdf40a7','builders-l06','Plumbing','Geyser element 2 kW spiral','each',34900,'Builders Somerset West, 1 Dec 2026.',152),
('e30fe880-b0e4-54dc-89b2-e92bc5b37267','builders-l07','Plumbing','Kwikot element 3 kW spiral','each',39900,'Builders Somerset West, 1 Dec 2026.',153),
('ceaac303-8177-5d93-b507-b57887da81b2','builders-l08','Plumbing','Geyser thermostat VKF7 with leads','each',56900,'Builders Somerset West, 1 Dec 2026.',154),
('eab24fdb-e036-5cd5-9b3e-75f06f098ae4','builders-l09','Plumbing','Builders 600 kPa pressure valve','each',64900,'Builders Somerset West, 1 Dec 2026.',155),
('13d6a2cf-eacf-59c5-a113-c1e3e682be7a','builders-e01','Electrical','Aberdare 2.5 mm twin and earth 10 m','roll',43900,'Builders Somerset West, 1 Dec 2026.',156),
('f2cb6275-7aac-5608-afdb-941391bcab31','builders-e02','Electrical','Aberdare 1.5 mm twin and earth 10 m','roll',17900,'Builders Somerset West, 1 Dec 2026.',157),
('2ff03b25-ae1c-582c-96e0-ddb143583a69','builders-e03','Electrical','Eurolux tiltable LED downlight 5 W','each',8500,'Builders Somerset West, 1 Dec 2026. Entry level.',158),
('ce4ec720-d786-534d-8935-9382246276f0','builders-e04','Electrical','Bright Star DL552 LED downlight 8 W','each',17900,'Builders Somerset West, 1 Dec 2026. Premium.',159),
('d56df866-07ca-5079-8747-19f2fe79ff4d','builders-e05','Electrical','Crabtree Topaz double socket 4x4','each',8500,'Builders Somerset West, 1 Dec 2026. Entry level.',160),
('7a537d73-cebf-5699-abbc-9e11fbde669a','builders-e06','Electrical','Legrand Ysalis double RSA socket','each',20000,'Builders Somerset West, 1 Dec 2026. Premium.',161),
('cc0f06d7-f8b8-5969-9f5e-3957649de278','builders-e07','Electrical','Nur 63 A double-pole earth leakage','each',32900,'Builders Somerset West, 1 Dec 2026. Special, normally R349.',162),
('edba1ffc-2d62-5d6b-ac84-bdede402c561','builders-e08','Electrical','CBI 20 A circuit breaker','each',18900,'Builders Somerset West, 1 Dec 2026.',163),
('1c85c59f-2bdd-55a3-bc1c-b31e8274c2e9','builders-f01','Pool Fibre Lining','Luxor fibreglass resin 5 L','5 L',74900,'Builders Somerset West, 1 Dec 2026. Check it suits pools.',164),
('8b71369b-448c-5cf6-afb2-653587d73f61','builders-f02','Pool Fibre Lining','Luxor fibreglass matt 80 g','pack',3900,'Builders Somerset West, 1 Dec 2026. Check size suits the job.',165),
('dc52df3f-1f86-58de-a67a-711ce75d74f4','builders-t01','Steelwork & Welding','TradeWeld 6013 rods 2.5 mm 1 kg','1 kg',6900,'Builders Somerset West, 1 Dec 2026. Entry level.',166),
('2cd6c899-0fba-5d92-b375-521c97cb52de','builders-t02','Steelwork & Welding','Afrox Vitemax rods 2.5 mm 1 kg','1 kg',33900,'Builders Somerset West, 1 Dec 2026. Premium.',167),
('a7c5f094-fae0-5700-96f0-a7b2c6029d19','builders-t03','Steelwork & Welding','S&L square tube 25x25 x 3 m','length',18900,'Builders Somerset West, 1 Dec 2026.',168),
('72b11cdd-58c4-539f-b819-1f5f3c05f08c','builders-t04','Steelwork & Welding','S&L square tube 50x50 x 3 m','length',32900,'Builders Somerset West, 1 Dec 2026.',169),
('09716fab-6ab1-5ca2-ba66-0ea06a0f6e00','builders-t05','Steelwork & Welding','Blacksmith cutting disc 115 x 1.0','each',2500,'Builders Somerset West, 1 Dec 2026. Entry level.',170),
('668a2157-9ce0-53ee-8459-1dc06a5362e5','builders-t06','Steelwork & Welding','Superflex cutting discs 115 mm, 5 pack','pack',18900,'Builders Somerset West, 1 Dec 2026. Premium.',171),
('7c784511-f615-5b4a-beb2-2c268b35d3b7','builders-t07','Steelwork & Welding','Fired Earth quick-dry red oxide primer 1 L','1 L',28900,'Builders Somerset West, 1 Dec 2026.',172),
('b21f4b94-6f2c-5cae-9913-7e5368a990ba','builders-t08','Steelwork & Welding','Dulux Rustshield red oxide primer 1 L','1 L',28900,'Builders Somerset West, 1 Dec 2026.',173),
('545e9ffb-cb45-50bb-89a9-9ad3359118e8','builders-m01','Handyman Services','Eureka wall plug and screw 5x45, 15 pack','pack',6500,'Builders Somerset West, 1 Dec 2026.',174),
('2b495ccc-0852-5ed4-b5ca-fd75b0613395','builders-m02','Handyman Services','Alcolin contractors silicone white 300 ml','tube',8000,'Builders Somerset West, 1 Dec 2026.',175),
('769242b2-55cc-56c8-a4b3-62569dcf0a92','builders-m03','Handyman Services','TAL Professional ceramic tile adhesive 20 kg','bag',10500,'Builders Somerset West, 1 Dec 2026. Entry level.',176),
('dcbd8b01-c8e9-5ead-ac64-9f43f4ce4659','builders-m04','Handyman Services','TAL Goldstar 12 quick-set adhesive 20 kg','bag',18900,'Builders Somerset West, 1 Dec 2026. Premium.',177);

-- Import of old quotation and invoice PDFs (reviewed by the owner before anything is saved).
CREATE TABLE IF NOT EXISTS import_batches (
  id CHAR(36) NOT NULL PRIMARY KEY,
  created_by CHAR(36) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_import_batch_user FOREIGN KEY (created_by) REFERENCES staff_users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS import_items (
  id CHAR(36) NOT NULL PRIMARY KEY,
  batch_id CHAR(36) NOT NULL,
  original_name VARCHAR(240) NOT NULL,
  file_hash CHAR(64) NOT NULL,
  media_id CHAR(36) NULL,
  status VARCHAR(20) NOT NULL DEFAULT 'Review',
  method VARCHAR(10) NOT NULL DEFAULT 'rules',
  confidence TINYINT UNSIGNED NOT NULL DEFAULT 0,
  data_json LONGTEXT NOT NULL,
  warnings_json TEXT NULL,
  error_text VARCHAR(500) NOT NULL DEFAULT '',
  document_id CHAR(36) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_import_items_batch (batch_id,status),
  KEY idx_import_items_hash (file_hash),
  CONSTRAINT fk_import_item_batch FOREIGN KEY (batch_id) REFERENCES import_batches(id) ON DELETE CASCADE,
  CONSTRAINT fk_import_item_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations (version) VALUES ('007_pdf_import');

-- Google Drive file manager: one connection, a folder cache and a record of every file filed to Drive.
CREATE TABLE IF NOT EXISTS drive_settings (
  id TINYINT UNSIGNED NOT NULL PRIMARY KEY,
  refresh_token_enc TEXT NOT NULL,
  account_email VARCHAR(254) NOT NULL DEFAULT '',
  root_folder_id VARCHAR(120) NOT NULL DEFAULT '',
  connected_by CHAR(36) NULL,
  connected_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS drive_folders (
  path_key CHAR(64) NOT NULL PRIMARY KEY,
  path_text VARCHAR(600) NOT NULL,
  folder_id VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS drive_files (
  id CHAR(36) NOT NULL PRIMARY KEY,
  media_id CHAR(36) NOT NULL,
  drive_file_id VARCHAR(120) NOT NULL DEFAULT '',
  drive_path VARCHAR(600) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'Synced',
  error_text VARCHAR(500) NOT NULL DEFAULT '',
  synced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_drive_media (media_id),
  KEY idx_drive_status (status,synced_at),
  CONSTRAINT fk_drive_media FOREIGN KEY (media_id) REFERENCES media_assets(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations (version) VALUES ('008_drive_files');

-- Shared job numbers (last number used before this change: 125), plus Drive copies of generated PDFs and shortcuts.
CREATE TABLE IF NOT EXISTS number_sequences (
  name VARCHAR(20) NOT NULL PRIMARY KEY,
  value INT UNSIGNED NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO number_sequences (name,value) VALUES ('job',125);

CREATE TABLE IF NOT EXISTS drive_documents (
  document_id CHAR(36) NOT NULL PRIMARY KEY,
  drive_file_id VARCHAR(120) NOT NULL DEFAULT '',
  drive_path VARCHAR(600) NOT NULL DEFAULT '',
  status VARCHAR(20) NOT NULL DEFAULT 'Synced',
  error_text VARCHAR(500) NOT NULL DEFAULT '',
  synced_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_drive_document FOREIGN KEY (document_id) REFERENCES documents(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS drive_shortcuts (
  target_file_id VARCHAR(120) NOT NULL PRIMARY KEY,
  shortcut_id VARCHAR(120) NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations (version) VALUES ('009_job_numbers');

-- Automated follow-ups, Google review nudges, solar/waterproofing recalls & deploy history.
CREATE TABLE IF NOT EXISTS automation_events (
  id CHAR(36) NOT NULL PRIMARY KEY,
  automation_key VARCHAR(60) NOT NULL,
  entity_type VARCHAR(40) NOT NULL,
  entity_id VARCHAR(80) NOT NULL,
  recipient VARCHAR(254) NOT NULL DEFAULT '',
  channel VARCHAR(30) NOT NULL DEFAULT 'log',
  status VARCHAR(20) NOT NULL DEFAULT 'Sent',
  message_preview VARCHAR(500) NOT NULL DEFAULT '',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_automation_once (automation_key,entity_type,entity_id),
  KEY idx_automation_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations (version) VALUES ('010_automations_2027');

CREATE TABLE IF NOT EXISTS whatsapp_messages (
  message_key CHAR(64) NOT NULL PRIMARY KEY,
  enquiry_id CHAR(36) NOT NULL,
  media_id CHAR(36) NULL,
  has_photo TINYINT(1) NOT NULL DEFAULT 0,
  reply_kind VARCHAR(12) NULL,
  received_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_whatsapp_enquiry (enquiry_id,received_at),
  CONSTRAINT fk_whatsapp_enquiry FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- First-party website counters: page views and contact-button clicks.
-- No cookies, no IP addresses, no personal details.
CREATE TABLE IF NOT EXISTS site_events (
  id BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  event_name VARCHAR(40) NOT NULL,
  page_path VARCHAR(200) NOT NULL,
  source VARCHAR(40) NOT NULL DEFAULT 'website',
  device VARCHAR(10) NOT NULL DEFAULT 'desktop',
  event_day DATE NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_site_events_day (event_day, event_name),
  KEY idx_site_events_source (event_day, source)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations (version) VALUES ('011_site_events');

-- Enquiries CRM, phase 1: one timeline per enquiry (notes, calls, WhatsApp, stage changes).
CREATE TABLE IF NOT EXISTS enquiry_activity (
  id CHAR(36) NOT NULL PRIMARY KEY,
  enquiry_id CHAR(36) NOT NULL,
  kind VARCHAR(30) NOT NULL,
  body TEXT NULL,
  media_id CHAR(36) NULL,
  created_by CHAR(36) NULL,
  created_at TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  KEY idx_enquiry_activity (enquiry_id,created_at),
  CONSTRAINT fk_enquiry_activity_enquiry FOREIGN KEY (enquiry_id) REFERENCES enquiries(id) ON DELETE CASCADE,
  CONSTRAINT fk_enquiry_activity_staff FOREIGN KEY (created_by) REFERENCES staff_users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations (version) VALUES ('012_enquiry_crm');

-- Enquiries CRM, phase 2: properties (the site where work happens) and extra contact people per customer.
CREATE TABLE IF NOT EXISTS properties (
  id CHAR(36) NOT NULL PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  label VARCHAR(160) NOT NULL DEFAULT '',
  address VARCHAR(500) NOT NULL DEFAULT '',
  suburb VARCHAR(160) NOT NULL DEFAULT '',
  property_type VARCHAR(40) NOT NULL DEFAULT 'House',
  panel_count INT UNSIGNED NULL,
  roof_type VARCHAR(80) NOT NULL DEFAULT '',
  storeys TINYINT UNSIGNED NULL,
  units INT UNSIGNED NULL,
  has_pool TINYINT(1) NOT NULL DEFAULT 0,
  access_notes TEXT NULL,
  archived TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_properties_customer (customer_id,archived),
  CONSTRAINT fk_properties_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
CREATE TABLE IF NOT EXISTS customer_contacts (
  id CHAR(36) NOT NULL PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  name VARCHAR(160) NOT NULL,
  role VARCHAR(60) NOT NULL DEFAULT '',
  phone VARCHAR(40) NOT NULL DEFAULT '',
  email VARCHAR(254) NOT NULL DEFAULT '',
  is_primary TINYINT(1) NOT NULL DEFAULT 0,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_customer_contacts_customer (customer_id),
  CONSTRAINT fk_customer_contacts_customer FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
INSERT IGNORE INTO schema_migrations (version) VALUES ('013_customers_properties');
