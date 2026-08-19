CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username VARCHAR(255) UNIQUE NOT NULL,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'public',
  first_name VARCHAR(255) NOT NULL,
  last_name VARCHAR(255) NOT NULL,
  badge_number VARCHAR(50),
  account_status VARCHAR(50) NOT NULL DEFAULT 'pending',
  must_change_password BOOLEAN DEFAULT true,
  last_login TIMESTAMP,
  last_activity TIMESTAMP,
  created_by UUID,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_created_by FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_account_status ON users(account_status);

CREATE TABLE personnel (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID UNIQUE NOT NULL,
  badge_callsign VARCHAR(255),
  rank VARCHAR(100),
  position VARCHAR(100) NOT NULL DEFAULT 'agent',
  training_status VARCHAR(50),
  cid_join_date DATE,
  current_position VARCHAR(100),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_personnel_position ON personnel(position);

CREATE TABLE trainee_competencies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personnel_id UUID NOT NULL,
  competency_name VARCHAR(255) NOT NULL,
  status VARCHAR(50) DEFAULT 'pending',
  completion_date DATE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_personnel_id FOREIGN KEY (personnel_id) REFERENCES personnel(id) ON DELETE CASCADE
);

CREATE TABLE personnel_performance (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  personnel_id UUID NOT NULL,
  cases_worked INT DEFAULT 0,
  cases_led INT DEFAULT 0,
  cases_closed INT DEFAULT 0,
  intelligence_reports_submitted INT DEFAULT 0,
  evidence_entries INT DEFAULT 0,
  tips_reviewed INT DEFAULT 0,
  tips_converted INT DEFAULT 0,
  map_intelligence_submitted INT DEFAULT 0,
  general_notes TEXT,
  supervisory_notes TEXT,
  development_notes TEXT,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_personnel_id FOREIGN KEY (personnel_id) REFERENCES personnel(id) ON DELETE CASCADE
);

CREATE TABLE people (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name VARCHAR(255) NOT NULL,
  aliases TEXT,
  date_of_birth DATE,
  phone_number VARCHAR(20),
  address TEXT,
  photo_url TEXT,
  threat_level VARCHAR(50) DEFAULT 'low',
  priority VARCHAR(50) DEFAULT 'normal',
  status VARCHAR(50) DEFAULT 'active',
  known_vehicles TEXT,
  known_associates TEXT,
  known_locations TEXT,
  investigator_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_people_full_name ON people(full_name);
CREATE INDEX idx_people_threat_level ON people(threat_level);
CREATE INDEX idx_people_priority ON people(priority);
CREATE INDEX idx_people_status ON people(status);

CREATE TABLE organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  type VARCHAR(100),
  status VARCHAR(50) DEFAULT 'active',
  threat_level VARCHAR(50) DEFAULT 'low',
  priority VARCHAR(50) DEFAULT 'normal',
  description TEXT,
  founded_date DATE,
  territory_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_organizations_name ON organizations(name);
CREATE INDEX idx_organizations_status ON organizations(status);
CREATE INDEX idx_organizations_threat_level ON organizations(threat_level);
CREATE INDEX idx_organizations_priority ON organizations(priority);

CREATE TABLE organization_ranks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  rank_name VARCHAR(255) NOT NULL,
  rank_order INT,
  description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_organization_id FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

CREATE TABLE organization_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL,
  person_id UUID NOT NULL,
  rank_id UUID,
  status VARCHAR(50) DEFAULT 'active_member',
  join_date DATE,
  leave_date DATE,
  current_rank VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_org_id FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT fk_person_id FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE,
  CONSTRAINT fk_rank_id FOREIGN KEY (rank_id) REFERENCES organization_ranks(id) ON DELETE SET NULL
);

CREATE INDEX idx_organization_members_org ON organization_members(organization_id);
CREATE INDEX idx_organization_members_person ON organization_members(person_id);
CREATE INDEX idx_organization_members_status ON organization_members(status);

CREATE TABLE person_organization_affiliations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  affiliation_type VARCHAR(50) DEFAULT 'current',
  join_date DATE,
  leave_date DATE,
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_person_id FOREIGN KEY (person_id) REFERENCES people(id) ON DELETE CASCADE,
  CONSTRAINT fk_org_id FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE
);

CREATE TABLE person_relationships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  person_a_id UUID NOT NULL,
  person_b_id UUID NOT NULL,
  relationship_type VARCHAR(50) NOT NULL,
  status VARCHAR(50) DEFAULT 'current',
  date_identified DATE,
  notes TEXT,
  supporting_intelligence TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_person_a_id FOREIGN KEY (person_a_id) REFERENCES people(id) ON DELETE CASCADE,
  CONSTRAINT fk_person_b_id FOREIGN KEY (person_b_id) REFERENCES people(id) ON DELETE CASCADE,
  CONSTRAINT check_different_people CHECK (person_a_id != person_b_id)
);

CREATE TABLE cases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_number VARCHAR(50) UNIQUE NOT NULL,
  division VARCHAR(50) NOT NULL,
  case_type VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'active',
  lead_investigator_id UUID,
  priority VARCHAR(50) DEFAULT 'normal',
  created_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  closed_at TIMESTAMP,
  CONSTRAINT fk_lead_investigator FOREIGN KEY (lead_investigator_id) REFERENCES personnel(id),
  CONSTRAINT fk_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE INDEX idx_cases_case_number ON cases(case_number);
CREATE INDEX idx_cases_status ON cases(status);
CREATE INDEX idx_cases_division ON cases(division);
CREATE INDEX idx_cases_lead_investigator ON cases(lead_investigator_id);
CREATE INDEX idx_cases_created_by ON cases(created_by);

CREATE TABLE case_investigators (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL,
  investigator_id UUID NOT NULL,
  assigned_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  removed_date TIMESTAMP,
  role VARCHAR(50),
  CONSTRAINT fk_case_id FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_investigator_id FOREIGN KEY (investigator_id) REFERENCES personnel(id) ON DELETE CASCADE
);

CREATE INDEX idx_case_investigators_case ON case_investigators(case_id);
CREATE INDEX idx_case_investigators_investigator ON case_investigators(investigator_id);

CREATE TABLE case_timeline (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL,
  event_type VARCHAR(100) NOT NULL,
  description TEXT,
  created_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_case_id FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE case_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID NOT NULL,
  note_text TEXT NOT NULL,
  classification VARCHAR(50) DEFAULT 'cid_internal',
  is_sensitive BOOLEAN DEFAULT false,
  author_id UUID NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_case_id FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE CASCADE,
  CONSTRAINT fk_author_id FOREIGN KEY (author_id) REFERENCES users(id)
);

CREATE TABLE evidence (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  case_id UUID,
  evidence_number VARCHAR(100) UNIQUE NOT NULL,
  description VARCHAR(255) NOT NULL,
  status VARCHAR(50) DEFAULT 'in_evidence',
  location TEXT,
  collected_date TIMESTAMP,
  collected_by UUID,
  classification VARCHAR(50) DEFAULT 'cid_internal',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_case_id FOREIGN KEY (case_id) REFERENCES cases(id) ON DELETE SET NULL,
  CONSTRAINT fk_collected_by FOREIGN KEY (collected_by) REFERENCES users(id)
);

CREATE INDEX idx_evidence_case ON evidence(case_id);
CREATE INDEX idx_evidence_status ON evidence(status);
CREATE INDEX idx_evidence_number ON evidence(evidence_number);

CREATE TABLE evidence_chain_of_custody (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  evidence_id UUID NOT NULL,
  transferred_from UUID,
  transferred_to UUID,
  transfer_date TIMESTAMP NOT NULL,
  reason VARCHAR(255),
  location VARCHAR(255),
  notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_evidence_id FOREIGN KEY (evidence_id) REFERENCES evidence(id) ON DELETE CASCADE,
  CONSTRAINT fk_transferred_from FOREIGN KEY (transferred_from) REFERENCES users(id),
  CONSTRAINT fk_transferred_to FOREIGN KEY (transferred_to) REFERENCES users(id)
);

CREATE TABLE intelligence_reports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  classification VARCHAR(50) DEFAULT 'cid_internal',
  status VARCHAR(50) DEFAULT 'draft',
  report_type VARCHAR(100),
  created_by UUID NOT NULL,
  approved_by UUID,
  related_people UUID[],
  related_organizations UUID[],
  related_cases UUID[],
  approval_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  published_at TIMESTAMP,
  CONSTRAINT fk_created_by FOREIGN KEY (created_by) REFERENCES users(id),
  CONSTRAINT fk_approved_by FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE INDEX idx_intelligence_reports_status ON intelligence_reports(status);
CREATE INDEX idx_intelligence_reports_classification ON intelligence_reports(classification);
CREATE INDEX idx_intelligence_reports_created_by ON intelligence_reports(created_by);

CREATE TABLE intelligence_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_id UUID NOT NULL,
  version_number INT NOT NULL,
  content TEXT NOT NULL,
  author_id UUID NOT NULL,
  changes_description TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_report_id FOREIGN KEY (report_id) REFERENCES intelligence_reports(id) ON DELETE CASCADE,
  CONSTRAINT fk_author_id FOREIGN KEY (author_id) REFERENCES users(id)
);

CREATE TABLE public_tips (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tip_text TEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'new',
  location VARCHAR(255),
  submitted_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  assigned_to UUID,
  reviewed_by UUID,
  converted_to_case_id UUID,
  submitter_name VARCHAR(255),
  submitter_contact VARCHAR(255),
  attachments TEXT[],
  confidential BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_assigned_to FOREIGN KEY (assigned_to) REFERENCES users(id),
  CONSTRAINT fk_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES users(id),
  CONSTRAINT fk_converted_to_case FOREIGN KEY (converted_to_case_id) REFERENCES cases(id)
);

CREATE INDEX idx_public_tips_status ON public_tips(status);
CREATE INDEX idx_public_tips_submitted_date ON public_tips(submitted_date);

CREATE TABLE ci_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ci_number VARCHAR(20) UNIQUE NOT NULL,
  handler_id UUID NOT NULL,
  reliability_rating VARCHAR(10),
  status VARCHAR(50) DEFAULT 'active',
  first_contact_date DATE,
  last_contact_date DATE,
  total_payments DECIMAL(10, 2) DEFAULT 0,
  risk_assessment TEXT,
  notes TEXT,
  archived_date TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_handler_id FOREIGN KEY (handler_id) REFERENCES users(id)
);

CREATE INDEX idx_ci_files_ci_number ON ci_files(ci_number);
CREATE INDEX idx_ci_files_status ON ci_files(status);
CREATE INDEX idx_ci_files_handler ON ci_files(handler_id);

CREATE TABLE ci_contact_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ci_file_id UUID NOT NULL,
  contact_date TIMESTAMP NOT NULL,
  contact_type VARCHAR(100),
  duration_minutes INT,
  location VARCHAR(255),
  intelligence_provided TEXT,
  payment_amount DECIMAL(10, 2),
  handler_notes TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_ci_file_id FOREIGN KEY (ci_file_id) REFERENCES ci_files(id) ON DELETE CASCADE
);

CREATE TABLE uc_aliases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  alias_name VARCHAR(255) NOT NULL,
  investigator_id UUID NOT NULL,
  status VARCHAR(50) DEFAULT 'active',
  cover_purpose TEXT,
  target_organization UUID,
  target_person UUID,
  related_operations UUID[],
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_investigator_id FOREIGN KEY (investigator_id) REFERENCES personnel(id),
  CONSTRAINT fk_target_organization FOREIGN KEY (target_organization) REFERENCES organizations(id),
  CONSTRAINT fk_target_person FOREIGN KEY (target_person) REFERENCES people(id)
);

CREATE TABLE uc_operations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_number VARCHAR(50) UNIQUE NOT NULL,
  title VARCHAR(255) NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'planning',
  authorized_by UUID,
  authorization_date TIMESTAMP,
  lead_investigator_id UUID,
  target_organization UUID,
  target_person UUID,
  start_date DATE,
  end_date DATE,
  assigned_investigators UUID[],
  operational_notes TEXT,
  compromise_details TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_authorized_by FOREIGN KEY (authorized_by) REFERENCES users(id),
  CONSTRAINT fk_lead_investigator FOREIGN KEY (lead_investigator_id) REFERENCES personnel(id),
  CONSTRAINT fk_target_organization FOREIGN KEY (target_organization) REFERENCES organizations(id),
  CONSTRAINT fk_target_person FOREIGN KEY (target_person) REFERENCES people(id)
);

CREATE INDEX idx_uc_operations_status ON uc_operations(status);
CREATE INDEX idx_uc_operations_operation_number ON uc_operations(operation_number);

CREATE TABLE map_marker_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_name VARCHAR(255) NOT NULL,
  is_standard BOOLEAN DEFAULT true,
  description TEXT,
  color VARCHAR(10),
  icon_name VARCHAR(100),
  created_by UUID,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE map_markers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  title VARCHAR(255) NOT NULL,
  description TEXT,
  classification VARCHAR(50) DEFAULT 'cid_internal',
  related_organization UUID,
  related_person UUID,
  related_case UUID,
  submitted_by UUID,
  approved_by UUID,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_category_id FOREIGN KEY (category_id) REFERENCES map_marker_categories(id),
  CONSTRAINT fk_related_organization FOREIGN KEY (related_organization) REFERENCES organizations(id),
  CONSTRAINT fk_related_person FOREIGN KEY (related_person) REFERENCES people(id),
  CONSTRAINT fk_related_case FOREIGN KEY (related_case) REFERENCES cases(id),
  CONSTRAINT fk_submitted_by FOREIGN KEY (submitted_by) REFERENCES users(id),
  CONSTRAINT fk_approved_by FOREIGN KEY (approved_by) REFERENCES users(id)
);

CREATE INDEX idx_map_markers_category ON map_markers(category_id);
CREATE INDEX idx_map_markers_coordinates ON map_markers(latitude, longitude);
CREATE INDEX idx_map_markers_status ON map_markers(status);

CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID,
  event_type VARCHAR(100) NOT NULL,
  description TEXT,
  record_type VARCHAR(100),
  record_id UUID,
  ip_address VARCHAR(45),
  user_agent TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_user ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_event_type ON audit_logs(event_type);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX idx_audit_logs_record ON audit_logs(record_type, record_id);

CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  notification_type VARCHAR(100) NOT NULL,
  title VARCHAR(255) NOT NULL,
  message TEXT,
  related_record_type VARCHAR(100),
  related_record_id UUID,
  is_read BOOLEAN DEFAULT false,
  priority VARCHAR(50) DEFAULT 'normal',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP,
  CONSTRAINT fk_user_id FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX idx_notifications_user ON notifications(user_id);
CREATE INDEX idx_notifications_is_read ON notifications(is_read);
CREATE INDEX idx_notifications_created_at ON notifications(created_at);

CREATE TABLE tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tag_name VARCHAR(255) UNIQUE NOT NULL,
  description TEXT,
  color VARCHAR(10),
  created_by UUID,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_created_by FOREIGN KEY (created_by) REFERENCES users(id)
);

CREATE TABLE tagged_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tag_id UUID NOT NULL,
  record_type VARCHAR(100) NOT NULL,
  record_id UUID NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_tag_id FOREIGN KEY (tag_id) REFERENCES tags(id) ON DELETE CASCADE,
  UNIQUE(tag_id, record_type, record_id)
);

CREATE INDEX idx_tagged_records_record ON tagged_records(record_type, record_id);

CREATE TABLE organization_restrictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  investigator_id UUID NOT NULL,
  organization_id UUID NOT NULL,
  reason VARCHAR(255),
  created_by UUID NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_investigator_id FOREIGN KEY (investigator_id) REFERENCES users(id) ON DELETE CASCADE,
  CONSTRAINT fk_organization_id FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE,
  CONSTRAINT fk_created_by FOREIGN KEY (created_by) REFERENCES users(id),
  UNIQUE(investigator_id, organization_id)
);

CREATE INDEX idx_org_restrictions_investigator ON organization_restrictions(investigator_id);
CREATE INDEX idx_org_restrictions_organization ON organization_restrictions(organization_id);
