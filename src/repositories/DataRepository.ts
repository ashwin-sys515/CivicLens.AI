import { Issue, CitizenVerification, User, CitizenReport } from '../types';
import { IIssueRepository } from './interfaces/IIssueRepository';
import { IUserRepository } from './interfaces/IUserRepository';
import { IVerificationRepository } from './interfaces/IVerificationRepository';
import { RemoteRepository } from './implementations/RemoteRepository';
import { LocalRepository } from './implementations/LocalRepository';
import { SeedRepository } from './implementations/SeedRepository';

export class DataRepository implements IIssueRepository, IUserRepository, IVerificationRepository {
  constructor(
    private remote: RemoteRepository,
    private local: LocalRepository,
    private seed: SeedRepository
  ) {}

  // --- IIssueRepository Implementation ---

  async getIssues(isDemoMode = false): Promise<Issue[]> {
    try {
      const issues = await this.remote.getIssues();
      if (issues && issues.length > 0) {
        this.local.setIssues(issues);
        return issues;
      }
    } catch (e) {
      console.warn('Remote issues source failed, falling back to local cache');
    }

    const cached = this.local.getIssues();
    if (cached && cached.length > 0) return cached;

    // Safety Fix: Do NOT silently load fictional Bhimavaram seed data into production!
    // Fictional seed data is strictly isolated behind explicit demo mode.
    if (isDemoMode) {
      return this.seed.getIssues();
    }
    return [];
  }

  async getIssueById(id: string): Promise<Issue | null> {
    const issues = await this.getIssues();
    return issues.find(i => i.id === id) || null;
  }

  async createIssue(issue: Issue, report?: CitizenReport): Promise<Issue> {
    try {
      const remoteSaved = await this.remote.createIssue(issue, report);
      const syncedIssue: Issue = { ...remoteSaved, syncStatus: 'synced' };
      this.local.saveIssue(syncedIssue);
      return syncedIssue;
    } catch (e) {
      console.warn('Remote issue create failed, saved locally as pending sync');
      const pendingIssue: Issue = { ...issue, syncStatus: 'pending' };
      this.local.saveIssue(pendingIssue);
      return pendingIssue;
    }
  }

  async updateIssue(id: string, updates: Partial<Issue>): Promise<Issue | null> {
    const current = await this.getIssueById(id);
    if (!current) return null;

    try {
      const remoteUpdated = await this.remote.updateIssue(id, updates);
      const synced = { ...(remoteUpdated || current), ...updates, syncStatus: 'synced' as const };
      this.local.saveIssue(synced);
      return synced;
    } catch (e) {
      console.warn('Remote issue update failed, updated locally as pending sync');
      const pending = { ...current, ...updates, syncStatus: 'pending' as const };
      this.local.saveIssue(pending);
      return pending;
    }
  }

  async supportIssue(issueId: string, userId: string): Promise<Issue | null> {
    const current = await this.getIssueById(issueId);
    if (!current) return null;

    const alreadySupported = current.supporters.includes(userId);
    const newSupporters = alreadySupported
      ? current.supporters.filter((id) => id !== userId)
      : [...current.supporters, userId];

    const updatedIssue: Issue = {
      ...current,
      supporters: newSupporters,
      duplicateCount: alreadySupported ? Math.max(1, current.duplicateCount - 1) : current.duplicateCount + 1,
    };

    this.local.saveIssue(updatedIssue);

    try {
      await this.remote.updateIssue(issueId, {
        supporters: newSupporters,
        duplicateCount: updatedIssue.duplicateCount,
      });
    } catch (e) {
      console.error('Remote support update failed');
    }

    return updatedIssue;
  }

  subscribeToIssues(onUpdate: (issues: Issue[]) => void): () => void {
    return this.remote.subscribeToIssues(onUpdate);
  }

  // --- IUserRepository Implementation ---

  async getUser(id: string): Promise<User | null> {
    try {
      const user = await this.remote.getUser(id);
      return user;
    } catch {
      return null;
    }
  }

  async saveUser(user: User): Promise<void> {
    try {
      await this.remote.saveUser(user);
    } catch (e) {
      console.error('Remote user save failed');
    }
  }

  // --- IVerificationRepository Implementation ---

  async getVerifications(issueId: string): Promise<CitizenVerification[]> {
    try {
      const verifs = await this.remote.getVerifications(issueId);
      if (verifs && verifs.length > 0) return verifs;
    } catch {
      // Fallback to local
    }

    const cached = this.local.getVerifications();
    return cached.filter(v => v.issueRef === issueId);
  }

  async submitVerification(verification: CitizenVerification): Promise<{ issue: Issue; verifications: CitizenVerification[] }> {
    this.local.saveVerification(verification);

    try {
      await this.remote.submitVerification(verification);
    } catch (e) {
      console.error('Remote verification submit failed');
    }

    // Logic for calculating the resulting status is still handled by the service
    // or can be moved here. To maintain consistency with current logic:
    const allVerifs = this.local.getVerifications();
    const issueVerifs = allVerifs.filter(v => v.issueRef === verification.issueRef);
    const yesCount = issueVerifs.filter(v => v.vote === 'Yes').length;
    const noCount = issueVerifs.filter(v => v.vote === 'No').length;

    let newStatus: any = 'Awaiting Verification';
    if (noCount > yesCount && issueVerifs.length >= 2) {
      newStatus = 'Reopened';
    } else if (yesCount >= 2 && yesCount > noCount) {
      newStatus = 'Verified';
    }

    const updatedIssue = await this.updateIssue(verification.issueRef, {
      status: newStatus,
      verifiedAt: newStatus === 'Verified' ? new Date().toISOString() : undefined,
    });

    return {
      issue: updatedIssue!,
      verifications: issueVerifs,
    };
  }
}
