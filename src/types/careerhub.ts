export type UserRole = 'candidate' | 'recruiter';

export type WorkMode = 'Remote' | 'Hybrid' | 'On-site';
export type EmploymentType = 'Full-time' | 'Part-time' | 'Contract' | 'Internship';
export type ExperienceLevel = 'Entry' | 'Mid' | 'Senior' | 'Lead';
export type JobStatus = 'Active' | 'Paused' | 'Closed';
export type ApplicationStatus =
  | 'Applied'
  | 'Under Review'
  | 'Shortlisted'
  | 'Rejected'
  | 'Selected';

export interface UserAccount {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CandidateProfile {
  uid: string;
  fullName: string;
  headline: string;
  location: string;
  bio?: string;
  skills: string[];
  experienceYears: number;
  experienceSummary?: string;
  education?: string;
  portfolioUrl?: string;
  activeResumeId?: string;
  activeResumeName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface RecruiterProfile {
  uid: string;
  fullName: string;
  jobTitle: string;
  companyId?: string;
  companyName?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Company {
  id: string;
  ownerId: string;
  name: string;
  industry: string;
  location: string;
  size: string;
  website?: string;
  description: string;
  foundedYear?: number;
  logoInitials: string;
  accentColor: string;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Job {
  id: string;
  recruiterId: string;
  companyId: string;
  companyName: string;
  companyIndustry: string;
  title: string;
  category: string;
  location: string;
  workMode: WorkMode;
  employmentType: EmploymentType;
  experienceLevel: ExperienceLevel;
  salaryMin: number;
  salaryMax: number;
  currency: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  status: JobStatus;
  applicantsCount: number;
  isFeatured: boolean;
  isDemo?: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Application {
  id: string;
  jobId: string;
  jobTitle: string;
  companyId: string;
  companyName: string;
  recruiterId: string;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidateHeadline: string;
  candidateSkills: string[];
  resumeId: string;
  resumeFileName: string;
  resumeUrl: string;
  coverNote: string;
  status: ApplicationStatus;
  recruiterNotes?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ResumeRecord {
  id: string;
  candidateId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  downloadPath: string;
  summary?: string;
  isDefault: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SavedJob {
  id: string;
  candidateId: string;
  jobId: string;
  jobTitle: string;
  companyName: string;
  location: string;
  employmentType: string;
  salaryRange: string;
  createdAt?: unknown;
}

export const FIELD_LIMITS = {
  fullNameMax: 120,
  headlineMax: 160,
  locationMax: 120,
  bioMax: 2000,
  experienceSummaryMax: 2500,
  educationMax: 500,
  portfolioUrlMax: 300,
  companyNameMax: 140,
  industryMax: 80,
  companyDescMax: 2500,
  jobTitleMax: 140,
  jobDescMax: 6000,
  coverNoteMax: 2500,
  recruiterNotesMax: 1000,
  skillsMaxCount: 25,
  jobListMaxCount: 15,
};
