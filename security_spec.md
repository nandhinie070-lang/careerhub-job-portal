# CareerHub Security Specification

## 1. Data Invariants
1. **Identity Isolation**: A user document in `/users/{userId}` can only be read or created by `request.auth.uid == userId`, and `role` (`candidate` | `recruiter`) is immutable after initial creation.
2. **PII Protection**: Personal email addresses and account records stay inside `/users/{userId}` (owner-only read) and individual `/applications/{applicationId}` documents (visible only to `candidateId` or `recruiterId`). Public `/companies` and `/jobs` collections never expose personal PII.
3. **Recruiter Ownership**: Only a verified recruiter (`exists(/databases/$(database)/documents/recruiterProfiles/$(request.auth.uid))`) may create companies (`ownerId == uid`) or jobs (`recruiterId == uid`) referencing a company they own.
4. **Duplicate Application Prevention**: Every document in `/applications/{applicationId}` uses composite key `${jobId}_${candidateId}`. Create fails if the application already exists or if `jobId` does not exist.
5. **Atomic Applicant Counter**: Candidates incrementing `applicantsCount` on `/jobs/{jobId}` can only increase it by `+1` while simultaneously creating `/applications/${jobId}_${uid}` (`existsAfter`).
6. **Terminal State Locking**: Once an application reaches `'Rejected'` or `'Selected'`, non-admin updates are blocked to preserve hiring audit integrity.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Job Write**: Creating `/jobs/job_1` with `request.auth == null` -> `PERMISSION_DENIED`.
2. **Role Self-Escalation**: Updating `/users/{uid}` changing `role` from `candidate` to `recruiter` -> `PERMISSION_DENIED`.
3. **Ghost Field Injection**: Creating `/jobs/job_1` with extra field `isAdminApproved: true` -> `PERMISSION_DENIED`.
4. **Identity Spoofing on Application**: Candidate A creates `/applications/job1_candB` with `candidateId: "candB"` -> `PERMISSION_DENIED`.
5. **Duplicate Application Bypass**: Candidate creates `/applications/random_uuid` instead of `${jobId}_${uid}` -> `PERMISSION_DENIED`.
6. **Status Shortcutting on Create**: Candidate submits `/applications/job1_candA` with `status: "Selected"` -> `PERMISSION_DENIED`.
7. **Unauthorized Status Update**: Candidate updates own `/applications/job1_candA` changing `status` to `"Shortlisted"` -> `PERMISSION_DENIED`.
8. **Terminal State Reversal**: Recruiter updates `/applications/job1_candA` from `"Rejected"` back to `"Shortlisted"` -> `PERMISSION_DENIED`.
9. **Orphaned Job Creation**: Recruiter creates `/jobs/job_9` pointing to nonexistent `companyId: "fake_co"` -> `PERMISSION_DENIED`.
10. **Cross-Recruiter Job Hijack**: Recruiter B updates or deletes Recruiter A's `/jobs/job_1` -> `PERMISSION_DENIED`.
11. **ID Poisoning**: Creating `/resumes/` with a 500-character ID or invalid symbols `../etc` -> `PERMISSION_DENIED`.
12. **PII Scraping**: Signed-in user runs `list` on `/users` or `/applications` without ownership/recruiter filter -> `PERMISSION_DENIED`.
