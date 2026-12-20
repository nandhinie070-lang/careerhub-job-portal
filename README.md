# CAREERHUB — Recruitment & Talent Platform

**Tagline:** *Discover Opportunities. Build Your Future.*

CAREERHUB is a full-stack recruitment platform connecting verified candidates and hiring teams with transparent compensation bands, structured career profiles, secure resume uploads, duplicate-protected job applications, and real-time pipeline tracking.

## Core Capabilities

### Public Experience
- **Home Page**: Animated hero search bar, floating job preview cards, animated platform statistics, featured jobs, discipline categories, popular companies, 3-step workflow, attributable testimonials, and dual-path CTAs.
- **Browse Jobs**: Multi-criteria search by title, skill, company, location, category, employment type, experience level, and work mode.
- **Job Details**: Full role overview, responsibilities, requirements, compensation band, bookmarking, and resume-attached application flow.
- **Companies Directory**: Searchable verified employers with open role counts.
- **About & Contact**: Operating principles and Zod-validated inquiry submission.

### Candidate Portal
- Separate Candidate Registration & Login (`/candidate/register`, `/candidate/login`)
- Editable candidate profile with skills manager, experience summary, education, and portfolio link
- Secure Resume Vault (`/api/resumes/upload` with extension, MIME, magic-byte, and 5 MB size validation)
- Job bookmarking, duplicate-protected applications (`jobId_candidateId`), and live application status tracking (`Applied`, `Under Review`, `Shortlisted`, `Rejected`, `Selected`)

### Recruiter Portal
- Separate Recruiter Registration & Login (`/recruiter/register`, `/recruiter/login`)
- Employer company profile creation and editing
- Job requisition CRUD (create, edit, pause/close, delete)
- Applicant pipeline review, full candidate profile inspection, authorized resume download, recruiter notes, and status progression

## Technology Stack
- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Motion for React, Lucide Icons
- **Backend**: Node.js, Express (`server.ts`), Zod validation, Firebase Admin ID token verification
- **Database & Auth**: Firebase Firestore (with hardened `firestore.rules` and `firebase-blueprint.json`) & Firebase Authentication

## Local Development

1. Install dependencies:
   ```bash
   npm install
   ```
2. Copy `.env.example` to `.env` if setting custom environment variables (never commit `.env`).
3. Start the full-stack server on port 3000:
   ```bash
   npm run dev
   ```
4. Type-check and build for production:
   ```bash
   npm run lint
   npm run build
   ```
