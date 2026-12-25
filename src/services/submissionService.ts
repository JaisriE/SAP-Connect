import { OFFICIAL_CATEGORY_CONFIG } from '../config/sapPointsConfig';
import type { AuthSession } from '../types/auth';
import type { OfficialSAPCategoryId, SubmissionFormCategoryId } from '../types/sap';
import type {
  FilterConfiguration,
  StudentSubmission,
  SubmissionAttachment,
  SubmissionFormData,
  VerificationStatus,
} from '../types/submission';
import {
  doesSubmissionBelongToStudent,
  evaluateSubmissionPoints,
  extractActivityTitle,
  extractParticipationDate,
  extractSpecificActivityType,
} from '../utils/calculations';
import { isGasBackendConfigured } from './config';
import { callGasApi } from './gasApiClient';

export interface CreateSubmissionPayload {
  session: AuthSession;
  formData: SubmissionFormData;
  attachments: SubmissionAttachment[];
}

export interface VerifySubmissionPayload {
  session: AuthSession;
  submissionId: string;
  verificationStatus: Exclude<VerificationStatus, 'pending'>;
  approvedPoints: number;
  officialCategoryId: OfficialSAPCategoryId;
  coordinatorRemarks: string;
}

export interface ISubmissionService {
  fetchSubmissions(session: AuthSession): Promise<StudentSubmission[]>;

  createSubmission(payload: CreateSubmissionPayload): Promise<{
    submission: StudentSubmission;
    allSubmissions: StudentSubmission[];
  }>;

  verifySubmission(payload: VerifySubmissionPayload): Promise<StudentSubmission[]>;

  deleteSubmission(
    submissionId: string,
    session: AuthSession
  ): Promise<StudentSubmission[]>;

  filterSubmissions(
    submissions: StudentSubmission[],
    filters: FilterConfiguration
  ): StudentSubmission[];
}

function requireBackend(session: AuthSession): void {
  if (!isGasBackendConfigured()) {
    throw new Error(
      'SAP backend is not configured. Please contact the SAP coordinator.'
    );
  }

  if (
    !session ||
    (session.authMode !== 'google' && session.authMode !== 'password') ||
    !session.idToken
  ) {
    throw new Error('A valid institutional SAP login is required.');
  }

  if (session.user.role !== 'student' && session.user.role !== 'coordinator') {
    throw new Error('Please select Student or Coordinator login.');
  }
}

const VALID_CATEGORY_IDS: OfficialSAPCategoryId[] = [
  'cat-1',
  'cat-2',
  'cat-3',
  'cat-4',
  'cat-5',
  'cat-6',
  'cat-7',
  'cat-8',
];

const VALID_FORM_IDS: SubmissionFormCategoryId[] = [
  'form-1-events',
  'form-2-courses',
  'form-3-ipt',
  'form-4-membership',
  'form-5-research',
  'form-6-career',
  'form-7-sports',
];

function normalizeVerificationStatus(raw: unknown): VerificationStatus {
  const s = String(raw ?? 'pending').trim().toLowerCase();
  if (s === 'approved' || s === 'verified' || s === 'accepted') return 'approved';
  if (s === 'rejected' || s === 'declined') return 'rejected';
  return 'pending';
}

function normalizeFormCategoryId(raw: unknown): SubmissionFormCategoryId {
  const val = String(raw ?? '').trim() as SubmissionFormCategoryId;
  return VALID_FORM_IDS.includes(val) ? val : 'form-1-events';
}

function normalizeOfficialCategoryId(
  raw: unknown,
  formCategoryId: SubmissionFormCategoryId
): OfficialSAPCategoryId {
  const str = String(raw ?? '').trim().toLowerCase();
  const matched = VALID_CATEGORY_IDS.find((c) => c === str);
  if (matched) return matched;

  switch (formCategoryId) {
    case 'form-5-research':
      return 'cat-2';
    case 'form-2-courses':
    case 'form-3-ipt':
      return 'cat-3';
    case 'form-6-career':
      return 'cat-4';
    case 'form-7-sports':
      return 'cat-6';
    case 'form-4-membership':
      return 'cat-7';
    default:
      return 'cat-1';
  }
}

function normalizeAttachments(raw: unknown): SubmissionAttachment[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item, idx) => ({
      id: String(item.id ?? `att-${idx}-${Date.now()}`),
      fileName: String(item.fileName ?? `Document_${idx + 1}.pdf`),
      fileSize: Number(item.fileSize ?? 0) || 0,
      fileType: String(item.fileType ?? 'application/pdf'),
      attachmentRole:
        (String(item.attachmentRole ?? 'certificate') as SubmissionAttachment['attachmentRole']) ||
        'certificate',
      previewUrl: item.previewUrl ? String(item.previewUrl) : undefined,
      driveFileId: item.driveFileId ? String(item.driveFileId) : undefined,
      driveUrl: item.driveUrl ? String(item.driveUrl) : undefined,
      uploadedAt: String(item.uploadedAt ?? new Date().toISOString()),
    }));
}

/**
 * Normalizes a raw submission row from Apps Script / Google Sheets so sorting,
 * filtering, point calculations, and previews remain safe across legacy/new rows.
 */
export function normalizeSubmissionRecord(raw: unknown): StudentSubmission | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  const id = String(r.id ?? r.submissionId ?? '').trim();
  const email = String(r.email ?? '').trim().toLowerCase();
  const registerNumber = String(r.registerNumber ?? '').trim().toUpperCase();
  if (!id && !email && !registerNumber) return null;

  const formCategoryId = normalizeFormCategoryId(r.formCategoryId ?? (r.formData as Record<string, unknown> | undefined)?.formCategory);
  const officialCategoryId = normalizeOfficialCategoryId(r.officialCategoryId, formCategoryId);
  const rawFd =
    r.formData && typeof r.formData === 'object'
      ? (r.formData as Record<string, unknown>)
      : {};
  const semesterRaw = Number(r.semester ?? rawFd.semester ?? 4);
  const semester = Number.isFinite(semesterRaw) && semesterRaw > 0 ? semesterRaw : 4;
  const year = String(r.year ?? 'II').trim() || 'II';
  const section = String(r.section ?? 'B').trim() || 'B';
  const studentName = String(r.studentName ?? r.name ?? '').trim() || registerNumber || email;
  const rawStudentId = String(r.studentId ?? '').trim();
  const studentId =
    rawStudentId ||
    `stu-${registerNumber ? registerNumber.toLowerCase() : email.split('@')[0]}`;

  const submittedAt = String(r.submittedAt ?? '').trim() || new Date().toISOString();
  const participationDate =
    String(r.participationDate ?? '').trim() || submittedAt.slice(0, 10);

  const formData = {
    email,
    registerNumber,
    studentName,
    year,
    section,
    ...rawFd,
    semester,
    formCategory: normalizeFormCategoryId(rawFd.formCategory ?? formCategoryId),
  } as SubmissionFormData;

  let derivedActivityType = String(r.specificActivityType ?? '').trim();
  if (!derivedActivityType) {
    try {
      derivedActivityType = extractSpecificActivityType(formData);
    } catch {
      derivedActivityType = '';
    }
  }

  let derivedTitle = String(r.activityTitle ?? '').trim();
  if (!derivedTitle) {
    try {
      derivedTitle = extractActivityTitle(formData) || 'SAP Activity';
    } catch {
      derivedTitle = 'SAP Activity';
    }
  }

  const recommendedRaw = Number(r.recommendedPoints ?? 0);
  const approvedRaw = Number(r.approvedPoints ?? 0);

  return {
    id: id || `sub-${registerNumber}-${submittedAt}`,
    uniqueSubmissionCode:
      String(r.uniqueSubmissionCode ?? id).trim() || id,
    studentId,
    studentName,
    registerNumber,
    email,
    semester,
    year,
    section,
    officialCategoryId,
    formCategoryId,
    specificActivityType: derivedActivityType || 'SAP Activity',
    activityTitle: derivedTitle,
    participationDate,
    submittedAt,
    participationLevelLabel: String(r.participationLevelLabel ?? '').trim(),
    institutionTypeLabel: r.institutionTypeLabel
      ? String(r.institutionTypeLabel).trim()
      : undefined,
    prizeLabel: r.prizeLabel ? String(r.prizeLabel).trim() : undefined,
    recommendedPoints: Number.isFinite(recommendedRaw) ? recommendedRaw : 0,
    approvedPoints: Number.isFinite(approvedRaw) ? approvedRaw : 0,
    verificationStatus: normalizeVerificationStatus(r.verificationStatus),
    coordinatorRemarks: String(r.coordinatorRemarks ?? '').trim(),
    verifiedBy: r.verifiedBy ? String(r.verifiedBy).trim() : undefined,
    verifiedAt: r.verifiedAt ? String(r.verifiedAt).trim() : undefined,
    driveFolderUrl: r.driveFolderUrl ? String(r.driveFolderUrl).trim() : undefined,
    ambiguityNotice: r.ambiguityNotice
      ? String(r.ambiguityNotice).trim()
      : undefined,
    pointsNote: r.pointsNote ? String(r.pointsNote).trim() : undefined,
    formData,
    attachments: normalizeAttachments(r.attachments),
  };
}

export function normalizeSubmissions(rawList: unknown): StudentSubmission[] {
  if (!Array.isArray(rawList)) return [];
  const out: StudentSubmission[] = [];
  for (const item of rawList) {
    const normalized = normalizeSubmissionRecord(item);
    if (normalized) out.push(normalized);
  }
  return out;
}

function buildMetaLabels(formData: SubmissionFormData): {
  levelLabel: string;
  instLabel?: string;
  prizeLabel?: string;
} {
  switch (formData.formCategory) {
    case 'form-1-events':
      return {
        levelLabel: `${formData.insideOutside} · ${formData.level}`,
        instLabel: formData.institutionType,
        prizeLabel: formData.prizeWon,
      };

    case 'form-2-courses':
      return {
        levelLabel: `${formData.totalDays} Days · ${formData.courseType}`,
      };

    case 'form-3-ipt':
      return {
        levelLabel: `${formData.totalDays} Days · ${formData.trainingType}`,
      };

    case 'form-4-membership':
      return {
        levelLabel:
          formData.position === 'Other applicable leadership positions' &&
          formData.leadershipPositionDetail
            ? formData.leadershipPositionDetail
            : formData.position,
      };

    case 'form-5-research':
      return {
        levelLabel: `${formData.classificationType} · ${formData.stage}`,
        prizeLabel: formData.stage,
      };

    case 'form-6-career':
      return {
        levelLabel: formData.track,
        prizeLabel:
          formData.examStatus ||
          formData.entrepreneurshipMilestone ||
          formData.internshipCategory ||
          (formData.track === 'Placement' ? 'Placed' : 'Cleared'),
      };

    case 'form-7-sports':
      return {
        levelLabel: `${formData.participationLevel} · ${formData.teamOrIndividual}`,
        prizeLabel: formData.prizeWon,
      };
  }
}

export const submissionService: ISubmissionService = {
  async fetchSubmissions(session: AuthSession): Promise<StudentSubmission[]> {
    requireBackend(session);

    const response = await callGasApi<{
      submissions: unknown[];
    }>(
      'listSubmissions',
      {
        preferredRole: session.user.role,
      },
      session.idToken
    );

    if (!response || !Array.isArray(response.submissions)) {
      throw new Error('Invalid submissions response from SAP backend.');
    }

    const normalized = normalizeSubmissions(response.submissions);

    if (session.user.role === 'student') {
      return normalized.filter((submission) =>
        doesSubmissionBelongToStudent(submission, session.user)
      );
    }

    return normalized;
  },

  async createSubmission(payload: CreateSubmissionPayload) {
    const { session, formData, attachments } = payload;

    requireBackend(session);

    if (session.user.role !== 'student') {
      throw new Error('Only students can submit SAP activities.');
    }

    if (formData.semester === 1 || formData.semester === 2) {
      throw new Error(
        'Semester I and II are marked Not Applicable. Official SAP tracking begins from Semester IV (Semester III is optional historical data).'
      );
    }

    if (
      formData.email.toLowerCase() !== session.user.email.toLowerCase() ||
      (session.user.registerNumber &&
        formData.registerNumber.toUpperCase() !==
          session.user.registerNumber.toUpperCase())
    ) {
      throw new Error(
        'Identity mismatch: use your verified institutional student account.'
      );
    }

    const evaluation = evaluateSubmissionPoints(formData);
    const meta = buildMetaLabels(formData);
    const specificActivityType = extractSpecificActivityType(formData);

    const categoryConfig =
      OFFICIAL_CATEGORY_CONFIG[evaluation.officialCategoryId];

    if (!categoryConfig) {
      throw new Error('Invalid SAP activity category.');
    }

    const response = await callGasApi<{
      submission: unknown;
      submissions: unknown[];
    }>(
      'submitActivity',
      {
        preferredRole: session.user.role,
        formData,
        recommendedPoints: evaluation.recommendedPoints,
        officialCategoryId: evaluation.officialCategoryId,
        specificActivityType,
        sheetTabName: categoryConfig.sheetTabName,
        driveFolderName: categoryConfig.driveFolderName,
        pointsNote: evaluation.pointsNote,
        ambiguityNotice: evaluation.ambiguityNotice ?? '',
        activityTitle: extractActivityTitle(formData),
        participationDate: extractParticipationDate(formData),
        participationLevelLabel: meta.levelLabel,
        institutionTypeLabel: meta.instLabel ?? '',
        prizeLabel: meta.prizeLabel ?? '',
        attachments: attachments.map((attachment) => ({
          fileName: attachment.fileName,
          fileSize: attachment.fileSize,
          fileType: attachment.fileType,
          attachmentRole: attachment.attachmentRole,
          rawBase64: attachment.rawBase64 ?? '',
        })),
      },
      session.idToken
    );

    if (!response?.submission || !Array.isArray(response.submissions)) {
      throw new Error(
        'Invalid submission response. Check the Apps Script submitActivity response.'
      );
    }

    const normalizedSubmission = normalizeSubmissionRecord(response.submission);
    if (!normalizedSubmission) {
      throw new Error('Invalid created submission record returned by backend.');
    }

    const ownSubmissions = normalizeSubmissions(response.submissions).filter(
      (submission) => doesSubmissionBelongToStudent(submission, session.user)
    );

    return {
      submission: normalizedSubmission,
      allSubmissions: ownSubmissions,
    };
  },

  async verifySubmission(
    payload: VerifySubmissionPayload
  ): Promise<StudentSubmission[]> {
    const {
      session,
      submissionId,
      verificationStatus,
      approvedPoints,
      officialCategoryId,
      coordinatorRemarks,
    } = payload;

    requireBackend(session);

    if (session.user.role !== 'coordinator') {
      throw new Error(
        'Only authorized SAP coordinators can verify submissions.'
      );
    }

    if (
      !Number.isFinite(approvedPoints) ||
      approvedPoints < 0 ||
      !Number.isInteger(approvedPoints)
    ) {
      throw new Error(
        'Approved SAP points must be a non-negative whole number.'
      );
    }

    if (verificationStatus === 'rejected' && !coordinatorRemarks.trim()) {
      throw new Error(
        'Please provide coordinator remarks explaining the rejection.'
      );
    }

    const finalPoints =
      verificationStatus === 'approved' ? approvedPoints : 0;

    const response = await callGasApi<{
      submissions: unknown[];
    }>(
      'verifySubmission',
      {
        preferredRole: session.user.role,
        submissionId,
        verificationStatus,
        approvedPoints: finalPoints,
        officialCategoryId,
        coordinatorRemarks: coordinatorRemarks.trim(),
      },
      session.idToken
    );

    if (!response || !Array.isArray(response.submissions)) {
      throw new Error('Invalid verification response from SAP backend.');
    }

    return normalizeSubmissions(response.submissions);
  },

  async deleteSubmission(
    submissionId: string,
    session: AuthSession
  ): Promise<StudentSubmission[]> {
    requireBackend(session);

    if (session.user.role !== 'coordinator') {
      throw new Error(
        'Only authorized SAP coordinators can delete submissions.'
      );
    }

    const response = await callGasApi<{
      submissions: unknown[];
    }>(
      'deleteSubmission',
      {
        submissionId,
        preferredRole: session.user.role,
      },
      session.idToken
    );

    if (!response || !Array.isArray(response.submissions)) {
      throw new Error('Invalid deletion response from SAP backend.');
    }

    return normalizeSubmissions(response.submissions);
  },

  filterSubmissions(
    submissions: StudentSubmission[],
    filters: FilterConfiguration
  ): StudentSubmission[] {
    const query = filters.searchQuery.trim().toLowerCase();
    const nameFilter = filters.studentName.trim().toLowerCase();
    const regFilter = filters.registerNumber.trim().toLowerCase();
    const eventFilter = filters.eventName.trim().toLowerCase();
    const activityTypeFilter =
      filters.specificActivityType.trim().toLowerCase();
    const prizeFilter = filters.achievementPrize.trim().toLowerCase();

    const filtered = submissions.filter((sub) => {
      if (query) {
        const haystack = [
          sub.uniqueSubmissionCode,
          sub.studentName,
          sub.registerNumber,
          sub.activityTitle,
          sub.specificActivityType,
          sub.participationLevelLabel,
          sub.institutionTypeLabel ?? '',
          sub.prizeLabel ?? '',
          sub.coordinatorRemarks,
        ]
          .join(' ')
          .toLowerCase();

        if (!haystack.includes(query)) return false;
      }

      if (
        filters.officialCategoryId !== 'all' &&
        sub.officialCategoryId !== filters.officialCategoryId
      ) {
        return false;
      }

      if (
        activityTypeFilter &&
        activityTypeFilter !== 'all' &&
        (sub.specificActivityType ?? '').toLowerCase() !== activityTypeFilter
      ) {
        return false;
      }

      if (
        eventFilter &&
        !(sub.activityTitle ?? '').toLowerCase().includes(eventFilter)
      ) {
        return false;
      }

      if (
        nameFilter &&
        !(sub.studentName ?? '').toLowerCase().includes(nameFilter)
      ) {
        return false;
      }

      if (
        regFilter &&
        !(sub.registerNumber ?? '').toLowerCase().includes(regFilter)
      ) {
        return false;
      }

      if (
        filters.semester !== 'all' &&
        sub.semester !== filters.semester
      ) {
        return false;
      }

      if (filters.year !== 'all' && sub.year !== filters.year) {
        return false;
      }

      if (prizeFilter && prizeFilter !== 'all') {
        const prizeVal = (sub.prizeLabel ?? '').toLowerCase();
        const levelVal = (sub.participationLevelLabel ?? '').toLowerCase();

        if (prizeFilter === 'participated') {
          if (prizeVal && prizeVal !== 'participated') return false;
        } else if (prizeFilter === 'any-prize') {
          if (!prizeVal || prizeVal === 'participated') return false;
        } else if (
          prizeFilter === 'ist prize' ||
          prizeFilter === '1st prize'
        ) {
          if (prizeVal !== 'ist prize' && prizeVal !== '1st prize') {
            return false;
          }
        } else if (
          !prizeVal.includes(prizeFilter) &&
          !levelVal.includes(prizeFilter)
        ) {
          return false;
        }
      }

      if (
        filters.verificationStatus !== 'all' &&
        sub.verificationStatus !== filters.verificationStatus
      ) {
        return false;
      }

      const subDateOnly = (sub.submittedAt ?? '').slice(0, 10);

      if (filters.submittedFrom && subDateOnly < filters.submittedFrom) {
        return false;
      }

      if (filters.submittedTo && subDateOnly > filters.submittedTo) {
        return false;
      }

      return true;
    });

    return [...filtered].sort((a, b) => {
      switch (filters.sortBy) {
        case 'submitted-asc':
          return (a.submittedAt ?? '').localeCompare(b.submittedAt ?? '');

        case 'date-desc':
          return (b.participationDate ?? '').localeCompare(a.participationDate ?? '');

        case 'date-asc':
          return (a.participationDate ?? '').localeCompare(b.participationDate ?? '');

        case 'points-desc':
          return b.approvedPoints - a.approvedPoints;

        case 'points-asc':
          return a.approvedPoints - b.approvedPoints;

        case 'name-asc':
          return (a.studentName ?? '').localeCompare(b.studentName ?? '');

        case 'submitted-desc':
        default:
          return (b.submittedAt ?? '').localeCompare(a.submittedAt ?? '');
      }
    });
  },
};
