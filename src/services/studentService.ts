import type { StudentSAPSummary } from '../types/sap';
import type { Student } from '../types/student';
import type { StudentSubmission } from '../types/submission';
import { recalculateStudentSubmissionsAndSummary } from '../utils/calculations';

export interface StudentWithSummary {
  student: Student;
  summary: StudentSAPSummary;
}

function isStudentStatusActive(raw: unknown): boolean {
  if (raw === false) return false;
  if (raw === true || raw === null || raw === undefined) return true;
  const val = String(raw).trim().toLowerCase();
  if (!val) return true;
  return !(
    val === 'false' ||
    val === '0' ||
    val === 'no' ||
    val === 'n' ||
    val === 'inactive' ||
    val === 'discontinued' ||
    val === 'dropped' ||
    val === 'drop' ||
    val === 'withdrawn' ||
    val === 'left' ||
    val === 'tc' ||
    val.startsWith('discontinu') ||
    val.startsWith('inactiv')
  );
}

/**
 * Normalizes a raw Student_Master record returned by Google Apps Script
 * and excludes discontinued/inactive entries while preserving lateral-entry students.
 */
export function normalizeStudentRecord(raw: unknown): Student | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;

  if ('active' in r && !isStudentStatusActive(r.active)) return null;
  if ('status' in r && !isStudentStatusActive(r.status)) return null;

  const email = String(r.email ?? r.studentEmail ?? '').trim().toLowerCase();
  const registerNumber = String(r.registerNumber ?? r.regNo ?? r.rollNo ?? '')
    .trim()
    .toUpperCase();
  const name = String(r.name ?? r.studentName ?? r.fullName ?? '').trim();

  if (!email && !registerNumber) return null;

  const rawId = String(r.id ?? r.studentId ?? '').trim();
  const idKey = registerNumber
    ? registerNumber.toLowerCase()
    : email.split('@')[0];
  const id = rawId || `stu-${idKey}`;
  const semRaw = Number(r.semester ?? r.sem ?? 4);
  const semester = Number.isFinite(semRaw) && semRaw > 0 ? semRaw : 4;
  const resolvedName = name || registerNumber || email.split('@')[0];

  return {
    id,
    name: resolvedName,
    registerNumber,
    email,
    semester,
    year: String(r.year ?? 'II').trim() || 'II',
    section: String(r.section ?? 'B').trim() || 'B',
    department:
      String(r.department ?? 'Computer Science and Engineering').trim() ||
      'Computer Science and Engineering',
    avatarInitials:
      String(r.avatarInitials ?? '').trim() ||
      resolvedName.charAt(0).toUpperCase() ||
      'S',
    phone: r.phone ? String(r.phone).trim() : undefined,
    batch: String(r.batch ?? '').trim(),
  };
}

export function normalizeStudentRoster(rawList: unknown): Student[] {
  if (!Array.isArray(rawList)) return [];
  const out: Student[] = [];
  for (const item of rawList) {
    const normalized = normalizeStudentRecord(item);
    if (normalized) out.push(normalized);
  }
  return out;
}

export interface IStudentService {
  getAllStudentsWithSAPSummary(
    submissions: StudentSubmission[],
    students: Student[]
  ): StudentWithSummary[];
}

export const studentService: IStudentService = {
  getAllStudentsWithSAPSummary(
    submissions: StudentSubmission[],
    students: Student[]
  ): StudentWithSummary[] {
    return students.map((student) => {
      const { summary } = recalculateStudentSubmissionsAndSummary(
        student.id,
        submissions,
        {
          registerNumber: student.registerNumber,
          email: student.email,
        }
      );
      return { student, summary };
    });
  },
};
