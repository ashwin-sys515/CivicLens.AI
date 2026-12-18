import {
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
} from 'firebase/firestore';
import { db, auth } from '../firebase';
import { Issue, CitizenVerification, User, CitizenReport, IssueComment, IssueStatus } from '../types';
import { INITIAL_ISSUES, INITIAL_VERIFICATIONS, MOCK_COMMUNITY_COMMENTS } from '../data/seedData';

export const ISSUES_COLLECTION = 'issues';
export const VERIFICATIONS_COLLECTION = 'verifications';
export const REPORTS_COLLECTION = 'reports';
export const USERS_COLLECTION = 'users';

const STORAGE_ISSUES_KEY = 'civiclens_issues_cache';
const STORAGE_VERIF_KEY = 'civiclens_verifications_cache';
const STORAGE_COMMENTS_KEY = 'civiclens_comments_cache';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errMessage = error instanceof Error ? error.message : String(error);
  // Do not throw on temporary offline or network unreachable errors
  if (errMessage.includes('unavailable') || errMessage.includes('offline') || errMessage.includes('Failed to get document')) {
    console.warn(`[Firestore Offline Mode] ${operationType} on ${path}: Backend connection pending or operating offline.`);
    return;
  }

  const errInfo: FirestoreErrorInfo = {
    error: errMessage,
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo: auth.currentUser?.providerData?.map((provider) => ({
        providerId: provider.providerId,
        email: provider.email,
      })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
}

// Default Demo Users
export const DEMO_CITIZEN: User = {
  id: 'user-sarah',
  name: 'Sarah Chen',
  email: 'sarah.chen@civiclens.org',
  phone: '+1 (555) 234-5678',
  role: 'citizen',
  photo: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&h=200&q=80',
  createdAt: '2026-08-10T10:00:00Z',
  impactScore: 340,
  badge: 'Civic Guardian Tier III',
  ward: 'Ward 4 (Downtown Core)',
};

export const DEMO_AUTHORITY: User = {
  id: 'user-authority-1',
  name: 'Chief Eng. Rajesh Patel',
  email: 'r.patel@cityinfrastructure.gov',
  phone: '+1 (555) 890-1234',
  role: 'authority',
  photo: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&h=200&q=80',
  createdAt: '2026-01-15T08:00:00Z',
  impactScore: 1250,
  badge: 'Lead Public Works Administrator',
  ward: 'Metropolitan Infrastructure Dept',
};

// Local storage helpers
function getCachedIssues(): Issue[] {
  try {
    const raw = localStorage.getItem(STORAGE_ISSUES_KEY);
    if (raw) {
      const parsed: Issue[] = JSON.parse(raw);
      // Ensure initial seed issues reflect the updated relevant photos and resolved images
      const initialMap = new Map(INITIAL_ISSUES.map((i) => [i.id, i]));
      let changed = false;
      const updated = parsed.map((item) => {
        if (initialMap.has(item.id)) {
          const fresh = initialMap.get(item.id)!;
          if (item.image !== fresh.image || item.resolvedImage !== fresh.resolvedImage) {
            changed = true;
            return {
              ...item,
              image: fresh.image,
              resolvedImage: fresh.resolvedImage || item.resolvedImage,
              resolutionNotes: fresh.resolutionNotes || item.resolutionNotes,
              title: fresh.title || item.title,
            };
          }
        }
        return item;
      });
      if (changed) {
        setCachedIssues(updated);
      }
      return updated;
    }
  } catch {
    // Ignore error
  }
  return INITIAL_ISSUES;
}

function setCachedIssues(issues: Issue[]) {
  try {
    localStorage.setItem(STORAGE_ISSUES_KEY, JSON.stringify(issues));
  } catch {
    // Ignore error
  }
}

function getCachedVerifications(): CitizenVerification[] {
  try {
    const raw = localStorage.getItem(STORAGE_VERIF_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // Ignore error
  }
  return INITIAL_VERIFICATIONS;
}

function setCachedVerifications(verifs: CitizenVerification[]) {
  try {
    localStorage.setItem(STORAGE_VERIF_KEY, JSON.stringify(verifs));
  } catch {
    // Ignore error
  }
}

// Helper to avoid stalling UI when backend connection is establishing
function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  let timer: NodeJS.Timeout;
  const timeoutPromise = new Promise<T>((resolve) => {
    timer = setTimeout(() => resolve(fallback), ms);
  });
  return Promise.race([
    promise.then((res) => {
      clearTimeout(timer);
      return res;
    }),
    timeoutPromise,
  ]);
}

async function sqliteRequest<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set('Content-Type', 'application/json');
  const idToken = await auth.currentUser?.getIdToken();
  if (idToken) headers.set('Authorization', 'Bearer ' + idToken);

  const response = await fetch(path, {
    ...init,
    headers,
  });
  if (!response.ok) throw new Error(`SQLite API request failed: ${response.status}`);
  return response.json() as Promise<T>;
}

// Data Service API
export const DataService = {
  async getIssues(): Promise<Issue[]> {
    const cached = getCachedIssues();
    try {
      const sqliteIssues = await withTimeout(sqliteRequest<Issue[]>('/api/issues'), 1500, null);
      if (sqliteIssues && sqliteIssues.length > 0) {
        setCachedIssues(sqliteIssues);
        return sqliteIssues;
      }
      if (sqliteIssues && sqliteIssues.length === 0) {
        for (const issue of INITIAL_ISSUES) {
          await sqliteRequest('/api/issues', {
            method: 'POST',
            body: JSON.stringify({ issue }),
          });
        }
        return INITIAL_ISSUES;
      }
    } catch {
      // Fall through to Firebase/local cache when the API is unavailable.
    }
    try {
      const fetchPromise = getDocs(collection(db, ISSUES_COLLECTION));
      // Race network fetch with cached fallback after 2000ms so UI never blocks
      const snap = await withTimeout(fetchPromise, 2000, null);

      if (snap && !snap.empty) {
        const issues = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Issue));
        setCachedIssues(issues);
        return issues;
      }
      
      // If Firestore returned empty and was reached quickly, seed it
      if (snap && snap.empty) {
        for (const issue of INITIAL_ISSUES) {
          try {
            await setDoc(doc(db, ISSUES_COLLECTION, issue.id), issue);
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `${ISSUES_COLLECTION}/${issue.id}`);
          }
        }
      }
      setCachedIssues(cached.length > 0 ? cached : INITIAL_ISSUES);
      return cached.length > 0 ? cached : INITIAL_ISSUES;
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, ISSUES_COLLECTION);
      return cached.length > 0 ? cached : INITIAL_ISSUES;
    }
  },

  async createIssue(issue: Issue, report?: CitizenReport): Promise<Issue> {
    const current = getCachedIssues();
    const updated = [issue, ...current];
    setCachedIssues(updated);

    try {
      await sqliteRequest('/api/issues', {
        method: 'POST',
        body: JSON.stringify({ issue, report }),
      });
      return issue;
    } catch {
      // Fall back to Firebase when the local API is unavailable.
    }
    try {
      await setDoc(doc(db, ISSUES_COLLECTION, issue.id), issue);
      if (report) {
        await setDoc(doc(db, REPORTS_COLLECTION, report.id), report);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${ISSUES_COLLECTION}/${issue.id}`);
    }
    return issue;
  },

  async supportIssue(issueId: string, userId: string): Promise<Issue | null> {
    const current = getCachedIssues();
    const target = current.find((i) => i.id === issueId);
    if (!target) return null;

    const alreadySupported = target.supporters.includes(userId);
    const newSupporters = alreadySupported
      ? target.supporters.filter((id) => id !== userId)
      : [...target.supporters, userId];

    const updatedIssue: Issue = {
      ...target,
      supporters: newSupporters,
      duplicateCount: alreadySupported ? Math.max(1, target.duplicateCount - 1) : target.duplicateCount + 1,
    };

    const nextList = current.map((i) => (i.id === issueId ? updatedIssue : i));
    setCachedIssues(nextList);

    try {
      await sqliteRequest(`/api/issues/${issueId}`, {
        method: 'PATCH',
        body: JSON.stringify({ supporters: newSupporters, duplicateCount: updatedIssue.duplicateCount }),
      });
      return updatedIssue;
    } catch {
      // Fall back to Firebase when the local API is unavailable.
    }
    try {
      await updateDoc(doc(db, ISSUES_COLLECTION, issueId), {
        supporters: newSupporters,
        duplicateCount: updatedIssue.duplicateCount,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${ISSUES_COLLECTION}/${issueId}`);
    }
    return updatedIssue;
  },

  async updateIssueStatus(
    issueId: string,
    status: IssueStatus,
    patch?: Partial<Issue>
  ): Promise<Issue | null> {
    const current = getCachedIssues();
    const target = current.find((i) => i.id === issueId);
    if (!target) return null;

    const updated: Issue = {
      ...target,
      ...patch,
      status,
    };

    const nextList = current.map((i) => (i.id === issueId ? updated : i));
    setCachedIssues(nextList);

    try {
      await sqliteRequest(`/api/issues/${issueId}`, {
        method: 'PATCH',
        body: JSON.stringify({ ...patch, status }),
      });
      return updated;
    } catch {
      // Fall back to Firebase when the local API is unavailable.
    }
    try {
      await updateDoc(doc(db, ISSUES_COLLECTION, issueId), {
        ...patch,
        status,
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `${ISSUES_COLLECTION}/${issueId}`);
    }
    return updated;
  },

  async submitVerification(verification: CitizenVerification): Promise<{ issue: Issue; verifications: CitizenVerification[] }> {
    const verifs = getCachedVerifications();
    const updatedVerifs = [verification, ...verifs.filter((v) => !(v.issueRef === verification.issueRef && v.userRef === verification.userRef))];
    setCachedVerifications(updatedVerifs);

    try {
      await sqliteRequest('/api/verifications', {
        method: 'POST',
        body: JSON.stringify(verification),
      });
    } catch {
      // Fall back to Firebase when the local API is unavailable.
      try {
      await setDoc(doc(db, VERIFICATIONS_COLLECTION, verification.id), verification);
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, `${VERIFICATIONS_COLLECTION}/${verification.id}`);
      }
    }

    // Check majority verification vote
    const issueVerifs = updatedVerifs.filter((v) => v.issueRef === verification.issueRef);
    const yesCount = issueVerifs.filter((v) => v.vote === 'Yes').length;
    const noCount = issueVerifs.filter((v) => v.vote === 'No').length;

    let newStatus: IssueStatus = 'Awaiting Verification';
    if (noCount > yesCount && issueVerifs.length >= 2) {
      newStatus = 'Reopened';
    } else if (yesCount >= 2 && yesCount > noCount) {
      newStatus = 'Verified';
    }

    const updatedIssue = await this.updateIssueStatus(verification.issueRef, newStatus, {
      verifiedAt: newStatus === 'Verified' ? new Date().toISOString() : undefined,
    });

    return {
      issue: updatedIssue!,
      verifications: issueVerifs,
    };
  },

  async getVerifications(issueId: string): Promise<CitizenVerification[]> {
    try {
      const sqliteVerifications = await sqliteRequest<CitizenVerification[]>(`/api/verifications?issueId=${encodeURIComponent(issueId)}`);
      setCachedVerifications(sqliteVerifications);
      return sqliteVerifications;
    } catch {
      // Fall through to Firebase/local cache when the API is unavailable.
    }
    try {
      const snap = await withTimeout(getDocs(collection(db, VERIFICATIONS_COLLECTION)), 2000, null);
      if (snap && !snap.empty) {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as CitizenVerification));
        setCachedVerifications(list);
        return list.filter((v) => v.issueRef === issueId);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, VERIFICATIONS_COLLECTION);
    }
    return getCachedVerifications().filter((v) => v.issueRef === issueId);
  },

  getComments(issueId: string): IssueComment[] {
    try {
      const raw = localStorage.getItem(STORAGE_COMMENTS_KEY);
      if (raw) {
        const list: IssueComment[] = JSON.parse(raw);
        return list.filter((c) => c.issueRef === issueId);
      }
    } catch {
      // Ignore
    }
    return MOCK_COMMUNITY_COMMENTS.filter((c) => c.issueRef === issueId);
  },

  addComment(comment: IssueComment): IssueComment[] {
    let list: IssueComment[] = [];
    try {
      const raw = localStorage.getItem(STORAGE_COMMENTS_KEY);
      list = raw ? JSON.parse(raw) : MOCK_COMMUNITY_COMMENTS;
    } catch {
      list = MOCK_COMMUNITY_COMMENTS;
    }
    list = [...list, comment];
    try {
      localStorage.setItem(STORAGE_COMMENTS_KEY, JSON.stringify(list));
    } catch {
      // Ignore
    }
    void sqliteRequest('/api/comments', {
      method: 'POST',
      body: JSON.stringify(comment),
    }).catch(() => undefined);
    return list.filter((c) => c.issueRef === comment.issueRef);
  },

  async saveUser(user: User): Promise<void> {
    try {
      await sqliteRequest(`/api/users/${user.id}`, {
        method: 'PUT',
        body: JSON.stringify(user),
      });
      return;
    } catch {
      // Fall back to Firebase when the local API is unavailable.
    }
    try {
      await setDoc(doc(db, USERS_COLLECTION, user.id), user);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${USERS_COLLECTION}/${user.id}`);
    }
  },

  /**
   * Subscribe to live issue updates from SQLite, with Firestore fallback.
   */
  subscribeToIssues(onUpdate: (issues: Issue[]) => void): () => void {
    let stopped = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let unsubscribeFirestore: (() => void) | undefined;

    const refreshFromSqlite = async (): Promise<boolean> => {
      try {
        const list = await sqliteRequest<Issue[]>('/api/issues');
        if (!stopped) {
          setCachedIssues(list);
          onUpdate(list);
        }
        return true;
      } catch {
        return false;
      }
    };

    void refreshFromSqlite().then((sqliteAvailable) => {
      if (stopped) return;
      if (sqliteAvailable) {
        timer = setInterval(() => {
          void refreshFromSqlite();
        }, 2000);
        return;
      }

      try {
        const q = collection(db, ISSUES_COLLECTION);
        unsubscribeFirestore = onSnapshot(
          q,
          (snap) => {
            if (!snap.empty && !stopped) {
              const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Issue));
              setCachedIssues(list);
              onUpdate(list);
            }
          },
          (err) => {
            console.warn('Real-time issues listener snapshot notice:', err);
          }
        );
      } catch (err) {
        console.warn('Failed to attach real-time issue listener:', err);
      }
    });

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      unsubscribeFirestore?.();
    };
  },

  /**
   * Seed all initial infrastructure issues & verifications into Firestore
   */
  async seedFirestoreData(): Promise<{ success: boolean; count: number; message: string }> {
    let count = 0;
    try {
      // 1. Seed issues
      for (const issue of INITIAL_ISSUES) {
        await setDoc(doc(db, ISSUES_COLLECTION, issue.id), issue);
        count++;
      }

      // 2. Seed verifications
      for (const verif of INITIAL_VERIFICATIONS) {
        await setDoc(doc(db, VERIFICATIONS_COLLECTION, verif.id), verif);
      }

      // 3. Seed demo users
      await setDoc(doc(db, USERS_COLLECTION, DEMO_CITIZEN.id), DEMO_CITIZEN);
      await setDoc(doc(db, USERS_COLLECTION, DEMO_AUTHORITY.id), DEMO_AUTHORITY);

      setCachedIssues(INITIAL_ISSUES);
      setCachedVerifications(INITIAL_VERIFICATIONS);

      return {
        success: true,
        count,
        message: `Successfully seeded ${count} civic infrastructure issues and verifications to Firestore!`,
      };
    } catch (err) {
      console.error('Error seeding data to Firestore:', err);
      return {
        success: false,
        count,
        message: err instanceof Error ? err.message : 'Failed to seed Firestore data',
      };
    }
  },

  /**
   * Retrieve live statistics from Firestore collections
   */
  async getFirestoreStats(): Promise<{
    issuesCount: number;
    verificationsCount: number;
    usersCount: number;
    online: boolean;
  }> {
    try {
      const [issueSnap, verifSnap, userSnap] = await Promise.all([
        getDocs(collection(db, ISSUES_COLLECTION)),
        getDocs(collection(db, VERIFICATIONS_COLLECTION)),
        getDocs(collection(db, USERS_COLLECTION)),
      ]);

      return {
        issuesCount: issueSnap.size,
        verificationsCount: verifSnap.size,
        usersCount: userSnap.size,
        online: true,
      };
    } catch {
      const cachedIssues = getCachedIssues();
      const cachedVerifs = getCachedVerifications();
      return {
        issuesCount: cachedIssues.length,
        verificationsCount: cachedVerifs.length,
        usersCount: 2,
        online: false,
      };
    }
  },
};
