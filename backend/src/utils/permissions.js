// Permission Helper Functions
const { ROLES, PERMISSION_LEVELS, CLASSIFICATION_HIERARCHY, CLASSIFICATION_LEVELS } = require('../config/constants');

const checkPermission = (userRole, requiredPermission) => {
  const userLevel = PERMISSION_LEVELS[userRole] || 0;
  const requiredLevel = PERMISSION_LEVELS[requiredPermission] || 0;
  return userLevel >= requiredLevel;
};

const canAccessClassification = (userRole, classificationLevel) => {
  const { HIGHLY_CONFIDENTIAL, CONFIDENTIAL } = CLASSIFICATION_LEVELS;
  
  // CID 01/02 can access everything
  if ([ROLES.CID_01, ROLES.CID_02].includes(userRole)) {
    return true;
  }

  // Public cannot access classified information
  if (userRole === ROLES.PUBLIC) {
    return classificationLevel === CLASSIFICATION_LEVELS.UNCLASSIFIED;
  }

  // Officers cannot access highly classified
  if (userRole === ROLES.OFFICER) {
    return classificationLevel !== CLASSIFICATION_LEVELS.HIGHLY_CONFIDENTIAL && 
           classificationLevel !== CLASSIFICATION_LEVELS.CONFIDENTIAL;
  }

  // Trainees cannot access confidential or highly classified
  if (userRole === ROLES.TRAINEE) {
    return classificationLevel === CLASSIFICATION_LEVELS.UNCLASSIFIED || 
           classificationLevel === CLASSIFICATION_LEVELS.CID_INTERNAL;
  }

  // Members and Lead Agents can access sensitive and below
  return classificationLevel !== CLASSIFICATION_LEVELS.HIGHLY_CONFIDENTIAL && 
         classificationLevel !== CLASSIFICATION_LEVELS.CONFIDENTIAL;
};

const requiresApproval = (classificationLevel) => {
  return [CLASSIFICATION_LEVELS.CONFIDENTIAL, CLASSIFICATION_LEVELS.HIGHLY_CONFIDENTIAL].includes(classificationLevel);
};

const canApproveClassification = (userRole, classificationLevel) => {
  // Only CID 01/02 can approve confidential and highly confidential
  if ([CLASSIFICATION_LEVELS.CONFIDENTIAL, CLASSIFICATION_LEVELS.HIGHLY_CONFIDENTIAL].includes(classificationLevel)) {
    return [ROLES.CID_01, ROLES.CID_02].includes(userRole);
  }

  // Lead Agents can approve sensitive
  if (classificationLevel === CLASSIFICATION_LEVELS.SENSITIVE) {
    return [ROLES.LEAD_AGENT, ROLES.CID_01, ROLES.CID_02].includes(userRole);
  }

  return true; // No approval needed for lower levels
};

const canManageCases = (userRole) => {
  return [ROLES.CID_01, ROLES.CID_02, ROLES.LEAD_AGENT, ROLES.MEMBER].includes(userRole);
};

const canManagePersonnel = (userRole) => {
  return [ROLES.CID_01, ROLES.CID_02].includes(userRole);
};

const canAccessCI = (userRole) => {
  return [ROLES.CID_01, ROLES.CID_02].includes(userRole);
};

const canAccessUC = (userRole) => {
  return [ROLES.CID_01, ROLES.CID_02].includes(userRole);
};

const canViewAuditLogs = (userRole) => {
  return [ROLES.CID_01, ROLES.CID_02].includes(userRole);
};

module.exports = {
  checkPermission,
  canAccessClassification,
  requiresApproval,
  canApproveClassification,
  canManageCases,
  canManagePersonnel,
  canAccessCI,
  canAccessUC,
  canViewAuditLogs
};
