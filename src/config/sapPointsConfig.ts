import type {
  OfficialSAPCategoryId,
  SemesterPolicyInfo,
  SubmissionFormCategoryId,
} from '../types/sap';

/**
 * EXPLICIT CONFIGURABLE SAP POINTS MATRIX
 * Kongu Engineering College — Student Activity Points (w.e.f. 2025–26)
 *
 * Official Academic Tracking Policy:
 * - Semester I & II: Not Applicable (no mandatory SAP records)
 * - Semester III: Optional Historical Data (existing details may be added, never compulsory)
 * - Semester IV: Official starting semester for mandatory SAP tracking
 * - Semester V to VIII: Continuous cumulative tracking without resetting approved points
 * - Overall target: 150 approved points accumulated from Semester IV onwards
 *
 * Only coordinator-approved values count toward a student's official SAP total.
 */

export const SAP_CONFIG = {
  targetPoints: 150,
  officialTrackingStartSemester: 4,
  optionalHistoricalSemester: 3,
  institutionName: 'Kongu Engineering College',
  departmentName: 'Computer Science and Engineering',
  allowedEmailDomain: 'kongu.edu',
  driveRootFolderName: 'SAP',
  spreadsheetName: 'SAP_Master_Sheet',
} as const;

export const SEMESTER_TRACKING_POLICY: SemesterPolicyInfo[] = [
  {
    semester: 1,
    roman: 'I',
    label: 'Semester I',
    shortTag: 'Not Applicable',
    status: 'not-applicable',
    mandatory: false,
    countsTowardTarget: false,
    description: 'Not Applicable — no mandatory SAP records required.',
  },
  {
    semester: 2,
    roman: 'II',
    label: 'Semester II',
    shortTag: 'Not Applicable',
    status: 'not-applicable',
    mandatory: false,
    countsTowardTarget: false,
    description: 'Not Applicable — no mandatory SAP records required.',
  },
  {
    semester: 3,
    roman: 'III',
    label: 'Semester III',
    shortTag: 'Optional Historical',
    status: 'optional-historical',
    mandatory: false,
    countsTowardTarget: false,
    description: 'Optional Historical Data — records may be entered for archive, not compulsory.',
  },
  {
    semester: 4,
    roman: 'IV',
    label: 'Semester IV',
    shortTag: 'Official Start',
    status: 'active-start',
    mandatory: true,
    countsTowardTarget: true,
    description: 'Official starting semester for mandatory 150-point SAP accumulation.',
  },
  {
    semester: 5,
    roman: 'V',
    label: 'Semester V',
    shortTag: 'Continuous Tracking',
    status: 'active-continuous',
    mandatory: true,
    countsTowardTarget: true,
    description: 'Carries forward approved points from Semester IV onwards without reset.',
  },
  {
    semester: 6,
    roman: 'VI',
    label: 'Semester VI',
    shortTag: 'Continuous Tracking',
    status: 'active-continuous',
    mandatory: true,
    countsTowardTarget: true,
    description: 'Carries forward approved points from Semester IV–V without reset.',
  },
  {
    semester: 7,
    roman: 'VII',
    label: 'Semester VII',
    shortTag: 'Continuous Tracking',
    status: 'active-continuous',
    mandatory: true,
    countsTowardTarget: true,
    description: 'Carries forward approved points from Semester IV–VI without reset.',
  },
  {
    semester: 8,
    roman: 'VIII',
    label: 'Semester VIII',
    shortTag: 'Continuous Tracking',
    status: 'active-continuous',
    mandatory: true,
    countsTowardTarget: true,
    description: 'Final cumulative semester for completing 150 approved points.',
  },
];

export function getSemesterTrackingPolicy(semester: number): SemesterPolicyInfo {
  const matched = SEMESTER_TRACKING_POLICY.find((p) => p.semester === semester);
  if (matched) return matched;
  return semester >= SAP_CONFIG.officialTrackingStartSemester
    ? SEMESTER_TRACKING_POLICY[3]
    : SEMESTER_TRACKING_POLICY[2];
}

export interface CategoryConfigMeta {
  id: OfficialSAPCategoryId;
  slNo: number;
  name: string;
  shortName: string;
  sheetTabName: string;
  driveFolderName: string;
  maxPoints: number;
}

export const OFFICIAL_CATEGORY_CONFIG: Record<OfficialSAPCategoryId, CategoryConfigMeta> = {
  'cat-1': {
    id: 'cat-1',
    slNo: 1,
    name: 'Paper / Poster / Project Presentation',
    shortName: 'Presentations',
    sheetTabName: 'Paper_Project_Presentation',
    driveFolderName: 'Paper_Project_Presentation',
    maxPoints: 150,
  },
  'cat-2': {
    id: 'cat-2',
    slNo: 2,
    name: 'Project to Paper / Patent / Product / Copyright',
    shortName: 'Papers & IP',
    sheetTabName: 'Project_Paper_Patent_Copyright',
    driveFolderName: 'Project_Paper_Patent_Copyright',
    maxPoints: 100,
  },
  'cat-3': {
    id: 'cat-3',
    slNo: 3,
    name: 'Non-Credit VAC / IPT',
    shortName: 'VAC / Courses / IPT',
    sheetTabName: 'Non_Credit_VAC_IPT',
    driveFolderName: 'Non_Credit_VAC_IPT',
    maxPoints: 50,
  },
  'cat-4': {
    id: 'cat-4',
    slNo: 4,
    name: 'GATE / CAT / GRE / Govt Exams / Placement / Internship / Entrepreneurship',
    shortName: 'Exams, Placement & Startup',
    sheetTabName: 'GATE_Placement_Entrepreneurship',
    driveFolderName: 'GATE_Placement_Entrepreneurship',
    maxPoints: 150,
  },
  'cat-5': {
    id: 'cat-5',
    slNo: 5,
    name: 'Techno-Managerial Events',
    shortName: 'Techno-Managerial',
    sheetTabName: 'Techno_Managerial_Events',
    driveFolderName: 'Techno_Managerial_Events',
    maxPoints: 50,
  },
  'cat-6': {
    id: 'cat-6',
    slNo: 6,
    name: 'Sports & Games',
    shortName: 'Sports & Games',
    sheetTabName: 'Sports_Games',
    driveFolderName: 'Sports_Games',
    maxPoints: 100,
  },
  'cat-7': {
    id: 'cat-7',
    slNo: 7,
    name: 'Membership & Social Activities',
    shortName: 'Membership & Social',
    sheetTabName: 'Membership_Social_Activities',
    driveFolderName: 'Membership_Social_Activities',
    maxPoints: 100,
  },
  'cat-8': {
    id: 'cat-8',
    slNo: 8,
    name: 'Leadership / Organizing Events',
    shortName: 'Leadership',
    sheetTabName: 'Leadership_Organizing_Events',
    driveFolderName: 'Leadership_Organizing_Events',
    maxPoints: 50,
  },
};

export const CONFIGURABLE_POINT_VALUES = {
  cat1: {
    presentedInside: 5,
    presentedOutside: 10,
    presentedPremier: 20,
    prizeInside: 20,
    prizeOutside: 30,
    prizePremier: 50,
  },
  cat2: {
    sciSubmitted: 10,
    sciPublished: 50,
    wosScopusSubmitted: 10,
    wosScopusPublished: 30,
    otherJournalConf: 5,
    patentApplied: 10,
    patentPublished: 20,
    patentObtained: 100,
    copyrightApplied: 5,
    copyrightObtainedOrPublished: 10,
  },
  cat3: {
    vacOrIptMin10PhysicalDays: 25,
    iptMin5PhysicalDays: 10,
  },
  cat4: {
    gateAppeared: 25,
    gateQualified: 100,
    clearedGovtExams: 100,
    placed: 100,
    placedWithInternship: 100,
    internshipWithoutPlacementMin1Month: 25,
    entrepreneurshipWorkshop: 10,
    entrepreneurshipStartupRegistered: 50,
    entrepreneurshipProductReleased: 100,
  },
  cat5: {
    participatedInsidePhysical: 2,
    participatedOutsideStateNationalPhysical: 5,
    participatedOutsideInternationalPhysical: 20,
    prizeInside: 10,
    prizeOutsideStateNational: 20,
    prizeOutsideInternational: 50,
  },
  cat6: {
    participatedInside: 2,
    participatedZoneOutside: 10,
    participatedStateInterZone: 20,
    // Merged column "50 / 100" in PDF: National (50) vs International (100)
    participatedNational: 50,
    participatedInternational: 100,
    prizeInside: 5,
    prizeZoneOutside: 20,
    prizeStateInterZone: 40,
    prizeNationalInternational: 100,
  },
  cat7: {
    membershipNccNss: 20,
    membershipProfessionalSociety: 5,
    membershipCellsClubs: 2,
    socialBloodDonationOrShort: 5,
    social1To2Weeks: 20,
    socialMoreThan2Weeks: 30,
  },
  cat8: {
    chairmanSecretaryTreasurer: 20,
    jointSecretaryViceChairman: 10,
    ecMember: 5,
    classPlacementCellIvIptCoordinator: 5,
    otherLeadershipBaseline: 5,
  },
} as const;

export interface AmbiguityFlagDefinition {
  code: string;
  categoryId: OfficialSAPCategoryId;
  title: string;
  description: string;
  requiresCoordinatorConfirmation: boolean;
}

export const AMBIGUOUS_RULE_FLAGS: Record<string, AmbiguityFlagDefinition> = {
  FORM1_HACKATHON_CONTEST: {
    code: 'FORM1_HACKATHON_CONTEST',
    categoryId: 'cat-5',
    title: 'Form 1 Event Classification & Physical Mode Check',
    description:
      'Form 1 covers Paper/Project Presentations (Cat 1) and Hackathons/Contests/Techno-Managerial Events (Cat 5). Confirm whether this event is Cat 5 (Techno-Managerial, physical participation only) or Cat 1 (Project Presentation), and verify physical attendance from the certificate.',
    requiresCoordinatorConfirmation: true,
  },
  FORM1_TECHNO_PHYSICAL_CHECK: {
    code: 'FORM1_TECHNO_PHYSICAL_CHECK',
    categoryId: 'cat-5',
    title: 'Confirm Physical Participation (Cat 5)',
    description:
      'Official Cat 5 rules grant participation points only for physical events. Verify attendance mode on the PDF certificate.',
    requiresCoordinatorConfirmation: true,
  },
  FORM2_PHYSICAL_DURATION_CHECK: {
    code: 'FORM2_PHYSICAL_DURATION_CHECK',
    categoryId: 'cat-3',
    title: 'Verify Physical Mode & 10-Day Requirement (Cat 3)',
    description:
      'Cat 3 awards 25 pts only if the Non-formal / VAC / 1-Credit / Certification course satisfies ≥ 10 physical days.',
    requiresCoordinatorConfirmation: true,
  },
  FORM3_INTERNSHIP_ROUTING: {
    code: 'FORM3_INTERNSHIP_ROUTING',
    categoryId: 'cat-3',
    title: 'Verify IPT / Internship Category (Cat 3 vs. Cat 4)',
    description:
      'In-Plant Training & short physical internships map to Cat 3 (5–9 days = 10 pts, ≥ 10 days = 25 pts, max 50). "Internship with Job" maps to Cat 4 (Placed with Internship = 100 pts), and ≥ 1 month internships without job may map to Cat 3 (25 pts) or Cat 4 (25 pts, max 150).',
    requiresCoordinatorConfirmation: true,
  },
  FORM4_POSITION_CLASSIFICATION: {
    code: 'FORM4_POSITION_CLASSIFICATION',
    categoryId: 'cat-8',
    title: 'Confirm Leadership Role Tier & Society Type (Cat 7 / Cat 8)',
    description:
      'Verify exact role tier (Chairman/Secretary/Treasurer 20, Joint Sec/Vice Chair 10, EC/Coordinator 5) or membership type (NCC/NSS 20, Society 5, Club 2) from the PDF certificate.',
    requiresCoordinatorConfirmation: true,
  },
  CAT7_SOCIAL_ALIGNMENT: {
    code: 'CAT7_SOCIAL_ALIGNMENT',
    categoryId: 'cat-7',
    title: 'Ambiguous Social Activities Column Alignment (Cat 7)',
    description:
      'Supplied matrix tables differ between (Blood Donation: 5, 1–2 Weeks: 20, >2 Weeks: 30) and (1–2 Weeks: 5, >2 Weeks: 20). Confirm exact points manually during verification.',
    requiresCoordinatorConfirmation: true,
  },
  CAT6_NAT_INTL_MERGED: {
    code: 'CAT6_NAT_INTL_MERGED',
    categoryId: 'cat-6',
    title: 'Merged National / International Participation Column (Cat 6)',
    description:
      'The official Sports & Games matrix lists "50 / 100" in the National / International participation column (50 for National, 100 for International). Confirm exact level during verification.',
    requiresCoordinatorConfirmation: true,
  },
  CAT2_COPYRIGHT_ALIGNMENT: {
    code: 'CAT2_COPYRIGHT_ALIGNMENT',
    categoryId: 'cat-2',
    title: 'Copyright Obtained vs. Published Alignment (Cat 2)',
    description:
      'Official matrix lists Copyright Applied (5 pts) and Published / Obtained (10 pts). Confirm stage proof during verification.',
    requiresCoordinatorConfirmation: true,
  },
};

export interface OfficialFormDefinition {
  id: SubmissionFormCategoryId;
  shortCode: string;
  officialTitle: string;
  subtitle: string;
  mappedCategoryLabels: string[];
  uploadSummary: string;
}

/**
 * All SEVEN distinct SAP student form cards covering all EIGHT official SAP categories.
 */
export const OFFICIAL_STUDENT_FORMS: OfficialFormDefinition[] = [
  {
    id: 'form-1-events',
    shortCode: 'Form 1',
    officialTitle: 'SAP – 1) Paper/Project/Hackathon/Contest/Techno Managerial Events',
    subtitle:
      'Paper Presentation, Project Presentation, Hackathon, Contest, and Techno Managerial Events.',
    mappedCategoryLabels: [
      'Sl. 1 — Paper / Poster / Project Presentation (Max 150)',
      'Sl. 5 — Techno-Managerial Events (Max 50)',
    ],
    uploadSummary: 'Certificate: PDF only · Max 1 file · Max 1 MB',
  },
  {
    id: 'form-2-courses',
    shortCode: 'Form 2',
    officialTitle: 'SAP – 2) Non-formal / 1-Credit / Certification Courses Attended',
    subtitle:
      'Non-formal Course, 1-Credit Course, Certification Course, or Other courses with faculty & resource person details.',
    mappedCategoryLabels: ['Sl. 3 — Non-Credit VAC / IPT (Max 50)'],
    uploadSummary: 'Certificates: PDF only · Up to 5 files · Max 1 MB per file',
  },
  {
    id: 'form-3-ipt',
    shortCode: 'Form 3',
    officialTitle: 'SAP – 3) In-Plant Training / Internship Attended',
    subtitle:
      'In-Plant Training or Internship with company contact details, stipend, geotagged photos, certificate, and signed report.',
    mappedCategoryLabels: [
      'Sl. 3 — Non-Credit VAC / IPT (Max 50)',
      'Sl. 4 — Placement / Internship (Max 150)',
    ],
    uploadSummary:
      '2–5 Geotagged Photos (Max 1 MB each, EXIF preserved) · 1 Certificate PDF (Max 1 MB) · 1 Signed Report PDF (Max 10 MB)',
  },
  {
    id: 'form-4-membership',
    shortCode: 'Form 4',
    officialTitle: 'SAP – 4) Membership / Leadership / Organizing Events / Social Activities',
    subtitle:
      'Cell, Club, Society, NCC, or NSS memberships, student leadership/organizing positions, and NSS/NCC social activities.',
    mappedCategoryLabels: [
      'Sl. 7 — Membership & Social Activities (Max 100)',
      'Sl. 8 — Leadership / Organizing Events (Max 50)',
    ],
    uploadSummary: 'Certificate: PDF only · Max 1 file · Max 1 MB',
  },
  {
    id: 'form-5-research',
    shortCode: 'Form 5',
    officialTitle: 'SAP – 5) Research Paper / Patent / Copyright',
    subtitle:
      'SCI Indexed, Web of Science / Scopus, Other Journal / Conference publications, Patents, and Copyrights.',
    mappedCategoryLabels: ['Sl. 2 — Project to Paper / Patent / Copyright (Max 100)'],
    uploadSummary: 'Proof Document: PDF only · Up to 2 files · Max 1 MB per file',
  },
  {
    id: 'form-6-career',
    shortCode: 'Form 6',
    officialTitle:
      'SAP – 6) GATE / CAT / GRE / Government Exams / Placement / Internship / Entrepreneurship',
    subtitle:
      'Competitive exam scorecards, govt exam selections, placements, ≥ 1-month internships, workshops, startups & released products.',
    mappedCategoryLabels: ['Sl. 4 — GATE / Placement / Entrepreneurship (Max 150)'],
    uploadSummary: 'Supporting Proof: PDF only · Up to 2 files · Max 2 MB per file',
  },
  {
    id: 'form-7-sports',
    shortCode: 'Form 7',
    officialTitle: 'SAP – 7) Sports & Games',
    subtitle:
      'Inside, Zone / Outside, State / Inter-Zone, National, and International sports participation and prizes.',
    mappedCategoryLabels: ['Sl. 6 — Sports & Games (Max 100)'],
    uploadSummary: 'Certificate PDF (Max 1 MB) · Optional Match Photo/Sheet (Max 1 MB)',
  },
];
