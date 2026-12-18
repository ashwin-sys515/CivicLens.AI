import { Issue, CitizenVerification } from '../../types';

export interface IVerificationRepository {
  getVerifications(issueId: string): Promise<CitizenVerification[]>;
  submitVerification(verification: CitizenVerification): Promise<{ issue: Issue; verifications: CitizenVerification[] }>;
}
