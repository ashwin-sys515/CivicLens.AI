import { Issue, CitizenVerification, User, CitizenReport } from '../../types';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
  updateDoc,
  onSnapshot,
} from 'firebase/firestore';
import { db, auth } from '../../firebase';
import { ISSUES_COLLECTION, VERIFICATIONS_COLLECTION, USERS_COLLECTION } from '../../services/dataService';

export class RemoteRepository {
  private async sqliteRequest<T>(path: string, init?: RequestInit): Promise<T> {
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

  async getIssues(): Promise<Issue[]> {
    try {
      const snap = await getDocs(collection(db, ISSUES_COLLECTION));
      if (snap && !snap.empty) {
        return snap.docs.map((d) => ({ id: d.id, ...d.data() } as Issue));
      }
    } catch (err) {
      console.error('Remote getIssues error:', err);
    }

    try {
      return await this.sqliteRequest<Issue[]>('/api/issues');
    } catch (err) {
      console.warn('SQLite issue fallback is unavailable:', err);
      return [];
    }
  }

  async createIssue(issue: Issue, report?: CitizenReport): Promise<Issue> {
    try {
      await setDoc(doc(db, ISSUES_COLLECTION, issue.id), issue);
      if (report) {
        await setDoc(doc(db, 'reports', report.id), report);
      }
      return issue;
    } catch (firestoreError) {
      console.warn('Firestore issue write failed; trying the SQLite fallback:', firestoreError);
    }

    try {
      await this.sqliteRequest('/api/issues', {
        method: 'POST',
        body: JSON.stringify({ issue, report }),
      });
      return issue;
    } catch (sqliteError) {
      console.error('SQLite issue write also failed:', sqliteError);
      throw sqliteError;
    }
  }

  async updateIssue(id: string, updates: Partial<Issue>): Promise<Issue | null> {
    try {
      await updateDoc(doc(db, ISSUES_COLLECTION, id), updates);
      return null;
    } catch (firestoreError) {
      console.warn('Firestore issue update failed; trying the SQLite fallback:', firestoreError);
    }

    try {
      await this.sqliteRequest(`/api/issues/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(updates),
      });
      return null;
    } catch (sqliteError) {
      console.error('SQLite issue update also failed:', sqliteError);
      throw sqliteError;
    }
  }

  async supportIssue(issueId: string, userId: string): Promise<Issue | null> {
    // This logic is better handled in the DataRepository or as a specific operation
    // but we implement the remote part here.
    try {
      // Logic from DataService migrated to be a remote call
      // Note: The actual support logic (adding to array) happens on server or via specific patch
      return null; // Handled by specific updateIssue calls in this architecture
    } catch (err) {
      return null;
    }
  }

  subscribeToIssues(onUpdate: (issues: Issue[]) => void): () => void {
    let stopped = false;
    let timer: ReturnType<typeof setInterval> | undefined;
    let unsubscribeFirestore: (() => void) | undefined;
    let sqliteStarted = false;

    const refreshFromSqlite = async (): Promise<boolean> => {
      try {
        const list = await this.sqliteRequest<Issue[]>('/api/issues');
        if (!stopped) {
          onUpdate(list);
        }
        return true;
      } catch {
        return false;
      }
    };

    const startSqliteFallback = () => {
      if (stopped || sqliteStarted) return;
      sqliteStarted = true;
      void refreshFromSqlite().then((sqliteAvailable) => {
        if (stopped) return;
        if (sqliteAvailable) {
          timer = setInterval(() => {
            void refreshFromSqlite();
          }, 2000);
        } else {
          console.error('Firestore subscription failed and SQLite fallback is unavailable.');
        }
      });
    };

    try {
      const q = collection(db, ISSUES_COLLECTION);
      unsubscribeFirestore = onSnapshot(
        q,
        (snap) => {
          if (snap && !snap.empty && !stopped) {
            const list = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Issue));
            onUpdate(list);
          }
        },
        (err) => {
          console.error('Firestore issue subscription failed:', err);
          startSqliteFallback();
        }
      );
    } catch (err) {
      console.error('Could not start Firestore issue subscription:', err);
      startSqliteFallback();
    }

    return () => {
      stopped = true;
      if (timer) clearInterval(timer);
      unsubscribeFirestore?.();
    };
  }

  async getVerifications(issueId: string): Promise<CitizenVerification[]> {
    try {
      const snap = await getDocs(collection(db, VERIFICATIONS_COLLECTION));
      return snap.docs.map(d => ({ id: d.id, ...d.data() } as CitizenVerification)).filter(v => v.issueRef === issueId);
    } catch (firestoreError) {
      console.warn('Firestore verification read failed; trying the SQLite fallback:', firestoreError);
    }

    try {
      return await this.sqliteRequest<CitizenVerification[]>(`/api/verifications?issueId=${encodeURIComponent(issueId)}`);
    } catch (sqliteError) {
      console.error('SQLite verification read also failed:', sqliteError);
      throw sqliteError;
    }
  }

  async submitVerification(verification: CitizenVerification): Promise<void> {
    try {
      await setDoc(doc(db, VERIFICATIONS_COLLECTION, verification.id), verification);
      return;
    } catch (firestoreError) {
      console.warn('Firestore verification write failed; trying the SQLite fallback:', firestoreError);
    }

    try {
      await this.sqliteRequest('/api/verifications', {
        method: 'POST',
        body: JSON.stringify(verification),
      });
    } catch (sqliteError) {
      console.error('SQLite verification write also failed:', sqliteError);
      throw sqliteError;
    }
  }

  async getUser(id: string): Promise<User | null> {
    try {
      const profile = await getDoc(doc(db, USERS_COLLECTION, id));
      if (profile.exists()) return { id: profile.id, ...profile.data() } as User;
    } catch (firestoreError) {
      console.error('Firestore user read failed:', firestoreError);
    }

    try {
      return await this.sqliteRequest<User>(`/api/users/${id}`);
    } catch (sqliteError) {
      console.warn('SQLite user fallback is unavailable:', sqliteError);
      return null;
    }
  }

  async saveUser(user: User): Promise<void> {
    try {
      await setDoc(doc(db, USERS_COLLECTION, user.id), user, { merge: true });
      return;
    } catch (firestoreError) {
      console.warn('Firestore profile write failed; trying the SQLite fallback:', firestoreError);
    }

    try {
      await this.sqliteRequest(`/api/users/${user.id}`, {
        method: 'PUT',
        body: JSON.stringify(user),
      });
    } catch (sqliteError) {
      console.error('SQLite profile write also failed:', sqliteError);
      throw sqliteError;
    }
  }
}
