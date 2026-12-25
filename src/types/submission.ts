import type { OfficialSAPCategoryId, SubmissionFormCategoryId } from './sap';

export type AttachmentCategory = 'certificate' | 'photo' | 'report' | 'supporting';

export type VerificationStatus = 'pending' | 'approved' | 'rejected';

export interface SubmissionAttachment {
  id: string;
  fileName: string;
  fileSize: number; // bytes
  fileType: string; // MIME type e.g., application/pdf, image/jpeg
  attachmentRole: AttachmentCategory;
  previewUrl?: string; // Object URL or Drive preview URL
  driveFileId?: string;
  driveUrl?: string;
  /**
   * Uncompressed raw Base64 payload held only in memory during active upload
   * so geotagged photos never lose EXIF/location metadata.
   */
  rawBase64?: string;
  uploadedAt: string;
}

/**
 * FORM 1: SAP – 1) Paper/Project/Hackathon/Contest/Techno Managerial Events
 */
export interface Form1EventData {
  formCategory: 'form-1-events';
  email: string;
  registerNumber: string; // Roll No
  studentName: string;
  semester: number;
  year: string;
  section: string;
  eventType:
    | 'Paper Presentation'
    | 'Project Presentation'
    | 'Hackathon'
    | 'Contest'
    | 'Techno Managerial Events'
    | 'Poster Presentation';
  date: string;
  insideOutside: 'Inside' | 'Outside';
  level: 'National Level' | 'International Level';
  institutionType: 'Premier Institution' | 'Non-Premier Institution';
  collegeName: string;
  title: string;
  prizeWon: 'Participated' | 'Ist Prize' | '2nd Prize' | '3rd Prize' | '1st Prize';
}

/**
 * FORM 2: SAP – 2) Non-formal / 1-Credit / Certification Courses Attended
 */
export interface Form2CourseData {
  formCategory: 'form-2-courses';
  email: string;
  registerNumber: string;
  studentName: string;
  semester: number;
  year: string;
  section: string;
  fromDate: string;
  toDate: string;
  totalDays: number;
  courseType: 'Non-formal Course' | '1-Credit Course' | 'Certification Course' | 'Other';
  otherCourseType?: string;
  courseTitle: string;
  facultyIncharges: string;
  industryName?: string;
  externalResourcePerson?: string;
}

/**
 * FORM 3: SAP – 3) In-Plant Training / Internship Attended
 */
export type Form3IndustryType =
  | 'IT – Product'
  | 'IT – Service'
  | 'Designing'
  | 'Hardware Engineering'
  | 'Data Science'
  | 'E-commerce'
  | 'Software Development'
  | 'Machine Learning'
  | 'Other';

export interface Form3IPTData {
  formCategory: 'form-3-ipt';
  email: string;
  registerNumber: string;
  studentName: string;
  semester: number;
  year: string;
  section: string;
  fromDate: string;
  toDate: string;
  totalDays: number;
  trainingType: 'In-Plant Training' | 'Internship' | 'Other';
  otherTrainingType?: string;
  companyName: string;
  place: string;
  companyAddress: string;
  industryType: Form3IndustryType;
  otherIndustryType?: string;
  contactPersonName: string;
  contactPersonPhone: string;
  skillsAcquired: string;
  stipend?: string;
  internshipEmploymentType?: 'Only Internship' | 'Internship with Job';
}

/**
 * FORM 4: SAP – 4) Membership / Leadership / Organizing Events / Social Activities
 */
export interface Form4MembershipData {
  formCategory: 'form-4-membership';
  email: string;
  registerNumber: string;
  studentName: string;
  semester: number;
  year: string;
  section: string;
  organizationName: string;
  position:
    | 'Chairman'
    | 'Secretary'
    | 'Other applicable leadership positions'
    | 'Member';
  leadershipPositionDetail?: string;
  socialActivityDetails?: string;
  date: string;
}

/**
 * FORM 5: SAP – 5) Research Paper / Patent / Copyright (Cat 2)
 */
export type Form5ClassificationType =
  | 'SCI Indexed Journal'
  | 'Web of Science / Scopus Journal / Conference'
  | 'Other Journal / Conference'
  | 'Patent'
  | 'Copyright';

export interface Form5ResearchData {
  formCategory: 'form-5-research';
  email: string;
  registerNumber: string;
  studentName: string;
  semester: number;
  year: string;
  section: string;
  classificationType: Form5ClassificationType;
  stage: 'Submitted' | 'Published' | 'Applied' | 'Obtained';
  title: string;
  publicationOrRegistryName: string;
  referenceNumber?: string;
  date: string;
}

/**
 * FORM 6: SAP – 6) GATE / CAT / GRE / Government Exams / Placement / Internship / Entrepreneurship (Cat 4)
 */
export type Form6CareerTrack =
  | 'GATE / CAT / GRE'
  | 'Government Examinations'
  | 'Placement'
  | 'Internship'
  | 'Entrepreneurship';

export interface Form6CareerData {
  formCategory: 'form-6-career';
  email: string;
  registerNumber: string;
  studentName: string;
  semester: number;
  year: string;
  section: string;
  track: Form6CareerTrack;
  // GATE / CAT / GRE
  examType?: 'GATE' | 'CAT' | 'GRE';
  examStatus?: 'Appeared' | 'Qualified';
  examRollNumber?: string;
  examScoreOrRank?: string;
  // Government Exams
  govtExamName?: string;
  govtSelectionDetails?: string;
  // Placement & Internship
  companyName?: string;
  roleOrOfferDetails?: string;
  internshipCategory?: 'Placed with Internship' | 'Internship without Placement (Min. 1 month)';
  internshipDurationMonths?: number;
  stipend?: string;
  // Entrepreneurship
  entrepreneurshipMilestone?: 'Workshop Attended' | 'Startup Registered' | 'Product Released';
  workshopDetails?: string;
  startupEntityAndRegNo?: string;
  productNameAndUrl?: string;
  date: string;
}

/**
 * FORM 7: SAP – 7) Sports & Games (Cat 6)
 */
export interface Form7SportsData {
  formCategory: 'form-7-sports';
  email: string;
  registerNumber: string;
  studentName: string;
  semester: number;
  year: string;
  section: string;
  sportName: string;
  tournamentName: string;
  date: string;
  venue: string;
  teamOrIndividual: 'Individual' | 'Team';
  participationLevel:
    | 'Inside'
    | 'Zone / Outside'
    | 'State / Inter-Zone'
    | 'National'
    | 'International';
  prizeWon: 'Participated' | 'Ist Prize' | '2nd Prize' | '3rd Prize';
  prizeDetails?: string;
}

export type SubmissionFormData =
  | Form1EventData
  | Form2CourseData
  | Form3IPTData
  | Form4MembershipData
  | Form5ResearchData
  | Form6CareerData
  | Form7SportsData;

export interface StudentSubmission {
  id: string;
  uniqueSubmissionCode: string; // e.g., SUB_2026_0001
  studentId: string;
  studentName: string;
  registerNumber: string;
  email: string;
  semester: number;
  year: string;
  section: string;
  officialCategoryId: OfficialSAPCategoryId;
  formCategoryId: SubmissionFormCategoryId;
  specificActivityType: string;
  activityTitle: string;
  participationDate: string;
  submittedAt: string;
  participationLevelLabel: string;
  institutionTypeLabel?: string;
  prizeLabel?: string;
  recommendedPoints: number;
  approvedPoints: number;
  verificationStatus: VerificationStatus;
  coordinatorRemarks: string;
  verifiedBy?: string;
  verifiedAt?: string;
  driveFolderUrl?: string;
  ambiguityNotice?: string;
  pointsNote?: string;
  formData: SubmissionFormData;
  attachments: SubmissionAttachment[];
}

export interface FilterConfiguration {
  searchQuery: string;
  officialCategoryId: OfficialSAPCategoryId | 'all';
  specificActivityType: string;
  eventName: string;
  studentName: string;
  registerNumber: string;
  semester: number | 'all';
  year: string | 'all';
  achievementPrize: string;
  verificationStatus: VerificationStatus | 'all';
  submittedFrom: string;
  submittedTo: string;
  sortBy:
    | 'submitted-desc'
    | 'submitted-asc'
    | 'date-desc'
    | 'date-asc'
    | 'points-desc'
    | 'points-asc'
    | 'name-asc';
}
