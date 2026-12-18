import { Issue, CitizenVerification } from '../../types';
import { INITIAL_ISSUES, INITIAL_VERIFICATIONS } from '../../data/seedData';

export class SeedRepository {
  getIssues(): Issue[] {
    return INITIAL_ISSUES;
  }

  getVerifications(): CitizenVerification[] {
    return INITIAL_VERIFICATIONS;
  }
}
