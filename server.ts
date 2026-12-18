import 'dotenv/config';
import express from 'express';
import type { NextFunction, Request, Response } from 'express';
import { GoogleGenAI } from '@google/genai';
import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applicationDefault, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import type { DecodedIdToken } from 'firebase-admin/auth';

const app = express();
const requestedPort = Number(process.env.AI_SERVER_PORT || 8787);
const model = process.env.GEMINI_MODEL || 'gemini-2.5-flash';
const projectRoot = path.dirname(fileURLToPath(import.meta.url));
const firebaseConfigPath = path.join(projectRoot, 'firebase-applet-config.json');
let firebaseConfig: { projectId?: string } = {};
try {
  firebaseConfig = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf8')) as { projectId?: string };
} catch {
  firebaseConfig = {};
}
const firebaseProjectId = process.env.FIREBASE_PROJECT_ID || firebaseConfig.projectId || 'demo-project';
const databasePath = process.env.SQLITE_PATH || path.join(projectRoot, 'data', 'civiclens.sqlite');
fs.mkdirSync(path.dirname(databasePath), { recursive: true });
const database = new DatabaseSync(databasePath);
let adminApp;
try {
  adminApp = getApps().find((candidate) => candidate.name === 'civiclens-api') || initializeApp({
    projectId: firebaseProjectId,
    ...(process.env.FIREBASE_AUTH_EMULATOR_HOST ? {} : { credential: applicationDefault() }),
  }, 'civiclens-api');
} catch {
  adminApp = getApps().find((candidate) => candidate.name === 'civiclens-api') || initializeApp({
    projectId: firebaseProjectId,
  }, 'civiclens-api');
}
const firebaseAuth = getAuth(adminApp);

database.exec('PRAGMA journal_mode = WAL');
database.exec(`
  CREATE TABLE IF NOT EXISTS records (
    collection TEXT NOT NULL,
    id TEXT NOT NULL,
    payload TEXT NOT NULL,
    updated_at TEXT NOT NULL,
    PRIMARY KEY (collection, id)
  )
`);

app.use(express.json({ limit: '12mb' }));

type AuthenticatedRequest = Request & { authUser?: DecodedIdToken };

async function requireVerifiedEmail(req: Request, res: Response, next: NextFunction) {
  const authorization = req.get('authorization') || '';
  const token = authorization.startsWith('Bearer ') ? authorization.slice(7).trim() : '';
  if (!token || token.length > 8192) {
    return res.status(401).json({ error: 'Sign in with a verified account to continue.' });
  }

  try {
    const decoded = await firebaseAuth.verifyIdToken(token, true);
    if (decoded.email_verified !== true) {
      return res.status(403).json({ error: 'Email verification is required to continue.' });
    }
    (req as AuthenticatedRequest).authUser = decoded;
    return next();
  } catch (error) {
    const code = error && typeof error === 'object' && 'code' in error ? String(error.code) : '';
    if (code.startsWith('auth/')) {
      return res.status(401).json({ error: 'Your secure session is no longer valid. Sign in again.' });
    }
    console.error('Firebase token verification is unavailable.');
    return res.status(503).json({ error: 'Secure session verification is temporarily unavailable.' });
  }
}

function getAuthenticatedUser(req: Request): DecodedIdToken {
  const user = (req as AuthenticatedRequest).authUser;
  if (!user) throw new Error('Authenticated user context is missing.');
  return user;
}

function hasAuthorityRole(user: DecodedIdToken): boolean {
  return user.role === 'authority' || user.admin === true;
}

function isBoundedText(value: unknown, maxLength: number, allowEmpty = false): value is string {
  return typeof value === 'string'
    && value.length <= maxLength
    && (allowEmpty || value.trim().length > 0);
}

function isValidIssue(issue: any): boolean {
  return issue
    && isBoundedText(issue.id, 128)
    && isBoundedText(issue.category, 100)
    && isBoundedText(issue.title, 160)
    && isBoundedText(issue.description, 2000)
    && typeof issue.latitude === 'number'
    && Number.isFinite(issue.latitude)
    && issue.latitude >= -90
    && issue.latitude <= 90
    && typeof issue.longitude === 'number'
    && Number.isFinite(issue.longitude)
    && issue.longitude >= -180
    && issue.longitude <= 180
    && isBoundedText(issue.address, 240)
    && isBoundedText(issue.ward, 120)
    && isBoundedText(issue.image, 12 * 1024 * 1024)
    && typeof issue.severity === 'number'
    && Number.isFinite(issue.severity)
    && issue.severity >= 1
    && issue.severity <= 100
    && ['Critical', 'High', 'Medium', 'Low'].includes(issue.priority)
    && issue.status === 'Reported'
    && Array.isArray(issue.supporters)
    && issue.supporters.length <= 100
    && isBoundedText(issue.createdAt, 40)
    && !Number.isNaN(Date.parse(issue.createdAt));
}

function readRecords(collection: string) {
  const rows = database.prepare('SELECT id, payload FROM records WHERE collection = ? ORDER BY updated_at DESC').all(collection) as unknown as { id: string; payload: string }[];
  return rows.map((row) => JSON.parse(row.payload));
}

function recordExists(collection: string, id: string): boolean {
  const row = database.prepare('SELECT 1 FROM records WHERE collection = ? AND id = ? LIMIT 1').get(collection, id);
  return Boolean(row);
}

function insertRecord(collection: string, id: string, payload: unknown) {
  database.prepare(`
    INSERT INTO records (collection, id, payload, updated_at) VALUES (?, ?, ?, ?)
  `).run(collection, id, JSON.stringify(payload), new Date().toISOString());
}

function writeRecord(collection: string, id: string, payload: unknown) {
  database.prepare(`
    INSERT INTO records (collection, id, payload, updated_at) VALUES (?, ?, ?, ?)
    ON CONFLICT(collection, id) DO UPDATE SET payload = excluded.payload, updated_at = excluded.updated_at
  `).run(collection, id, JSON.stringify(payload), new Date().toISOString());
}

// In-memory sliding-window rate limiter for expensive AI requests (Max 5/min per user/IP)
const aiRateLimiter = new Map<string, { count: number; resetAt: number }>();
function checkAIRateLimit(req: Request, res: Response, next: NextFunction) {
  const user = (req as AuthenticatedRequest).authUser;
  const key = user?.uid || req.ip || 'anonymous';
  const now = Date.now();
  const entry = aiRateLimiter.get(key) || { count: 0, resetAt: now + 60000 };

  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + 60000;
  }

  entry.count += 1;
  aiRateLimiter.set(key, entry);

  if (entry.count > 5) {
    const retrySecs = Math.max(1, Math.ceil((entry.resetAt - now) / 1000));
    res.setHeader('Retry-After', retrySecs);
    return res.status(429).json({
      error: `AI request rate limit exceeded. Please wait ${retrySecs} seconds before trying again.`,
    });
  }
  next();
}

app.get('/api/db/health', requireVerifiedEmail, (_req, res) => {
  res.json({ ok: true, database: 'SQLite' });
});

app.get('/api/issues', requireVerifiedEmail, (_req, res) => res.json(readRecords('issues')));
app.post('/api/issues', requireVerifiedEmail, (req, res) => {
  const user = getAuthenticatedUser(req);
  const issue = req.body?.issue;
  if (!isValidIssue(issue)) {
    return res.status(400).json({ error: 'The issue report is not valid.' });
  }
  if (issue.createdBy !== user.uid) return res.status(403).json({ error: 'The report owner must match the signed-in account.' });
  if (req.body.report?.id) {
    const report = req.body.report;
    if (report.userRef !== user.uid) return res.status(403).json({ error: 'The report owner must match the signed-in account.' });
    if (
      !isBoundedText(report.id, 128)
      || report.issueRef !== issue.id
      || !isBoundedText(report.description, 2000, true)
      || !isBoundedText(report.image, 12 * 1024 * 1024)
      || !isBoundedText(report.createdAt, 40)
      || Number.isNaN(Date.parse(report.createdAt))
    ) return res.status(400).json({ error: 'The supporting report is not valid.' });
  }
  // Security Fix: Insert-only for issues — prevent overwriting an existing issue by ID!
  if (recordExists('issues', issue.id)) {
    return res.status(409).json({ error: 'An issue with this ID already exists. Creation must be insert-only.' });
  }

  insertRecord('issues', issue.id, issue);
  if (req.body.report?.id) {
    insertRecord('reports', req.body.report.id, req.body.report);
  }
  res.status(201).json(issue);
});
app.patch('/api/issues/:id', requireVerifiedEmail, (req, res) => {
  const user = getAuthenticatedUser(req);
  const existing = readRecords('issues').find((item) => item.id === req.params.id);
  if (!existing) return res.status(404).json({ error: 'Issue not found.' });
  const updates = req.body && typeof req.body === 'object' && !Array.isArray(req.body) ? req.body : {};
  const immutableFields = ['id', 'createdBy', 'createdAt'];
  if (Object.keys(updates).some((key) => immutableFields.includes(key))) {
    return res.status(400).json({ error: 'Issue identity fields cannot be changed.' });
  }
  let safeUpdates = updates;
  if (!hasAuthorityRole(user)) {
    // Security Fix: Non-authorities CANNOT resolve or close public road safety hazards!
    if (updates.status === 'Resolved' || updates.status === 'Verified') {
      return res.status(403).json({ error: 'Only authorized municipal accounts can resolve or clear road hazards.' });
    }

    const allowedFields = ['confirmationsCount', 'isStillActive', 'lastConfirmedAt', 'lastConfirmedPresent', 'stillActiveVotes', 'repairedVotes'];
    if (Object.keys(updates).some((key) => !allowedFields.includes(key))) {
      return res.status(403).json({ error: 'This account cannot change protected issue fields.' });
    }

    // Community votes: enforce exactly 1 vote per account
    const existingStillVotes: string[] = Array.isArray(existing.stillActiveVotes) ? existing.stillActiveVotes : [];
    const existingRepairedVotes: string[] = Array.isArray(existing.repairedVotes) ? existing.repairedVotes : [];

    let nextStillVotes = existingStillVotes;
    let nextRepairedVotes = existingRepairedVotes;

    if (updates.isStillActive === true) {
      if (!existingStillVotes.includes(user.uid)) {
        nextStillVotes = [...existingStillVotes, user.uid];
      }
      nextRepairedVotes = existingRepairedVotes.filter((uid) => uid !== user.uid);
    } else if (updates.isStillActive === false) {
      if (!existingRepairedVotes.includes(user.uid)) {
        nextRepairedVotes = [...existingRepairedVotes, user.uid];
      }
      nextStillVotes = existingStillVotes.filter((uid) => uid !== user.uid);
    }

    safeUpdates = {
      isStillActive: existing.isStillActive, // Remains active until authority resolves
      lastConfirmedAt: typeof updates.lastConfirmedAt === 'string' ? updates.lastConfirmedAt : new Date().toISOString(),
      lastConfirmedPresent: updates.isStillActive === true,
      confirmationsCount: nextStillVotes.length,
      stillActiveVotes: nextStillVotes,
      repairedVotes: nextRepairedVotes,
    };
  } else {
    const allowedAuthorityFields = [
      'clusterId', 'category', 'title', 'description', 'latitude', 'longitude',
      'address', 'ward', 'image', 'severity', 'priority', 'status', 'duplicateCount',
      'createdByName', 'supporters', 'assignedTo', 'resolvedImage', 'resolutionNotes',
      'resolvedAt', 'verifiedAt', 'aiConfidence', 'duplicateMatchScore',
      'duplicateOfId', 'damageLevel', 'damageColor', 'emergencyDeadline',
      'confirmationsCount', 'isStillActive', 'lastConfirmedAt', 'lastConfirmedPresent',
    ];
    if (Object.keys(updates).some((key) => !allowedAuthorityFields.includes(key))) {
      return res.status(400).json({ error: 'The issue update contains unsupported fields.' });
    }
  }
  const updated = { ...existing, ...safeUpdates };
  writeRecord('issues', req.params.id, updated);
  res.json(updated);
});

app.get('/api/verifications', requireVerifiedEmail, (req, res) => {
  const verifications = readRecords('verifications');
  res.json(req.query.issueId ? verifications.filter((item) => item.issueRef === req.query.issueId) : verifications);
});
app.post('/api/verifications', requireVerifiedEmail, (req, res) => {
  const user = getAuthenticatedUser(req);
  if (
    !isBoundedText(req.body?.id, 128)
    || !isBoundedText(req.body?.issueRef, 128)
    || req.body.userRef !== user.uid
    || !['Yes', 'No'].includes(req.body.vote)
    || !isBoundedText(req.body.feedback, 2000, true)
  ) {
    return res.status(400).json({ error: 'A valid verification for the signed-in account is required.' });
  }
  writeRecord('verifications', req.body.id, req.body);
  res.status(201).json(req.body);
});

app.get('/api/comments', requireVerifiedEmail, (req, res) => {
  const comments = readRecords('comments');
  res.json(req.query.issueId ? comments.filter((item) => item.issueRef === req.query.issueId) : comments);
});
app.post('/api/comments', requireVerifiedEmail, (req, res) => {
  const user = getAuthenticatedUser(req);
  if (
    !isBoundedText(req.body?.id, 128)
    || !isBoundedText(req.body?.issueRef, 128)
    || req.body.userId !== user.uid
    || !isBoundedText(req.body.text, 2000)
  ) {
    return res.status(400).json({ error: 'A valid comment for the signed-in account is required.' });
  }
  writeRecord('comments', req.body.id, req.body);
  res.status(201).json(req.body);
});

app.put('/api/users/:id', requireVerifiedEmail, (req, res) => {
  const user = getAuthenticatedUser(req);
  if (req.params.id !== user.uid) return res.status(403).json({ error: 'You can only update your own profile.' });
  const existing = readRecords('users').find((item) => item.id === user.uid) || {};
  const safeProfile = {
    ...existing,
    id: user.uid,
    email: user.email || '',
    role: hasAuthorityRole(user) ? 'authority' : 'citizen',
    name: typeof req.body?.name === 'string' ? req.body.name.trim().slice(0, 100) : existing.name || '',
    phone: typeof req.body?.phone === 'string' ? req.body.phone.trim().slice(0, 40) : existing.phone || '',
    photo: typeof req.body?.photo === 'string' ? req.body.photo.slice(0, 2048) : existing.photo || '',
    ward: typeof req.body?.ward === 'string' ? req.body.ward.trim().slice(0, 100) : existing.ward || '',
  };
  writeRecord('users', user.uid, safeProfile);
  res.json(safeProfile);
});

function parseImageDataUrl(image: unknown): { mimeType: string; data: string } | null {
  if (typeof image !== 'string') return null;
  const match = image.match(/^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  return match ? { mimeType: match[1] === 'image/jpg' ? 'image/jpeg' : match[1], data: match[2] } : null;
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.post('/api/analyze-issue', requireVerifiedEmail, checkAIRateLimit, async (req, res) => {
  const image = parseImageDataUrl(req.body?.image);
  const description = typeof req.body?.description === 'string' ? req.body.description.slice(0, 1000) : '';

  if (!image) {
    res.status(400).json({ error: 'A base64 image data URL is required.' });
    return;
  }
  if (!process.env.GEMINI_API_KEY) {
    res.status(503).json({ error: 'GEMINI_API_KEY is not configured on the AI server.' });
    return;
  }

  try {
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await client.models.generateContent({
      model,
      contents: [{
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: image.mimeType,
              data: image.data,
            },
          },
          {
            text: `You are CivicLens infrastructure triage AI. Analyze the attached image and the citizen description. Do not assume that a road is damaged: distinguish a normal, intact road from visible damage. Do not claim a deepfake with certainty; report visual authenticity risk only. Return JSON only with exactly these fields:\n{\n  "is_real_photo": boolean,\n  "deepfake_probability": number,\n  "is_road_damage": boolean,\n  "category": string,\n  "suggested_title": string,\n  "damage_level": "Low" | "Medium" | "Danger" | "Severe",\n  "damage_color": "green" | "yellow" | "orange" | "red",\n  "damage_score": number,\n  "confidence": number,\n  "detected_issues": string[],\n  "damage_signals": string[],\n  "recommended_action": string\n}\nRules: Low=0-24 green, Medium=25-49 yellow, Danger=50-74 orange, Severe=75-100 red. Use Severe only for clearly dangerous conditions such as open manholes, major collapse, flooding that blocks travel, or a serious traffic/pedestrian hazard. If the image shows a normal road, set is_road_damage=false, damage_level=Low, damage_score at most 10, and category="No confirmed infrastructure defect". The description is: ${description}`,
          },
        ],
      }],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text?.trim();
    if (!text) throw new Error('Gemini returned an empty response.');
    const result = JSON.parse(text);
    res.json(result);
  } catch (error) {
    console.error('Gemini analysis failed:', error);
    res.status(502).json({ error: 'Gemini analysis failed.' });
  }
});

app.post('/api/verify-repair', requireVerifiedEmail, checkAIRateLimit, async (req, res) => {
  const original = parseImageDataUrl(req.body?.originalImage);
  const repair = parseImageDataUrl(req.body?.repairImage);

  if (!original || !repair) {
    res.status(400).json({ error: 'Both original and repair base64 image data URLs are required.' });
    return;
  }

  if (!process.env.GEMINI_API_KEY) {
    // Fail Closed: NEVER falsely verify repair without Gemini configured!
    res.status(503).json({
      error: 'AI repair verification is unavailable because GEMINI_API_KEY is not configured on the server.',
      canVerify: false,
      isRepaired: false,
    });
    return;
  }

  try {
    const client = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
    const response = await client.models.generateContent({
      model,
      contents: [{
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType: original.mimeType,
              data: original.data,
            },
          },
          {
            inlineData: {
              mimeType: repair.mimeType,
              data: repair.data,
            },
          },
          {
            text: `You are an expert civil engineer verifying road defect repairs for a municipal authority.
Image 1 is the original reported road defect (pothole, crater, open manhole, or waterlogged hazard).
Image 2 is the submitted repair proof.

Analyze both images:
1. Are they of the same physical road location (check curb, background buildings, poles, tree lines, road texture)?
2. Has the defect been properly fixed (e.g. freshly paved bitumen, asphalt leveling, or securely installed iron manhole lid)?
3. Reject temporary cover-ups like loose rocks, branches, mud fills, or plastic barricades.

Return JSON only with this schema:
{
  "isSameLocation": boolean,
  "isRepaired": boolean,
  "confidenceScore": number,
  "repairQuality": "Permanent Asphalt" | "Temporary Patch" | "Unresolved" | "Mismatch",
  "explanation": "Detailed engineering observation of the surface finish and leveling."
}`,
          },
        ],
      }],
      config: {
        responseMimeType: 'application/json',
      },
    });

    const text = response.text?.trim();
    if (!text) throw new Error('Gemini returned an empty response.');
    const result = JSON.parse(text);
    res.json(result);
  } catch (error) {
    console.error('Gemini repair verification failed:', error);
    res.status(502).json({ error: 'Gemini repair verification failed.' });
  }
});

const PORT_CANDIDATES = Array.from(new Set([requestedPort, requestedPort + 1, requestedPort + 2, requestedPort + 3, requestedPort + 4, requestedPort + 5]));

function startServer() {
  let portIndex = 0;

  const attemptNextPort = () => {
    const candidatePort = PORT_CANDIDATES[portIndex];
    if (!candidatePort) {
      throw new Error(`Unable to start CivicLens AI server: ports ${PORT_CANDIDATES.join(', ')} are unavailable.`);
    }

    const server = app.listen(candidatePort, () => {
      console.log(`CivicLens AI server listening on http://localhost:${candidatePort}`);
    });

    server.on('error', (error: NodeJS.ErrnoException) => {
      if (error.code === 'EADDRINUSE') {
        portIndex += 1;
        server.close();
        attemptNextPort();
        return;
      }
      console.error('CivicLens AI server failed to start:', error);
      process.exit(1);
    });
  };

  attemptNextPort();
}

startServer();
