import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Eye,
  FileText,
  GraduationCap,
  Plus,
  UploadCloud,
  XCircle,
} from 'lucide-react';
import { SAPProgressCard } from '../../../components/charts/SAPProgressCard';
import { Badge } from '../../../components/common/Badge';
import { EmptyState } from '../../../components/common/EmptyState';
import { DocumentPreviewModal } from '../../../components/dialogs/DocumentPreviewModal';
import { SubmissionDetailModal } from '../../../components/dialogs/SubmissionDetailModal';
import { SubmissionWizardModal } from '../../../components/forms/SubmissionWizardModal';
import { useAppContext } from '../../../context/AppContext';
import { SAP_CATEGORIES } from '../../../data/sapCategories';
import { getSemesterTrackingPolicy } from '../../../config/sapPointsConfig';
import { sapService } from '../../../services/sapService';
import type { Student } from '../../../types/student';
import type {
  StudentSubmission,
  SubmissionAttachment,
  VerificationStatus,
} from '../../../types/submission';
import { doesSubmissionBelongToStudent } from '../../../utils/calculations';
import { formatDate } from '../../../utils/formatters';

type StatusFilter = 'all' | VerificationStatus;

export const StudentDashboardPage: React.FC = () => {
  const { session, students, submissions } = useAppContext();
  const [wizardOpen, setWizardOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [selectedSubmission, setSelectedSubmission] = useState<StudentSubmission | null>(null);
  const [previewState, setPreviewState] = useState<{
    attachment: SubmissionAttachment;
    submissionId?: string;
  } | null>(null);

  const student: Student = useMemo(() => {
    const matched = students.find(
      (s) =>
        s.id === session?.user.id ||
        s.email.toLowerCase() === session?.user.email.toLowerCase()
    );
    if (matched) return matched;
    return {
      id: session?.user.id ?? 'stu-current',
      name: session?.user.name ?? 'Student',
      registerNumber: session?.user.registerNumber ?? '',
      email: session?.user.email ?? '',
      semester: session?.user.semester ?? 4,
      year: session?.user.year ?? 'II',
      section: session?.user.section ?? 'B',
      department: session?.user.department ?? 'Computer Science and Engineering',
      avatarInitials: (session?.user.name ?? 'S').charAt(0).toUpperCase(),
      batch: session?.user.batch ?? '2025–2029',
    };
  }, [session, students]);

  // Strict student isolation: only own submissions are displayed
  const ownSubmissions = useMemo(
    () =>
      submissions
        .filter((s) => doesSubmissionBelongToStudent(s, student))
        .sort((a, b) => (b.submittedAt ?? '').localeCompare(a.submittedAt ?? '')),
    [submissions, student]
  );

  const filteredSubmissions = useMemo(() => {
    if (statusFilter === 'all') return ownSubmissions;
    return ownSubmissions.filter((s) => s.verificationStatus === statusFilter);
  }, [ownSubmissions, statusFilter]);

  const summary = useMemo(
    () =>
      sapService.calculateStudentSummary(student.id, ownSubmissions, {
        registerNumber: student.registerNumber,
        email: student.email,
      }),
    [student.id, student.registerNumber, student.email, ownSubmissions]
  );

  const semPolicy = getSemesterTrackingPolicy(student.semester);

  const getCategoryShort = (catId: string) =>
    SAP_CATEGORIES.find((c) => c.id === catId)?.shortName ?? catId;

  return (
    <div className="space-y-6">
      {/* Student Identity Summary */}
      <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] px-5 py-4 shadow-[0_1px_3px_rgba(19,38,37,0.04)]">
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#0F766E] font-display text-base font-bold text-[#FFFFFF]">
            {student.avatarInitials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="font-display text-base font-bold text-[#132625]">{student.name}</h2>
              <Badge tone="forest" className="font-mono">
                {student.registerNumber}
              </Badge>
              <Badge
                tone={
                  semPolicy.status === 'active-start' || semPolicy.status === 'active-continuous'
                    ? 'success'
                    : semPolicy.status === 'optional-historical'
                      ? 'warning'
                      : 'neutral'
                }
              >
                Sem {semPolicy.roman}: {semPolicy.shortTag}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-[#5A7270]">
              {student.department} · Year {student.year} · Semester {student.semester} · Section{' '}
              {student.section}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#3F5755]">
          <GraduationCap className="h-4 w-4 text-[#0F766E]" />
          <span>{student.email}</span>
        </div>
      </section>

      {/* Approved SAP Progress Card */}
      <SAPProgressCard summary={summary} />

      {/* Verification Status Breakdown Cards */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-[#5A7270]">
            Total Submissions
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#132625]">
            {summary.totalSubmissions}
          </p>
        </div>
        <div className="rounded-xl border border-[#FCD9A8] bg-[#FEF4E6]/50 p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#B45309]">
            <Clock className="h-3.5 w-3.5" />
            Pending Verification
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#B45309]">
            {summary.pendingCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#A7DFB9] bg-[#EAF7EE]/60 p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#15803D]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Approved
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#15803D]">
            {summary.approvedCount}
          </p>
        </div>
        <div className="rounded-xl border border-[#F8C7C7] bg-[#FDECEC]/60 p-4">
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wide text-[#DC2626]">
            <XCircle className="h-3.5 w-3.5" />
            Rejected
          </p>
          <p className="mt-1 font-display tabular-nums text-2xl font-bold text-[#DC2626]">
            {summary.rejectedCount}
          </p>
        </div>
      </section>

      {/* Prominent Action: Submit New SAP Activity */}
      <section className="flex flex-col justify-between gap-4 rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-6 shadow-[0_1px_3px_rgba(19,38,37,0.04)] sm:flex-row sm:items-center">
        <div className="flex items-start gap-4">
          <div className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#99DFD6] bg-[#E6F5F3] text-[#0F766E] sm:flex">
            <UploadCloud className="h-5 w-5" />
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0F766E]">
              Official KEC SAP Submission
            </p>
            <h2 className="mt-1 font-display text-lg font-bold text-[#132625]">
              Submit a New SAP Activity
            </h2>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#5A7270]">
              Submit achievements through the 7 SAP submission forms covering all 8 official KEC
              categories. Mandatory SAP tracking starts from Semester IV and continues through
              Semester VIII toward 150 approved points (Sem III historical records remain optional;
              Sem I–II are Not Applicable).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setWizardOpen(true)}
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-[#0F766E] px-5 py-3 text-sm font-semibold text-[#FFFFFF] shadow-sm transition hover:bg-[#115E59]"
        >
          <Plus className="h-4 w-4" />
          Submit New SAP Activity
        </button>
      </section>

      {/* My Submissions */}
      <section className="overflow-hidden rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_1px_3px_rgba(19,38,37,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#CFE0DD] px-6 py-4">
          <div>
            <h2 className="font-display text-base font-bold text-[#132625]">My Submissions</h2>
            <p className="text-xs text-[#5A7270]">
              Recent activities, uploaded documents, verification status, and coordinator remarks
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { key: 'all', label: `All (${ownSubmissions.length})` },
                { key: 'pending', label: `Pending (${summary.pendingCount})` },
                { key: 'approved', label: `Approved (${summary.approvedCount})` },
                { key: 'rejected', label: `Rejected (${summary.rejectedCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.key}
                type="button"
                onClick={() => setStatusFilter(tab.key)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  statusFilter === tab.key
                    ? 'bg-[#0F766E] text-[#FFFFFF]'
                    : 'border border-[#CFE0DD] bg-[#F4F7F6] text-[#3F5755] hover:bg-[#E6F0EE]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredSubmissions.length === 0 ? (
          <div className="p-6">
            <EmptyState
              icon={FileText}
              title={
                statusFilter === 'all'
                  ? 'No achievements submitted yet'
                  : `No ${statusFilter} submissions`
              }
              description={
                statusFilter === 'all'
                  ? 'Click Submit New SAP Activity above to upload your certificates, courses, or internship documents.'
                  : 'Switch the status filter above to view your other submissions.'
              }
              action={
                statusFilter === 'all' ? (
                  <button
                    type="button"
                    onClick={() => setWizardOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F766E] px-4 py-2 text-xs font-medium text-[#FFFFFF] hover:bg-[#115E59]"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Submit New SAP Activity
                  </button>
                ) : undefined
              }
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-[#CFE0DD] bg-[#F4F7F6] text-[11px] font-semibold uppercase tracking-wide text-[#3F5755]">
                  <th className="px-6 py-3">Activity</th>
                  <th className="px-4 py-3">SAP Category</th>
                  <th className="px-4 py-3">Submitted</th>
                  <th className="px-4 py-3">Status &amp; Remarks</th>
                  <th className="px-4 py-3 text-right">Approved Pts</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DFECEA]">
                {filteredSubmissions.map((sub) => (
                  <tr key={sub.id} className="transition hover:bg-[#F4F7F6]/75">
                    <td className="px-6 py-3.5">
                      <p className="font-medium text-[#132625]">{sub.activityTitle}</p>
                      <p className="mt-0.5 text-xs text-[#5A7270]">
                        <span className="font-mono">{sub.uniqueSubmissionCode}</span> ·{' '}
                        {sub.participationLevelLabel}
                        {sub.prizeLabel && sub.prizeLabel !== 'Participated'
                          ? ` · ${sub.prizeLabel}`
                          : ''}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <Badge tone="neutral">{getCategoryShort(sub.officialCategoryId)}</Badge>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-[#3F5755]">
                      {formatDate(sub.submittedAt)}
                    </td>
                    <td className="max-w-xs px-4 py-3.5">
                      {sub.verificationStatus === 'approved' && (
                        <Badge tone="success">
                          <CheckCircle2 className="h-3 w-3" />
                          Approved
                        </Badge>
                      )}
                      {sub.verificationStatus === 'pending' && (
                        <Badge tone="warning">
                          <Clock className="h-3 w-3" />
                          Pending Review
                        </Badge>
                      )}
                      {sub.verificationStatus === 'rejected' && (
                        <Badge tone="danger">
                          <XCircle className="h-3 w-3" />
                          Rejected
                        </Badge>
                      )}
                      {sub.coordinatorRemarks && (
                        <p
                          className="mt-1 truncate text-[11px] text-[#5A7270]"
                          title={sub.coordinatorRemarks}
                        >
                          {sub.coordinatorRemarks}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right font-display tabular-nums font-bold">
                      {sub.verificationStatus === 'approved' ? (
                        <span className="text-[#15803D]">+{sub.approvedPoints}</span>
                      ) : sub.verificationStatus === 'pending' ? (
                        <span className="text-xs font-medium text-[#B45309]">
                          Est. {sub.recommendedPoints}
                        </span>
                      ) : (
                        <span className="text-xs text-[#DC2626]">0</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedSubmission(sub)}
                          className="inline-flex items-center gap-1 rounded-md border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]/60"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#5A7270]" />
                          View Details
                        </button>
                        {sub.attachments.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setPreviewState({
                                attachment: sub.attachments[0],
                                submissionId: sub.id,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-md border border-[#A7DFB9] bg-[#EAF7EE] px-2.5 py-1 text-xs font-medium text-[#15803D] hover:bg-[#D2F0DC]"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            View Docs ({sub.attachments.length})
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <SubmissionWizardModal
        open={wizardOpen}
        student={student}
        onClose={() => setWizardOpen(false)}
        onPreviewAttachment={(att) => setPreviewState({ attachment: att })}
      />

      <SubmissionDetailModal
        submission={selectedSubmission}
        onClose={() => setSelectedSubmission(null)}
        onPreviewAttachment={(att, submissionId) =>
          setPreviewState({ attachment: att, submissionId })
        }
      />

      <DocumentPreviewModal
        attachment={previewState?.attachment ?? null}
        submissionId={previewState?.submissionId}
        onClose={() => setPreviewState(null)}
      />
    </div>
  );
};
