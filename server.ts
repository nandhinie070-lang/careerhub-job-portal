import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { z } from 'zod';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, type DecodedIdToken } from 'firebase-admin/auth';
import firebaseConfig from './firebase-applet-config.json';

dotenv.config();

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Initialize Firebase Admin solely for cryptographic ID token verification (zero IAM needed)
const adminApp = getApps().length
  ? getApp()
  : initializeApp({ projectId: firebaseConfig.projectId });
const adminAuth = getAuth(adminApp);

const UPLOADS_ROOT = path.resolve(process.cwd(), 'uploads');
const RESUMES_DIR = path.resolve(UPLOADS_ROOT, 'resumes');
const INDEX_FILE = path.resolve(UPLOADS_ROOT, 'resumes-index.json');

fs.mkdirSync(RESUMES_DIR, { recursive: true });

interface ResumeIndexEntry {
  resumeId: string;
  candidateId: string;
  fileName: string;
  storedName: string;
  mimeType: string;
  fileSize: number;
  authorizedRecruiters: string[];
  createdAt: string;
}

function readResumeIndex(): Record<string, ResumeIndexEntry> {
  try {
    if (!fs.existsSync(INDEX_FILE)) {
      return {};
    }
    const raw = fs.readFileSync(INDEX_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return typeof parsed === 'object' && parsed !== null ? parsed : {};
  } catch {
    return {};
  }
}

function writeResumeIndex(index: Record<string, ResumeIndexEntry>): void {
  fs.writeFileSync(INDEX_FILE, JSON.stringify(index, null, 2), 'utf-8');
}

interface AuthedRequest extends Request {
  authUser?: DecodedIdToken;
}

async function requireFirebaseAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required' });
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing bearer token' });
    return;
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.authUser = decoded;
    next();
  } catch (err) {
    console.error('Token verification failed:', err);
    res.status(401).json({ error: 'Invalid or expired authentication token' });
  }
}

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.doc', '.docx', '.txt']);
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB

function validateMagicBytes(buffer: Buffer, ext: string): boolean {
  if (buffer.length === 0) return false;
  if (ext === '.pdf') {
    return buffer.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (ext === '.docx') {
    // ZIP magic bytes: PK\x03\x04
    return buffer.length >= 4 && buffer[0] === 0x50 && buffer[1] === 0x4b;
  }
  if (ext === '.doc') {
    // OLE2 compound doc header D0 CF 11 E0
    return (
      buffer.length >= 4 &&
      buffer[0] === 0xd0 &&
      buffer[1] === 0xcf &&
      buffer[2] === 0x11 &&
      buffer[3] === 0xe0
    );
  }
  if (ext === '.txt') {
    // Reject binary null bytes in plain text resumes
    return !buffer.includes(0x00);
  }
  return false;
}

const uploadSchema = z.object({
  fileName: z.string().trim().min(1).max(180),
  mimeType: z.string().trim().min(1).max(120),
  contentBase64: z.string().min(1).max(7_500_000),
});

const authorizeSchema = z.object({
  resumeId: z.string().regex(/^[a-zA-Z0-9_-]{4,128}$/),
  recruiterId: z.string().regex(/^[a-zA-Z0-9_-]{4,128}$/),
});

const contactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(254),
  subject: z.string().trim().min(2).max(160),
  message: z.string().trim().min(10).max(2000),
});

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '8mb' }));

  // Health check
  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ status: 'ok', service: 'careerhub-api' });
  });

  // Upload and validate resume file securely
  app.post('/api/resumes/upload', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const parsed = uploadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid resume upload payload', details: parsed.error.flatten() });
      return;
    }

    const uid = req.authUser!.uid;
    const rawName = path.basename(parsed.data.fileName).replace(/[^a-zA-Z0-9._ -]/g, '_');
    const ext = path.extname(rawName).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext) || !ALLOWED_MIME_TYPES.has(parsed.data.mimeType)) {
      res.status(400).json({ error: 'Unsupported file type. Upload PDF, DOC, DOCX, or TXT files.' });
      return;
    }

    const base64Body = parsed.data.contentBase64.includes(',')
      ? parsed.data.contentBase64.split(',')[1] ?? ''
      : parsed.data.contentBase64;
    const buffer = Buffer.from(base64Body, 'base64');

    if (buffer.length === 0 || buffer.length > MAX_RESUME_BYTES) {
      res.status(400).json({ error: 'Resume file size must be between 1 byte and 5 MB.' });
      return;
    }

    if (!validateMagicBytes(buffer, ext)) {
      res.status(400).json({ error: 'File contents do not match the declared file extension.' });
      return;
    }

    const resumeId = `res_${crypto.randomBytes(8).toString('hex')}`;
    const storedName = `${uid}_${resumeId}${ext}`;
    const resolvedTarget = path.resolve(RESUMES_DIR, storedName);

    if (!resolvedTarget.startsWith(RESUMES_DIR + path.sep)) {
      res.status(400).json({ error: 'Invalid storage path' });
      return;
    }

    fs.writeFileSync(resolvedTarget, buffer);

    const index = readResumeIndex();
    index[resumeId] = {
      resumeId,
      candidateId: uid,
      fileName: rawName,
      storedName,
      mimeType: parsed.data.mimeType,
      fileSize: buffer.length,
      authorizedRecruiters: [],
      createdAt: new Date().toISOString(),
    };
    writeResumeIndex(index);

    res.status(201).json({
      resumeId,
      fileName: rawName,
      mimeType: parsed.data.mimeType,
      fileSize: buffer.length,
      downloadPath: `/api/resumes/${resumeId}/download`,
    });
  });

  // Authorize a recruiter to download a resume upon job application
  app.post('/api/resumes/authorize', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const parsed = authorizeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Invalid authorization request' });
      return;
    }

    const uid = req.authUser!.uid;
    const index = readResumeIndex();
    const entry = index[parsed.data.resumeId];
    if (!entry) {
      res.status(404).json({ error: 'Resume not found' });
      return;
    }
    if (entry.candidateId !== uid) {
      res.status(403).json({ error: 'Only the resume owner can grant recruiter access' });
      return;
    }

    if (!entry.authorizedRecruiters.includes(parsed.data.recruiterId)) {
      entry.authorizedRecruiters.push(parsed.data.recruiterId);
      writeResumeIndex(index);
    }

    res.json({ ok: true });
  });

  // Secure authenticated resume download
  app.get('/api/resumes/:resumeId/download', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const resumeId = String(req.params.resumeId || '');
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(resumeId)) {
      res.status(400).json({ error: 'Invalid resume identifier' });
      return;
    }

    const uid = req.authUser!.uid;
    const index = readResumeIndex();
    const entry = index[resumeId];
    if (!entry) {
      res.status(404).json({ error: 'Resume file is not available on this server instance.' });
      return;
    }

    const isAllowed =
      entry.candidateId === uid || entry.authorizedRecruiters.includes(uid);
    if (!isAllowed) {
      res.status(403).json({ error: 'You are not authorized to access this resume.' });
      return;
    }

    const resolvedFile = path.resolve(RESUMES_DIR, entry.storedName);
    if (!resolvedFile.startsWith(RESUMES_DIR + path.sep) || !fs.existsSync(resolvedFile)) {
      res.status(404).json({ error: 'Resume file not found' });
      return;
    }

    res.setHeader('Content-Type', entry.mimeType);
    res.setHeader('Content-Disposition', `attachment; filename="${entry.fileName.replace(/"/g, '')}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolvedFile);
  });

  // Delete uploaded resume file
  app.delete('/api/resumes/:resumeId', requireFirebaseAuth, (req: AuthedRequest, res: Response) => {
    const resumeId = String(req.params.resumeId || '');
    if (!/^[a-zA-Z0-9_-]{4,128}$/.test(resumeId)) {
      res.status(400).json({ error: 'Invalid resume identifier' });
      return;
    }

    const uid = req.authUser!.uid;
    const index = readResumeIndex();
    const entry = index[resumeId];
    if (!entry) {
      res.json({ ok: true });
      return;
    }
    if (entry.candidateId !== uid) {
      res.status(403).json({ error: 'Forbidden' });
      return;
    }

    const resolvedFile = path.resolve(RESUMES_DIR, entry.storedName);
    if (resolvedFile.startsWith(RESUMES_DIR + path.sep) && fs.existsSync(resolvedFile)) {
      fs.unlinkSync(resolvedFile);
    }
    delete index[resumeId];
    writeResumeIndex(index);
    res.json({ ok: true });
  });

  // Public contact endpoint with Zod validation
  app.post('/api/contact', (req: Request, res: Response) => {
    const parsed = contactSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'Please complete all required fields accurately.' });
      return;
    }
    res.status(201).json({
      ok: true,
      ticketId: `CH-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      receivedAt: new Date().toISOString(),
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CAREERHUB server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CAREERHUB server:', err);
  process.exit(1);
});
