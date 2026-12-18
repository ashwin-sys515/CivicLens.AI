export type UserRole = 'commuter' | 'citizen' | 'authority';

export interface User {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  photo?: string;
  createdAt: string;
  impactScore?: number;
  badge?: string;
  ward?: string;
}

export type IssuePriority = 'Critical' | 'High' | 'Medium' | 'Low';

export type DamageLevel = 'Low' | 'Medium' | 'Danger' | 'Severe';
export type DamageColor = 'green' | 'yellow' | 'orange' | 'red';

export type IssueStatus =
  | 'Reported'
  | 'In Progress'
  | 'Awaiting Verification'
  | 'Resolved'
  | 'Verified'
  | 'Reopened';

export type HazardCategory =
  | 'Pothole'
  | 'Open Manhole'
  | 'Road Crater'
  | 'Waterlogging & Flooding'
  | 'Damaged Road & Sidewalk'
  | 'Drainage Problem';

export interface Issue {
  id: string;
  clusterId: string;
  category: string;
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  address: string;
  ward: string;
  image: string;
  severity: number; // 1 - 100
  priority: IssuePriority;
  status: IssueStatus;
  duplicateCount: number;
  createdBy: string;
  createdByName: string;
  createdAt: string;
  supporters: string[]; // User IDs who upvoted / verified
  assignedTo?: string;
  resolvedImage?: string; // "After" image if repaired
  resolutionNotes?: string;
  resolvedAt?: string;
  verifiedAt?: string;
  aiConfidence?: number;
  duplicateMatchScore?: number;
  duplicateOfId?: string;
  damageLevel?: DamageLevel;
  damageColor?: DamageColor;
  emergencyDeadline?: string;
  // Road Hazard Radar specific properties
  distanceToUserMeters?: number;
  confirmationsCount?: number;
  isStillActive?: boolean;
  lastConfirmedAt?: string;
  lastConfirmedPresent?: boolean;
  stillActiveVotes?: string[];
  repairedVotes?: string[];
  syncStatus?: 'synced' | 'pending' | 'failed';
}

export interface UserLocation {
  latitude: number;
  longitude: number;
  speedKmh?: number;
  heading?: number;
  accuracy?: number;
}

export type LocationStatus = 'locating' | 'live' | 'denied' | 'unavailable' | 'simulation' | 'paused';

export interface ProximityAlert {
  issue: Issue;
  distanceMeters: number;
  urgency: 'danger' | 'caution' | 'notice';
  message: string;
  spokenMessage?: string;
}

export interface CitizenReport {
  id: string;
  issueRef: string;
  userRef: string;
  userName: string;
  userAvatar?: string;
  image: string;
  description: string;
  createdAt: string;
}

export interface CitizenVerification {
  id: string;
  issueRef: string;
  userRef: string;
  userName: string;
  vote: 'Yes' | 'No'; // 'Yes' = Resolved, 'No' = Still Exists
  feedback: string;
  createdAt: string;
}

export interface IssueComment {
  id: string;
  issueRef: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  text: string;
  createdAt: string;
}

export interface AIAnalysisResult {
  category: string;
  suggestedTitle: string;
  severityScore: number;
  priority: IssuePriority;
  confidence: number;
  detectedIssues: string[];
  recommendedAction: string;
  damageLevel: DamageLevel;
  damageColor: DamageColor;
  visualEvidenceScore: number;
  damageSignals: string[];
  emergencyRequired: boolean;
  emergencyDeadlineSeconds: number;
  isRealPhoto?: boolean;
  deepfakeProbability?: number;
  duplicateMatch?: {
    matchedIssueId: string;
    similarityScore: number;
    issueTitle: string;
    distanceMeters: number;
  } | null;
}

export type ImageAuthenticityLabel = 'Likely Real' | 'Review Recommended';

export interface ImageAuthenticityResult {
  label: ImageAuthenticityLabel;
  confidence: number;
  isLikelySynthetic: boolean;
  signals: string[];
}

export interface RepairVerificationResult {
  isSameLocation: boolean;
  isRepaired: boolean;
  confidenceScore: number;
  repairQuality: 'Permanent Asphalt' | 'Temporary Patch' | 'Unresolved' | 'Mismatch';
  explanation: string;
}
