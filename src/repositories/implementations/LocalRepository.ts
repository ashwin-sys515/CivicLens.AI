import { Issue, CitizenVerification, User } from '../../types';
import { INITIAL_ISSUES, INITIAL_VERIFICATIONS } from '../../data/seedData';

const STORAGE_ISSUES_KEY = 'civiclens_issues_cache';
const STORAGE_VERIF_KEY = 'civiclens_verifications_cache';

export class LocalRepository {
  getIssues(): Issue[] {
    try {
      const raw = localStorage.getItem(STORAGE_ISSUES_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  setIssues(issues: Issue[]): void {
    localStorage.setItem(STORAGE_ISSUES_KEY, JSON.stringify(issues));
  }

  saveIssue(issue: Issue): void {
    const current = this.getIssues();
    const index = current.findIndex(i => i.id === issue.id);
    if (index > -1) {
      current[index] = issue;
    } else {
      current.unshift(issue);
    }
    this.setIssues(current);
  }

  getVerifications(): CitizenVerification[] {
    try {
      const raw = localStorage.getItem(STORAGE_VERIF_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }

  setVerifications(verifs: CitizenVerification[]): void {
    localStorage.setItem(STORAGE_VERIF_KEY, JSON.stringify(verifs));
  }

  saveVerification(verif: CitizenVerification): void {
    const current = this.getVerifications();
    const filtered = current.filter(v => !(v.issueRef === verif.issueRef && v.userRef === verif.userRef));
    this.setVerifications([verif, ...filtered]);
  }
}
