// User Roles
const ROLES = {
  PUBLIC: 'public',
  OFFICER: 'officer',
  TRAINEE: 'trainee',
  MEMBER: 'member',
  LEAD_AGENT: 'lead_agent',
  CID_01: 'cid_01',
  CID_02: 'cid_02'
};

// Permission Levels (for hierarchical checks)
const PERMISSION_LEVELS = {
  [ROLES.PUBLIC]: 0,
  [ROLES.OFFICER]: 1,
  [ROLES.TRAINEE]: 2,
  [ROLES.MEMBER]: 3,
  [ROLES.LEAD_AGENT]: 4,
  [ROLES.CID_01]: 5,
  [ROLES.CID_02]: 5
};

// Account Statuses
const ACCOUNT_STATUSES = {
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  DISABLED: 'disabled',
  PENDING: 'pending'
};

// Person Statuses
const PERSON_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  DECEASED: 'deceased',
  UNKNOWN: 'unknown'
};

// Organization Statuses
const ORGANIZATION_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  DISBANDED: 'disbanded',
  UNKNOWN: 'unknown'
};

// Threat Levels
const THREAT_LEVELS = {
  LOW: 'low',
  MODERATE: 'moderate',
  HIGH: 'high',
  CRITICAL: 'critical'
};

// Case Statuses
const CASE_STATUSES = {
  ACTIVE: 'active',
  CLOSED: 'closed',
  COLD: 'cold',
  ARCHIVED: 'archived'
};

// Case Types - CID
const CID_CASE_TYPES = {
  CRIMINAL_INVESTIGATION: 'criminal_investigation',
  DRUG_INVESTIGATION: 'drug_investigation',
  HOMICIDE_INVESTIGATION: 'homicide_investigation',
  ORGANIZED_CRIME: 'organized_crime',
  INTELLIGENCE_INVESTIGATION: 'intelligence_investigation',
  OTHER: 'other'
};

// Case Types - GTF
const GTF_CASE_TYPES = {
  GANG_COMPOUND_RAID: 'gang_compound_raid',
  MAJOR_GANG_INVESTIGATION: 'major_gang_investigation',
  GANG_ENFORCEMENT_OPERATION: 'gang_enforcement_operation',
  ORGANIZED_GANG_ACTIVITY: 'organized_gang_activity',
  OTHER: 'other'
};

// Case Divisions
const CASE_DIVISIONS = {
  CID: 'cid',
  GTF: 'gtf'
};

// Intelligence Classification Levels
const CLASSIFICATION_LEVELS = {
  UNCLASSIFIED: 'unclassified',
  CID_INTERNAL: 'cid_internal',
  SENSITIVE: 'sensitive',
  CONFIDENTIAL: 'confidential',
  HIGHLY_CONFIDENTIAL: 'highly_confidential'
};

// Classification Level Hierarchy (for access control)
const CLASSIFICATION_HIERARCHY = {
  [CLASSIFICATION_LEVELS.UNCLASSIFIED]: 0,
  [CLASSIFICATION_LEVELS.CID_INTERNAL]: 1,
  [CLASSIFICATION_LEVELS.SENSITIVE]: 2,
  [CLASSIFICATION_LEVELS.CONFIDENTIAL]: 3,
  [CLASSIFICATION_LEVELS.HIGHLY_CONFIDENTIAL]: 4
};

// Intelligence Report Statuses
const INTELLIGENCE_STATUSES = {
  DRAFT: 'draft',
  PENDING_REVIEW: 'pending_review',
  APPROVED: 'approved',
  REJECTED: 'rejected'
};

// Tip Statuses
const TIP_STATUSES = {
  NEW: 'new',
  UNDER_REVIEW: 'under_review',
  ASSIGNED: 'assigned',
  ACTIONABLE: 'actionable',
  UNSUBSTANTIATED: 'unsubstantiated',
  CLOSED: 'closed',
  CONVERTED_TO_CASE: 'converted_to_case'
};

// Evidence Statuses
const EVIDENCE_STATUSES = {
  IN_EVIDENCE: 'in_evidence',
  RELEASED: 'released',
  TRANSFERRED: 'transferred',
  DESTROYED: 'destroyed',
  LOST_MISSING: 'lost_missing'
};

// CI Reliability Ratings
const CI_RELIABILITY = {
  A: 'a', // Highly Reliable
  B: 'b', // Usually Reliable
  C: 'c', // Reliability Unknown
  D: 'd', // Generally Unreliable
  E: 'e'  // Unreliable
};

// UC Operation Statuses
const UC_STATUSES = {
  PLANNING: 'planning',
  ACTIVE: 'active',
  SUSPENDED: 'suspended',
  COMPROMISED: 'compromised',
  COMPLETED: 'completed',
  TERMINATED: 'terminated',
  ARCHIVED: 'archived'
};

// UC Alias Statuses
const UC_ALIAS_STATUSES = {
  ACTIVE: 'active',
  RETIRED: 'retired'
};

// Person Relationship Types
const RELATIONSHIP_TYPES = {
  FAMILY: 'family',
  ASSOCIATE: 'associate',
  CRIMINAL_ASSOCIATE: 'criminal_associate',
  RIVAL: 'rival',
  BUSINESS_PARTNER: 'business_partner',
  ORG_SUPERIOR: 'org_superior',
  ORG_SUBORDINATE: 'org_subordinate',
  OTHER: 'other',
  UNKNOWN: 'unknown'
};

// Person Organization Affiliation Types
const AFFILIATION_TYPES = {
  CURRENT: 'current',
  FORMER: 'former',
  ASSOCIATE: 'associate',
  OTHER: 'other'
};

// Organization Member Statuses
const ORG_MEMBER_STATUSES = {
  ACTIVE_MEMBER: 'active_member',
  PROSPECTIVE_MEMBER: 'prospective_member',
  ASSOCIATE: 'associate',
  INACTIVE: 'inactive',
  FORMER_MEMBER: 'former_member',
  UNKNOWN: 'unknown'
};

// Trainee Probation Statuses
const PROBATION_STATUSES = {
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  TERMINATED: 'terminated'
};

// Personnel Positions
const PERSONNEL_POSITIONS = {
  CID_01: 'cid_01',
  CID_02: 'cid_02',
  LEAD_AGENT: 'lead_agent',
  DETECTIVE: 'detective',
  AGENT: 'agent',
  TRAINEE: 'trainee'
};

// Trainee Competencies
const TRAINEE_COMPETENCIES = [
  'Criminal Law Knowledge',
  'Investigation Procedures',
  'Evidence Collection',
  'Report Writing',
  'Interview Techniques',
  'Case Management',
  'Legal Compliance'
];

// Audit Event Types
const AUDIT_EVENTS = {
  LOGIN: 'login',
  LOGOUT: 'logout',
  RECORD_VIEWED: 'record_viewed',
  RECORD_CREATED: 'record_created',
  RECORD_UPDATED: 'record_updated',
  RECORD_DELETED: 'record_deleted',
  FILE_UPLOADED: 'file_uploaded',
  FILE_DOWNLOADED: 'file_downloaded',
  CASE_ASSIGNED: 'case_assigned',
  PERSONNEL_CHANGED: 'personnel_changed',
  CI_FILE_ACCESSED: 'ci_file_accessed',
  INTELLIGENCE_ACCESSED: 'intelligence_accessed',
  CLASSIFICATION_CHANGED: 'classification_changed',
  MAP_MARKER_CREATED: 'map_marker_created',
  MAP_MARKER_UPDATED: 'map_marker_updated',
  MAP_MARKER_DELETED: 'map_marker_deleted',
  PERMISSION_CHANGED: 'permission_changed',
  ORGANIZATION_RESTRICTION: 'organization_restriction',
  ACCOUNT_DISABLED: 'account_disabled',
  ACCOUNT_SUSPENDED: 'account_suspended',
  PASSWORD_RESET: 'password_reset',
  FORCE_LOGOUT: 'force_logout',
  SECURITY_ALERT: 'security_alert'
};

// Map Marker Categories (Standard)
const MAP_MARKER_CATEGORIES = {
  ORG_TERRITORY: 'org_territory',
  DRUG_GROW: 'drug_grow',
  DRUG_LAB: 'drug_lab',
  BLACK_MARKET: 'black_market',
  ORG_MEETING: 'org_meeting_location',
  RESIDENCE: 'member_residence',
  STASH_HOUSE: 'stash_house',
  SURVEILLANCE: 'surveillance_location',
  SAFE_HOUSE: 'safe_house',
  CRIME_SCENE: 'crime_scene',
  UC_LOCATION: 'undercover_location',
  OTHER: 'other'
};

// Notification Types
const NOTIFICATION_TYPES = {
  CASE_ASSIGNED: 'case_assigned',
  CASE_ADDED: 'case_added',
  CASE_REMOVED: 'case_removed',
  CASE_STATUS_CHANGED: 'case_status_changed',
  INTELLIGENCE_REVIEW: 'intelligence_review',
  CLASSIFICATION_APPROVAL: 'classification_approval',
  NEW_TIP: 'new_tip',
  TIP_ASSIGNED: 'tip_assigned',
  EVIDENCE_ASSIGNED: 'evidence_assigned',
  EVIDENCE_TRANSFER: 'evidence_transfer',
  MAP_REQUEST_SUBMITTED: 'map_request_submitted',
  MAP_REQUEST_APPROVED: 'map_request_approved',
  MAP_REQUEST_REJECTED: 'map_request_rejected',
  PERSONNEL_CHANGED: 'personnel_changed',
  DEVELOPMENT_GOAL_UPDATE: 'development_goal_update',
  UC_AUTHORIZATION: 'uc_authorization',
  UC_CHANGED: 'uc_changed',
  SECURITY_ALERT: 'security_alert'
};

module.exports = {
  ROLES,
  PERMISSION_LEVELS,
  ACCOUNT_STATUSES,
  PERSON_STATUSES,
  ORGANIZATION_STATUSES,
  THREAT_LEVELS,
  CASE_STATUSES,
  CID_CASE_TYPES,
  GTF_CASE_TYPES,
  CASE_DIVISIONS,
  CLASSIFICATION_LEVELS,
  CLASSIFICATION_HIERARCHY,
  INTELLIGENCE_STATUSES,
  TIP_STATUSES,
  EVIDENCE_STATUSES,
  CI_RELIABILITY,
  UC_STATUSES,
  UC_ALIAS_STATUSES,
  RELATIONSHIP_TYPES,
  AFFILIATION_TYPES,
  ORG_MEMBER_STATUSES,
  PROBATION_STATUSES,
  PERSONNEL_POSITIONS,
  TRAINEE_COMPETENCIES,
  AUDIT_EVENTS,
  MAP_MARKER_CATEGORIES,
  NOTIFICATION_TYPES
};
