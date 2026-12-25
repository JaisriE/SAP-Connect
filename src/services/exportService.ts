import JSZip from 'jszip';
import * as XLSX from 'xlsx';
import { SAP_CATEGORIES } from '../data/sapCategories';
import type { UserRole } from '../types/auth';
import type { OfficialSAPCategoryId } from '../types/sap';
import type { StudentSubmission } from '../types/submission';
import { formatDate, sanitizeFilename } from '../utils/formatters';
import { documentService } from './documentService';

export interface IExportService {
  exportSubmissionsToExcel(submissions: StudentSubmission[], filenamePrefix?: string): void;
  exportSubmissionsToCsv(submissions: StudentSubmission[], filenamePrefix?: string): void;
  exportStudentSAPSummaryToExcel(
    rows: Array<{
      registerNumber: string;
      studentName: string;
      earnedPoints: number;
      historicalOptionalApprovedPoints?: number;
      pendingCount: number;
      approvedCount: number;
      rejectedCount: number;
      targetPoints: number;
      remainingPoints: number;
      achievementPercentage: number;
      totalSubmissions: number;
    }>,
    filenamePrefix?: string
  ): void;
  exportDocumentsAsZip(
    submissions: StudentSubmission[],
    zipFilename?: string,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<{ fileCount: number }>;
  exportEventCertificatesAsZip(
    submissions: StudentSubmission[],
    eventName: string,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<{ fileCount: number }>;
  exportCategoryDocumentsAsZip(
    submissions: StudentSubmission[],
    categoryId: OfficialSAPCategoryId,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<{ fileCount: number }>;
}

function getCategoryName(catId: string): string {
  return SAP_CATEGORIES.find((c) => c.id === catId)?.name ?? catId;
}

function flattenSubmissionDetails(sub: StudentSubmission): Record<string, string | number> {
  const fd = sub.formData;
  const base: Record<string, string | number> = {
    'Submission ID': sub.uniqueSubmissionCode,
    'Student Name': sub.studentName,
    'Register Number': sub.registerNumber,
    Email: sub.email,
    Semester: sub.semester,
    Year: sub.year,
    Section: sub.section,
    'Official SAP Category': getCategoryName(sub.officialCategoryId),
    'Specific Activity Type': sub.specificActivityType,
    'Activity / Event Title': sub.activityTitle,
    'Participation Date': formatDate(sub.participationDate),
    'Participation Level / Type': sub.participationLevelLabel,
    'Institution Type': sub.institutionTypeLabel ?? '—',
    'Achievement / Prize': sub.prizeLabel ?? '—',
    'Verification Status': sub.verificationStatus.toUpperCase(),
    'Approved SAP Points': sub.approvedPoints,
    'Suggested Rule Points': sub.recommendedPoints,
    'Coordinator Remarks': sub.coordinatorRemarks || '—',
    'Verified By': sub.verifiedBy ?? '—',
    'Drive Folder URL': sub.driveFolderUrl ?? '—',
    'Attachments Count': sub.attachments.length,
    'Submitted Timestamp': sub.submittedAt,
  };

  switch (fd.formCategory) {
    case 'form-1-events':
      return {
        ...base,
        Type: fd.eventType,
        'Inside / Outside': fd.insideOutside,
        Level: fd.level,
        'Name of the College': fd.collegeName,
      };
    case 'form-2-courses':
      return {
        ...base,
        'Type of Course':
          fd.courseType === 'Other' && fd.otherCourseType ? fd.otherCourseType : fd.courseType,
        'From Date': fd.fromDate,
        'To Date': fd.toDate,
        'Total Number of Days': fd.totalDays,
        'Name of Faculty In-charges': fd.facultyIncharges,
        'Name of Industry': fd.industryName ?? '—',
        'External Resource Person Name': fd.externalResourcePerson ?? '—',
      };
    case 'form-3-ipt':
      return {
        ...base,
        Type:
          fd.trainingType === 'Other' && fd.otherTrainingType
            ? fd.otherTrainingType
            : fd.trainingType,
        'From Date': fd.fromDate,
        'To Date': fd.toDate,
        'Total Number of Days': fd.totalDays,
        'Name of Company / Industry': fd.companyName,
        Place: fd.place,
        'Address of Company': fd.companyAddress,
        'Type of Industry':
          fd.industryType === 'Other' && fd.otherIndustryType
            ? fd.otherIndustryType
            : fd.industryType,
        'Company Contact Person Name': fd.contactPersonName,
        'Company Contact Person Contact Number': fd.contactPersonPhone,
        'Skills Acquired': fd.skillsAcquired,
        Stipend: fd.stipend ?? '—',
        'Only Internship / Internship with Job': fd.internshipEmploymentType ?? '—',
      };
    case 'form-4-membership':
      return {
        ...base,
        'Cell / Club / Society Name / NCC / NSS': fd.organizationName,
        Position:
          fd.position === 'Other applicable leadership positions' && fd.leadershipPositionDetail
            ? fd.leadershipPositionDetail
            : fd.position,
        'Details of Social Activities (NSS/NCC)': fd.socialActivityDetails ?? '—',
      };
    case 'form-5-research':
      return {
        ...base,
        Classification: fd.classificationType,
        Stage: fd.stage,
        'Journal / Conference / Registry': fd.publicationOrRegistryName,
        'DOI / ISSN / Application No.': fd.referenceNumber ?? '—',
      };
    case 'form-6-career':
      return {
        ...base,
        Track: fd.track,
        'Company / Exam / Startup':
          fd.companyName ||
          fd.examType ||
          fd.govtExamName ||
          fd.startupEntityAndRegNo ||
          fd.productNameAndUrl ||
          fd.workshopDetails ||
          '—',
        Details:
          fd.roleOrOfferDetails ||
          fd.examScoreOrRank ||
          fd.govtSelectionDetails ||
          fd.internshipCategory ||
          fd.entrepreneurshipMilestone ||
          '—',
      };
    case 'form-7-sports':
      return {
        ...base,
        'Sport / Game': fd.sportName,
        Tournament: fd.tournamentName,
        Venue: fd.venue,
        Format: fd.teamOrIndividual,
        'Prize Details': fd.prizeDetails ?? '—',
      };
  }
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1500);
}

export const exportService: IExportService = {
  exportSubmissionsToExcel(
    submissions: StudentSubmission[],
    filenamePrefix = 'SAP_CSE_Submissions'
  ): void {
    const rows = submissions.map(flattenSubmissionDetails);
    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'SAP Submissions');

    const dateStamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `${filenamePrefix}_${dateStamp}.xlsx`);
  },

  exportSubmissionsToCsv(
    submissions: StudentSubmission[],
    filenamePrefix = 'SAP_CSE_Submissions'
  ): void {
    const rows = submissions.map(flattenSubmissionDetails);
    const headers =
      rows.length > 0
        ? Object.keys(rows[0])
        : ['Submission ID', 'Student Name', 'Register Number', 'Activity / Event Title', 'Verification Status', 'Approved SAP Points'];

    const csvLines: string[] = [headers.map(escapeCsvCell).join(',')];
    for (const row of rows) {
      csvLines.push(headers.map((h) => escapeCsvCell(row[h] ?? '')).join(','));
    }

    // Include UTF-8 BOM so Microsoft Excel preserves all characters cleanly
    const csvBlob = new Blob(['\uFEFF' + csvLines.join('\r\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const dateStamp = new Date().toISOString().slice(0, 10);
    triggerBlobDownload(csvBlob, `${filenamePrefix}_${dateStamp}.csv`);
  },

  exportStudentSAPSummaryToExcel(
    rows,
    filenamePrefix = 'SAP_CSE_Class_Progress'
  ): void {
    const formatted = rows.map((r) => ({
      'Register Number': r.registerNumber,
      'Student Name': r.studentName,
      'Approved SAP Points (Sem IV+)': r.earnedPoints,
      'Sem III Optional Historical Pts': r.historicalOptionalApprovedPoints ?? 0,
      'SAP Target': r.targetPoints,
      'Remaining Points': r.remainingPoints,
      'Achievement %': `${r.achievementPercentage.toFixed(2)}%`,
      'Approved Records': r.approvedCount,
      'Pending Verification': r.pendingCount,
      'Rejected Records': r.rejectedCount,
      'Total Submissions': r.totalSubmissions,
    }));
    const worksheet = XLSX.utils.json_to_sheet(formatted);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'SAP Progress');
    const dateStamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `${filenamePrefix}_${dateStamp}.xlsx`);
  },

  async exportDocumentsAsZip(
    submissions: StudentSubmission[],
    zipFilename = 'SAP_Documents',
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<{ fileCount: number }> {
    const zip = new JSZip();
    let fileCount = 0;

    for (const sub of submissions) {
      const catFolder = sanitizeFilename(
        SAP_CATEGORIES.find((c) => c.id === sub.officialCategoryId)?.driveFolderName ??
          sub.officialCategoryId
      );
      const studentFolder = sanitizeFilename(`${sub.registerNumber}_${sub.studentName}`);
      const subFolder = sanitizeFilename(sub.uniqueSubmissionCode || sub.id);

      for (const att of sub.attachments) {
        const blob = await documentService.getAttachmentBlob(
          att,
          sub.id,
          idToken,
          preferredRole
        );
        zip.file(
          `SAP/STUDENT_DOCUMENTS/${catFolder}/${studentFolder}/${subFolder}/${att.fileName}`,
          blob
        );
        fileCount++;
      }
    }

    if (fileCount === 0) {
      zip.file('README.txt', 'No document attachments matched the current selection.');
    }

    const content = await zip.generateAsync({ type: 'blob' });
    triggerBlobDownload(content, `${zipFilename}_${new Date().toISOString().slice(0, 10)}.zip`);

    return { fileCount };
  },

  async exportEventCertificatesAsZip(
    submissions: StudentSubmission[],
    eventName: string,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<{ fileCount: number }> {
    const norm = eventName.trim().toLowerCase();
    const matching = submissions.filter(
      (s) => s.activityTitle.trim().toLowerCase() === norm || s.activityTitle.toLowerCase().includes(norm)
    );
    const safeEvent = sanitizeFilename(eventName.slice(0, 36)) || 'Event';
    return this.exportDocumentsAsZip(
      matching,
      `SAP_Event_${safeEvent}_Certificates`,
      idToken,
      preferredRole
    );
  },

  async exportCategoryDocumentsAsZip(
    submissions: StudentSubmission[],
    categoryId: OfficialSAPCategoryId,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<{ fileCount: number }> {
    const matching = submissions.filter((s) => s.officialCategoryId === categoryId);
    const catMeta = SAP_CATEGORIES.find((c) => c.id === categoryId);
    const safeCat = sanitizeFilename(catMeta?.driveFolderName ?? categoryId);
    return this.exportDocumentsAsZip(
      matching,
      `SAP_Category_${safeCat}_Docs`,
      idToken,
      preferredRole
    );
  },
};
