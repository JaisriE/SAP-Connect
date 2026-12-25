export type OfficialSAPCategoryId =
  | 'cat-1'
  | 'cat-2'
  | 'cat-3'
  | 'cat-4'
  | 'cat-5'
  | 'cat-6'
  | 'cat-7'
  | 'cat-8';

/**
 * Seven official SAP submission form cards covering all 8 official SAP categories.
 */
export type SubmissionFormCategoryId =
  | 'form-1-events'
  | 'form-2-courses'
  | 'form-3-ipt'
  | 'form-4-membership'
  | 'form-5-research'
  | 'form-6-career'
  | 'form-7-sports';

export interface SAPPointRule {
  id: string;
  officialCategoryId: OfficialSAPCategoryId;
  label: string;
  subGroup?: string;
  points: number;
  pointsNote?: string;
  conditionText: string;
  isPrizeRule?: boolean;
  stageOrder?: number;
  stageGroupKey?: string;
  ambiguousNote?: string;
}

export interface SAPCategory {
  id: OfficialSAPCategoryId;
  slNo: number;
  name: string;
  shortName: string;
  sheetTabName: string;
  driveFolderName: string;
  description: string;
  maxPoints: number;
  eligibilitySummary: string;
  officialConditions: string[];
  rules: SAPPointRule[];
  mappedFormIds: SubmissionFormCategoryId[];
}

export interface CategoryBreakdownItem {
  categoryId: OfficialSAPCategoryId;
  categoryName: string;
  shortName: string;
  rawApprovedPoints: number;
  cappedPoints: number;
  pendingPoints: number;
  maxPoints: number;
  submissionCount: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
}

export type SemesterTrackingStatus =
  | 'not-applicable'
  | 'optional-historical'
  | 'active-start'
  | 'active-continuous';

export interface SemesterPolicyInfo {
  semester: number;
  roman: string;
  label: string;
  shortTag: string;
  status: SemesterTrackingStatus;
  mandatory: boolean;
  countsTowardTarget: boolean;
  description: string;
}

export interface SemesterBreakdownItem {
  semester: number;
  roman: string;
  shortTag: string;
  status: SemesterTrackingStatus;
  countsTowardTarget: boolean;
  submissionCount: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  semesterApprovedPoints: number;
  cumulativeTargetPoints: number;
}

export interface StudentSAPSummary {
  studentId: string;
  officialStartSemester: number; // Official tracking starts Semester IV
  targetPoints: number; // Always 150 accumulated from Semester IV onwards
  earnedPoints: number; // Strictly coordinator-approved points from Semester IV onwards (category-capped)
  pendingPoints: number; // Estimated points from Semester IV onwards awaiting verification
  uncappedApprovedPoints: number;
  historicalOptionalApprovedPoints: number; // Optional Semester III approved points (archived separately)
  historicalOptionalCount: number;
  remainingPoints: number;
  achievementPercentage: number;
  targetAchieved: boolean;
  totalSubmissions: number;
  approvedCount: number;
  pendingCount: number;
  rejectedCount: number;
  categoryBreakdown: CategoryBreakdownItem[];
  semesterBreakdown: SemesterBreakdownItem[];
}
