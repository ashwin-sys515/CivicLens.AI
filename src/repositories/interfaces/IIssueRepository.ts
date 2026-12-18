import { Issue, CitizenReport } from '../../types';

export interface IIssueRepository {
  getIssues(isDemoMode?: boolean): Promise<Issue[]>;
  getIssueById(id: string): Promise<Issue | null>;
  createIssue(issue: Issue, report?: CitizenReport): Promise<Issue>;
  updateIssue(id: string, updates: Partial<Issue>): Promise<Issue | null>;
  supportIssue(issueId: string, userId: string): Promise<Issue | null>;
  subscribeToIssues(onUpdate: (issues: Issue[]) => void): () => void;
}
