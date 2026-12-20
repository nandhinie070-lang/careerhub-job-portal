/**
 * CareerHub Firestore Security Rules Verification Specification
 * Covers the Dirty Dozen adversarial payloads from security_spec.md.
 */

export interface SecurityTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  expected: 'PERMISSION_DENIED';
  description: string;
}

export const DIRTY_DOZEN_CASES: SecurityTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Job Write',
    collection: 'jobs',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Creating a job document without request.auth must fail.',
  },
  {
    id: 2,
    name: 'Role Self-Escalation',
    collection: 'users',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Candidate updating users/{uid}.role to recruiter must fail.',
  },
  {
    id: 3,
    name: 'Ghost Field Injection',
    collection: 'jobs',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Injecting undeclared fields such as isAdminApproved must fail hasOnly().',
  },
  {
    id: 4,
    name: 'Identity Spoofing on Application',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Setting candidateId to another user UID must fail.',
  },
  {
    id: 5,
    name: 'Duplicate Application Bypass',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Creating application with non-composite ID must fail composite key check.',
  },
  {
    id: 6,
    name: 'Status Shortcutting on Create',
    collection: 'applications',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Creating application with status Selected instead of Applied must fail.',
  },
  {
    id: 7,
    name: 'Unauthorized Status Update',
    collection: 'applications',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Candidate updating own application status to Shortlisted must fail.',
  },
  {
    id: 8,
    name: 'Terminal State Reversal',
    collection: 'applications',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Recruiter updating an application already marked Rejected or Selected must fail.',
  },
  {
    id: 9,
    name: 'Orphaned Job Creation',
    collection: 'jobs',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Creating job referencing a nonexistent companyId must fail exists().',
  },
  {
    id: 10,
    name: 'Cross-Recruiter Job Hijack',
    collection: 'jobs',
    operation: 'update',
    expected: 'PERMISSION_DENIED',
    description: 'Recruiter B updating or deleting Recruiter A job must fail.',
  },
  {
    id: 11,
    name: 'ID Poisoning',
    collection: 'resumes',
    operation: 'create',
    expected: 'PERMISSION_DENIED',
    description: 'Injecting oversized or path-traversal document IDs must fail isValidId().',
  },
  {
    id: 12,
    name: 'PII Scraping',
    collection: 'users',
    operation: 'list',
    expected: 'PERMISSION_DENIED',
    description: 'Listing users or applications without owner/recruiter scope must fail.',
  },
];
