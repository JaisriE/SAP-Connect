import { OFFICIAL_STUDENT_FORMS, SAP_CONFIG } from '../config/sapPointsConfig';
import { SAP_CATEGORIES } from '../data/sapCategories';
import { SAP_RULES } from '../data/sapRules';
import type { OfficialSAPCategoryId, SAPCategory, SAPPointRule, StudentSAPSummary } from '../types/sap';
import type { StudentSubmission, SubmissionFormData } from '../types/submission';
import {
  checkDuplicateSubmission,
  evaluateSubmissionPoints,
  recalculateStudentSubmissionsAndSummary,
} from '../utils/calculations';

export interface ISAPService {
  getTargetPoints(): number;
  getAllCategories(): SAPCategory[];
  getCategoryById(id: OfficialSAPCategoryId): SAPCategory | undefined;
  getAllRules(): SAPPointRule[];
  getFormOptions(): typeof OFFICIAL_STUDENT_FORMS;
  previewFormPoints(formData: SubmissionFormData): ReturnType<typeof evaluateSubmissionPoints>;
  validateDuplicate(
    existingSubmissions: StudentSubmission[],
    studentId: string,
    formData: SubmissionFormData
  ): ReturnType<typeof checkDuplicateSubmission>;
  calculateStudentSummary(
    studentId: string,
    allSubmissions: StudentSubmission[],
    studentIdentity?: { registerNumber?: string; email?: string }
  ): StudentSAPSummary;
}

export const sapService: ISAPService = {
  getTargetPoints(): number {
    return SAP_CONFIG.targetPoints;
  },

  getAllCategories(): SAPCategory[] {
    return SAP_CATEGORIES;
  },

  getCategoryById(id: OfficialSAPCategoryId): SAPCategory | undefined {
    return SAP_CATEGORIES.find((c) => c.id === id);
  },

  getAllRules(): SAPPointRule[] {
    return SAP_RULES;
  },

  getFormOptions() {
    return OFFICIAL_STUDENT_FORMS;
  },

  previewFormPoints(formData: SubmissionFormData) {
    return evaluateSubmissionPoints(formData);
  },

  validateDuplicate(
    existingSubmissions: StudentSubmission[],
    studentId: string,
    formData: SubmissionFormData
  ) {
    return checkDuplicateSubmission(existingSubmissions, studentId, formData);
  },

  calculateStudentSummary(
    studentId: string,
    allSubmissions: StudentSubmission[],
    studentIdentity?: { registerNumber?: string; email?: string }
  ): StudentSAPSummary {
    return recalculateStudentSubmissionsAndSummary(
      studentId,
      allSubmissions,
      studentIdentity
    ).summary;
  },
};
