import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { authFetch, db, handleFirestoreError, OperationType } from './firebase.ts';
import { DEMO_COMPANIES, DEMO_JOBS } from '../data/demoCatalog.ts';
import type {
  Application,
  ApplicationStatus,
  CandidateProfile,
  Company,
  Job,
  RecruiterProfile,
  ResumeRecord,
  SavedJob,
  UserAccount,
  UserRole,
} from '../types/careerhub.ts';
import { FIELD_LIMITS } from '../types/careerhub.ts';

function clampStr(value: string | undefined, maxLen: number): string {
  return (value ?? '').trim().slice(0, maxLen);
}

function clampList(values: string[] | undefined, maxItems: number, maxLen = 80): string[] {
  if (!Array.isArray(values)) return [];
  return values
    .map((v) => v.trim().slice(0, maxLen))
    .filter(Boolean)
    .slice(0, maxItems);
}

export async function fetchUserAccount(uid: string): Promise<UserAccount | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    return snap.exists() ? (snap.data() as UserAccount) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchCandidateProfile(uid: string): Promise<CandidateProfile | null> {
  const path = `candidateProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'candidateProfiles', uid));
    return snap.exists() ? (snap.data() as CandidateProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchRecruiterProfile(uid: string): Promise<RecruiterProfile | null> {
  const path = `recruiterProfiles/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'recruiterProfiles', uid));
    return snap.exists() ? (snap.data() as RecruiterProfile) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function bootstrapUserProfile(params: {
  uid: string;
  email: string;
  fullName: string;
  role: UserRole;
  avatarUrl?: string;
  jobTitle?: string;
  companyName?: string;
}): Promise<UserAccount> {
  const { uid, email, fullName, role, avatarUrl, jobTitle, companyName } = params;
  const userRef = doc(db, 'users', uid);

  try {
    const existing = await getDoc(userRef);
    if (existing.exists()) {
      return existing.data() as UserAccount;
    }

    const batch = writeBatch(db);
    const cleanName = clampStr(fullName || email.split('@')[0] || 'Member', FIELD_LIMITS.fullNameMax);
    const userPayload: Record<string, unknown> = {
      uid,
      email: clampStr(email, 254),
      fullName: cleanName,
      role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    if (avatarUrl) {
      userPayload.avatarUrl = clampStr(avatarUrl, 500);
    }
    batch.set(userRef, userPayload);

    if (role === 'candidate') {
      const candRef = doc(db, 'candidateProfiles', uid);
      batch.set(candRef, {
        uid,
        fullName: cleanName,
        headline: 'Open to Engineering & Product Opportunities',
        location: 'Remote',
        bio: '',
        skills: ['TypeScript', 'React', 'Node.js'],
        experienceYears: 1,
        experienceSummary: '',
        education: '',
        portfolioUrl: '',
        activeResumeId: '',
        activeResumeName: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const recRef = doc(db, 'recruiterProfiles', uid);
      batch.set(recRef, {
        uid,
        fullName: cleanName,
        jobTitle: clampStr(jobTitle || 'Talent Acquisition Lead', 120),
        companyId: '',
        companyName: clampStr(companyName || '', FIELD_LIMITS.companyNameMax),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    const created = await getDoc(userRef);
    return created.data() as UserAccount;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
  }
}

export async function updateCandidateProfile(
  uid: string,
  updates: Partial<CandidateProfile>,
): Promise<void> {
  const path = `candidateProfiles/${uid}`;
  try {
    await updateDoc(doc(db, 'candidateProfiles', uid), {
      fullName: clampStr(updates.fullName, FIELD_LIMITS.fullNameMax),
      headline: clampStr(updates.headline, FIELD_LIMITS.headlineMax),
      location: clampStr(updates.location, FIELD_LIMITS.locationMax),
      bio: clampStr(updates.bio, FIELD_LIMITS.bioMax),
      skills: clampList(updates.skills, FIELD_LIMITS.skillsMaxCount, 40),
      experienceYears: Math.max(0, Math.min(60, Number(updates.experienceYears) || 0)),
      experienceSummary: clampStr(updates.experienceSummary, FIELD_LIMITS.experienceSummaryMax),
      education: clampStr(updates.education, FIELD_LIMITS.educationMax),
      portfolioUrl: clampStr(updates.portfolioUrl, FIELD_LIMITS.portfolioUrlMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listPublicJobs(maxCount = 50): Promise<Job[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, 'jobs'), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Job);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function listPublicCompanies(maxCount = 40): Promise<Company[]> {
  const path = 'companies';
  try {
    const q = query(collection(db, 'companies'), orderBy('createdAt', 'desc'), limit(maxCount));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Company);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getJobById(jobId: string): Promise<Job | null> {
  const path = `jobs/${jobId}`;
  try {
    const snap = await getDoc(doc(db, 'jobs', jobId));
    return snap.exists() ? (snap.data() as Job) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function upsertRecruiterCompany(params: {
  uid: string;
  companyId?: string;
  name: string;
  industry: string;
  location: string;
  size: string;
  website?: string;
  description: string;
  foundedYear?: number;
}): Promise<Company> {
  const id = params.companyId && params.companyId.trim() ? params.companyId : `comp_${params.uid.slice(0, 12)}_${Date.now().toString(36)}`;
  const path = `companies/${id}`;
  const cleanName = clampStr(params.name, FIELD_LIMITS.companyNameMax);
  const words = cleanName.split(/\s+/).filter(Boolean);
  const logoInitials =
    words.length >= 2
      ? `${words[0][0]}${words[1][0]}`.toUpperCase()
      : cleanName.slice(0, 2).toUpperCase() || 'CH';

  try {
    const existing = await getDoc(doc(db, 'companies', id));
    const batch = writeBatch(db);
    if (!existing.exists()) {
      batch.set(doc(db, 'companies', id), {
        id,
        ownerId: params.uid,
        name: cleanName,
        industry: clampStr(params.industry, FIELD_LIMITS.industryMax),
        location: clampStr(params.location, FIELD_LIMITS.locationMax),
        size: clampStr(params.size, 40),
        website: clampStr(params.website, 300),
        description: clampStr(params.description, FIELD_LIMITS.companyDescMax),
        foundedYear: params.foundedYear ? Math.max(1800, Math.min(2030, Math.round(params.foundedYear))) : 2022,
        logoInitials,
        accentColor: '#1d4ed8',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      batch.update(doc(db, 'companies', id), {
        name: cleanName,
        industry: clampStr(params.industry, FIELD_LIMITS.industryMax),
        location: clampStr(params.location, FIELD_LIMITS.locationMax),
        size: clampStr(params.size, 40),
        website: clampStr(params.website, 300),
        description: clampStr(params.description, FIELD_LIMITS.companyDescMax),
        foundedYear: params.foundedYear ? Math.max(1800, Math.min(2030, Math.round(params.foundedYear))) : 2022,
        logoInitials,
        updatedAt: serverTimestamp(),
      });
    }

    batch.update(doc(db, 'recruiterProfiles', params.uid), {
      companyId: id,
      companyName: cleanName,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    const updated = await getDoc(doc(db, 'companies', id));
    return updated.data() as Company;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchRecruiterCompanies(uid: string): Promise<Company[]> {
  const path = 'companies';
  try {
    const q = query(collection(db, 'companies'), where('ownerId', '==', uid), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Company);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createOrUpdateJob(params: {
  recruiterId: string;
  company: Company;
  jobId?: string;
  title: string;
  category: string;
  location: string;
  workMode: Job['workMode'];
  employmentType: Job['employmentType'];
  experienceLevel: Job['experienceLevel'];
  salaryMin: number;
  salaryMax: number;
  currency: string;
  description: string;
  responsibilities: string[];
  requirements: string[];
  skills: string[];
  status: Job['status'];
  isFeatured: boolean;
}): Promise<Job> {
  const id = params.jobId || `job_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `jobs/${id}`;
  const minSal = Math.max(0, Number(params.salaryMin) || 0);
  const maxSal = Math.max(minSal, Number(params.salaryMax) || minSal);

  try {
    if (!params.jobId) {
      await setDoc(doc(db, 'jobs', id), {
        id,
        recruiterId: params.recruiterId,
        companyId: params.company.id,
        companyName: clampStr(params.company.name, FIELD_LIMITS.companyNameMax),
        companyIndustry: clampStr(params.company.industry, FIELD_LIMITS.industryMax),
        title: clampStr(params.title, FIELD_LIMITS.jobTitleMax),
        category: clampStr(params.category, 60),
        location: clampStr(params.location, FIELD_LIMITS.locationMax),
        workMode: params.workMode,
        employmentType: params.employmentType,
        experienceLevel: params.experienceLevel,
        salaryMin: minSal,
        salaryMax: maxSal,
        currency: clampStr(params.currency || 'USD', 8),
        description: clampStr(params.description, FIELD_LIMITS.jobDescMax),
        responsibilities: clampList(params.responsibilities, FIELD_LIMITS.jobListMaxCount, 240),
        requirements: clampList(params.requirements, FIELD_LIMITS.jobListMaxCount, 240),
        skills: clampList(params.skills, FIELD_LIMITS.jobListMaxCount, 40),
        status: params.status,
        applicantsCount: 0,
        isFeatured: Boolean(params.isFeatured),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(doc(db, 'jobs', id), {
        companyName: clampStr(params.company.name, FIELD_LIMITS.companyNameMax),
        companyIndustry: clampStr(params.company.industry, FIELD_LIMITS.industryMax),
        title: clampStr(params.title, FIELD_LIMITS.jobTitleMax),
        category: clampStr(params.category, 60),
        location: clampStr(params.location, FIELD_LIMITS.locationMax),
        workMode: params.workMode,
        employmentType: params.employmentType,
        experienceLevel: params.experienceLevel,
        salaryMin: minSal,
        salaryMax: maxSal,
        currency: clampStr(params.currency || 'USD', 8),
        description: clampStr(params.description, FIELD_LIMITS.jobDescMax),
        responsibilities: clampList(params.responsibilities, FIELD_LIMITS.jobListMaxCount, 240),
        requirements: clampList(params.requirements, FIELD_LIMITS.jobListMaxCount, 240),
        skills: clampList(params.skills, FIELD_LIMITS.jobListMaxCount, 40),
        status: params.status,
        isFeatured: Boolean(params.isFeatured),
        updatedAt: serverTimestamp(),
      });
    }
    const snap = await getDoc(doc(db, 'jobs', id));
    return snap.data() as Job;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteJobPosting(jobId: string): Promise<void> {
  const path = `jobs/${jobId}`;
  try {
    await deleteDoc(doc(db, 'jobs', jobId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchRecruiterJobs(recruiterId: string): Promise<Job[]> {
  const path = 'jobs';
  try {
    const q = query(collection(db, 'jobs'), where('recruiterId', '==', recruiterId), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Job);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function submitJobApplication(params: {
  job: Job;
  candidateId: string;
  candidateName: string;
  candidateEmail: string;
  candidateHeadline: string;
  candidateSkills: string[];
  resumeId: string;
  resumeFileName: string;
  resumeUrl: string;
  coverNote: string;
}): Promise<Application> {
  const applicationId = `${params.job.id}_${params.candidateId}`;
  const appPath = `applications/${applicationId}`;

  try {
    const existing = await getDoc(doc(db, 'applications', applicationId));
    if (existing.exists()) {
      throw new Error('You have already applied to this position.');
    }

    // Grant recruiter download authorization on the backend when a resume file is attached
    if (params.resumeId) {
      await authFetch('/api/resumes/authorize', {
        method: 'POST',
        body: JSON.stringify({
          resumeId: params.resumeId,
          recruiterId: params.job.recruiterId,
        }),
      });
    }

    const batch = writeBatch(db);
    batch.set(doc(db, 'applications', applicationId), {
      id: applicationId,
      jobId: params.job.id,
      jobTitle: clampStr(params.job.title, FIELD_LIMITS.jobTitleMax),
      companyId: params.job.companyId,
      companyName: clampStr(params.job.companyName, FIELD_LIMITS.companyNameMax),
      recruiterId: params.job.recruiterId,
      candidateId: params.candidateId,
      candidateName: clampStr(params.candidateName, FIELD_LIMITS.fullNameMax),
      candidateEmail: clampStr(params.candidateEmail, 254),
      candidateHeadline: clampStr(params.candidateHeadline, FIELD_LIMITS.headlineMax),
      candidateSkills: clampList(params.candidateSkills, FIELD_LIMITS.skillsMaxCount, 40),
      resumeId: clampStr(params.resumeId, 128),
      resumeFileName: clampStr(params.resumeFileName, 180),
      resumeUrl: clampStr(params.resumeUrl, 500),
      coverNote: clampStr(params.coverNote, FIELD_LIMITS.coverNoteMax),
      status: 'Applied',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch.update(doc(db, 'jobs', params.job.id), {
      applicantsCount: (params.job.applicantsCount || 0) + 1,
      updatedAt: serverTimestamp(),
    });

    await batch.commit();
    const created = await getDoc(doc(db, 'applications', applicationId));
    return created.data() as Application;
  } catch (error) {
    if (error instanceof Error && error.message.includes('already applied')) {
      throw error;
    }
    handleFirestoreError(error, OperationType.CREATE, appPath);
  }
}

export async function fetchCandidateApplications(candidateId: string): Promise<Application[]> {
  const path = 'applications';
  try {
    const q = query(
      collection(db, 'applications'),
      where('candidateId', '==', candidateId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Application);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchRecruiterApplications(recruiterId: string): Promise<Application[]> {
  const path = 'applications';
  try {
    const q = query(
      collection(db, 'applications'),
      where('recruiterId', '==', recruiterId),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Application);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateApplicationStatus(params: {
  applicationId: string;
  status: ApplicationStatus;
  recruiterNotes?: string;
}): Promise<void> {
  const path = `applications/${params.applicationId}`;
  try {
    await updateDoc(doc(db, 'applications', params.applicationId), {
      status: params.status,
      recruiterNotes: clampStr(params.recruiterNotes, FIELD_LIMITS.recruiterNotesMax),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function fetchCandidateForRecruiter(candidateId: string): Promise<CandidateProfile | null> {
  return fetchCandidateProfile(candidateId);
}

export async function fetchCandidateSavedJobs(candidateId: string): Promise<SavedJob[]> {
  const path = 'savedJobs';
  try {
    const q = query(
      collection(db, 'savedJobs'),
      where('candidateId', '==', candidateId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as SavedJob);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function toggleSavedJob(params: {
  candidateId: string;
  job: Job;
  currentlySaved: boolean;
}): Promise<boolean> {
  const savedId = `${params.job.id}_${params.candidateId}`;
  const path = `savedJobs/${savedId}`;
  try {
    if (params.currentlySaved) {
      await deleteDoc(doc(db, 'savedJobs', savedId));
      return false;
    }
    const salaryRange = `${params.job.currency} ${(params.job.salaryMin / 1000).toFixed(0)}k–${(params.job.salaryMax / 1000).toFixed(0)}k`;
    await setDoc(doc(db, 'savedJobs', savedId), {
      id: savedId,
      candidateId: params.candidateId,
      jobId: params.job.id,
      jobTitle: clampStr(params.job.title, FIELD_LIMITS.jobTitleMax),
      companyName: clampStr(params.job.companyName, FIELD_LIMITS.companyNameMax),
      location: clampStr(params.job.location, FIELD_LIMITS.locationMax),
      employmentType: clampStr(params.job.employmentType, 40),
      salaryRange: clampStr(salaryRange, 80),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchCandidateResumes(candidateId: string): Promise<ResumeRecord[]> {
  const path = 'resumes';
  try {
    const q = query(collection(db, 'resumes'), where('candidateId', '==', candidateId), limit(20));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as ResumeRecord);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUploadedResumeRecord(params: {
  candidateId: string;
  resumeId: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  downloadPath: string;
  summary?: string;
}): Promise<ResumeRecord> {
  const path = `resumes/${params.resumeId}`;
  try {
    const batch = writeBatch(db);
    batch.set(doc(db, 'resumes', params.resumeId), {
      id: params.resumeId,
      candidateId: params.candidateId,
      fileName: clampStr(params.fileName, 180),
      mimeType: clampStr(params.mimeType, 120),
      fileSize: params.fileSize,
      downloadPath: clampStr(params.downloadPath, 300),
      summary: clampStr(params.summary, 1000),
      isDefault: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'candidateProfiles', params.candidateId), {
      activeResumeId: params.resumeId,
      activeResumeName: clampStr(params.fileName, 180),
      updatedAt: serverTimestamp(),
    });
    await batch.commit();
    const snap = await getDoc(doc(db, 'resumes', params.resumeId));
    return snap.data() as ResumeRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function removeResumeRecord(candidateId: string, resumeId: string): Promise<void> {
  const path = `resumes/${resumeId}`;
  try {
    await authFetch(`/api/resumes/${encodeURIComponent(resumeId)}`, { method: 'DELETE' });
    await deleteDoc(doc(db, 'resumes', resumeId));
    const profile = await fetchCandidateProfile(candidateId);
    if (profile?.activeResumeId === resumeId) {
      await updateDoc(doc(db, 'candidateProfiles', candidateId), {
        activeResumeId: '',
        activeResumeName: '',
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function submitContactInquiry(params: {
  name: string;
  email: string;
  subject: string;
  message: string;
}): Promise<{ ticketId: string }> {
  const resp = await fetch('/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(params),
  });
  const data = await resp.json();
  if (!resp.ok) {
    throw new Error(data.error || 'Failed to submit contact inquiry');
  }

  const msgId = `msg_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  try {
    await setDoc(doc(db, 'contactMessages', msgId), {
      id: msgId,
      name: clampStr(params.name, 120),
      email: clampStr(params.email, 254),
      subject: clampStr(params.subject, 160),
      message: clampStr(params.message, 2000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Contact Firestore archive note:', error);
  }
  return { ticketId: data.ticketId };
}

export async function seedSampleMarketplaceOnce(recruiterUid: string): Promise<boolean> {
  const sentinelRef = doc(db, 'meta', 'demoSeeded');
  try {
    const sentinel = await getDoc(sentinelRef);
    if (sentinel.exists()) {
      return false;
    }

    const batch = writeBatch(db);
    batch.set(sentinelRef, {
      seededBy: recruiterUid,
      createdAt: serverTimestamp(),
    });

    const primaryCompany = DEMO_COMPANIES[0];
    const companyId = `sample_${primaryCompany.id}`;
    batch.set(doc(db, 'companies', companyId), {
      id: companyId,
      ownerId: recruiterUid,
      name: primaryCompany.name,
      industry: primaryCompany.industry,
      location: primaryCompany.location,
      size: primaryCompany.size,
      website: primaryCompany.website || '',
      description: primaryCompany.description,
      foundedYear: primaryCompany.foundedYear || 2020,
      logoInitials: primaryCompany.logoInitials,
      accentColor: primaryCompany.accentColor,
      isDemo: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    for (const sampleJob of DEMO_JOBS.slice(0, 4)) {
      const jobId = `sample_${sampleJob.id}`;
      batch.set(doc(db, 'jobs', jobId), {
        id: jobId,
        recruiterId: recruiterUid,
        companyId,
        companyName: primaryCompany.name,
        companyIndustry: primaryCompany.industry,
        title: sampleJob.title,
        category: sampleJob.category,
        location: sampleJob.location,
        workMode: sampleJob.workMode,
        employmentType: sampleJob.employmentType,
        experienceLevel: sampleJob.experienceLevel,
        salaryMin: sampleJob.salaryMin,
        salaryMax: sampleJob.salaryMax,
        currency: sampleJob.currency,
        description: sampleJob.description,
        responsibilities: sampleJob.responsibilities,
        requirements: sampleJob.requirements,
        skills: sampleJob.skills,
        status: 'Active',
        applicantsCount: 0,
        isFeatured: sampleJob.isFeatured,
        isDemo: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }

    await batch.commit();
    return true;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'meta/demoSeeded');
  }
}
