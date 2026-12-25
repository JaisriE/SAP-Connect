import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  ExternalLink,
  Eye,
  FileText,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { SAP_CATEGORIES } from '../../data/sapCategories';
import { useAppContext } from '../../context/AppContext';
import { documentService } from '../../services/documentService';
import type { OfficialSAPCategoryId } from '../../types/sap';
import type { StudentSubmission, SubmissionAttachment } from '../../types/submission';
import { formatDate, formatDateTime, formatFileSize } from '../../utils/formatters';
import { Badge } from '../common/Badge';

interface SubmissionDetailModalProps {
  submission: StudentSubmission | null;
  onClose: () => void;
  onPreviewAttachment: (att: SubmissionAttachment, submissionId: string) => void;
  canVerify?: boolean;
  canDelete?: boolean;
  onRequestDelete?: (submission: StudentSubmission) => void;
}

function getDetailEntries(sub: StudentSubmission): Array<{ label: string; value: string }> {
  const fd = sub.formData;
  const rows: Array<{ label: string; value: string }> = [
    { label: 'Submission ID', value: sub.uniqueSubmissionCode },
    { label: 'Name', value: sub.studentName },
    { label: 'Roll No', value: sub.registerNumber },
    { label: 'Email', value: sub.email },
    {
      label: 'Semester / Year / Section',
      value: `Sem ${sub.semester} · Year ${sub.year} · Section ${sub.section}`,
    },
    { label: 'Specific Activity Type', value: sub.specificActivityType },
  ];

  switch (fd.formCategory) {
    case 'form-1-events':
      rows.push(
        { label: 'Type', value: fd.eventType },
        { label: 'Date', value: formatDate(fd.date) },
        { label: 'Inside / Outside', value: fd.insideOutside },
        { label: 'Level', value: fd.level },
        { label: 'Institution Classification', value: fd.institutionType },
        { label: 'Name of the College', value: fd.collegeName },
        { label: 'Title of Paper / Project / Hackathon / Contest / Event', value: fd.title },
        { label: 'Prize won, if any', value: fd.prizeWon }
      );
      break;
    case 'form-2-courses':
      rows.push(
        {
          label: 'Type of Course',
          value:
            fd.courseType === 'Other' && fd.otherCourseType
              ? `Other (${fd.otherCourseType})`
              : fd.courseType,
        },
        { label: 'Title of Course', value: fd.courseTitle },
        { label: 'From Date', value: formatDate(fd.fromDate) },
        { label: 'To Date', value: formatDate(fd.toDate) },
        { label: 'Total Number of Days', value: `${fd.totalDays} days` },
        { label: 'Name of Faculty In-charges', value: fd.facultyIncharges }
      );
      if (fd.industryName) rows.push({ label: 'Name of Industry', value: fd.industryName });
      if (fd.externalResourcePerson) {
        rows.push({
          label: 'External Resource Person Name',
          value: fd.externalResourcePerson,
        });
      }
      break;
    case 'form-3-ipt':
      rows.push(
        {
          label: 'Type',
          value:
            fd.trainingType === 'Other' && fd.otherTrainingType
              ? `Other (${fd.otherTrainingType})`
              : fd.trainingType,
        },
        { label: 'From Date', value: formatDate(fd.fromDate) },
        { label: 'To Date', value: formatDate(fd.toDate) },
        { label: 'Total Number of Days', value: `${fd.totalDays} days` },
        { label: 'Name of Company / Industry', value: fd.companyName },
        { label: 'Place', value: fd.place },
        { label: 'Address of Company', value: fd.companyAddress },
        {
          label: 'Type of Industry',
          value:
            fd.industryType === 'Other' && fd.otherIndustryType
              ? `Other (${fd.otherIndustryType})`
              : fd.industryType,
        },
        { label: 'Company Contact Person Name', value: fd.contactPersonName },
        { label: 'Company Contact Person Contact Number', value: fd.contactPersonPhone },
        { label: 'Skills Acquired', value: fd.skillsAcquired }
      );
      if (fd.stipend) rows.push({ label: 'Stipend (for Internship)', value: fd.stipend });
      if (fd.internshipEmploymentType) {
        rows.push({
          label: 'Only Internship / Internship with Job',
          value: fd.internshipEmploymentType,
        });
      }
      break;
    case 'form-4-membership':
      rows.push(
        { label: 'Cell / Club / Society Name / NCC / NSS', value: fd.organizationName },
        {
          label: 'Position',
          value:
            fd.position === 'Other applicable leadership positions' && fd.leadershipPositionDetail
              ? `${fd.leadershipPositionDetail} (${fd.position})`
              : fd.position,
        },
        {
          label: 'Details of Social Activities (NSS / NCC)',
          value: fd.socialActivityDetails || '—',
        }
      );
      break;
    case 'form-5-research':
      rows.push(
        { label: 'Classification', value: fd.classificationType },
        { label: 'Status / Stage', value: fd.stage },
        { label: 'Title', value: fd.title },
        { label: 'Journal / Conference / Registry', value: fd.publicationOrRegistryName },
        { label: 'DOI / ISSN / Application No.', value: fd.referenceNumber || '—' },
        { label: 'Date', value: formatDate(fd.date) }
      );
      break;
    case 'form-6-career':
      rows.push({ label: 'Career Track', value: fd.track }, { label: 'Date', value: formatDate(fd.date) });
      if (fd.examType) rows.push({ label: 'Examination', value: fd.examType });
      if (fd.examStatus) rows.push({ label: 'Status', value: fd.examStatus });
      if (fd.examRollNumber) rows.push({ label: 'Roll / Registration No.', value: fd.examRollNumber });
      if (fd.examScoreOrRank) rows.push({ label: 'Score / Rank', value: fd.examScoreOrRank });
      if (fd.govtExamName) rows.push({ label: 'Government Exam', value: fd.govtExamName });
      if (fd.govtSelectionDetails) rows.push({ label: 'Selection Details', value: fd.govtSelectionDetails });
      if (fd.companyName) rows.push({ label: 'Company Name', value: fd.companyName });
      if (fd.roleOrOfferDetails) rows.push({ label: 'Role / Offer Ref', value: fd.roleOrOfferDetails });
      if (fd.internshipCategory) rows.push({ label: 'Internship Classification', value: fd.internshipCategory });
      if (fd.internshipDurationMonths) rows.push({ label: 'Duration (Months)', value: String(fd.internshipDurationMonths) });
      if (fd.stipend) rows.push({ label: 'Stipend', value: fd.stipend });
      if (fd.entrepreneurshipMilestone) rows.push({ label: 'Milestone', value: fd.entrepreneurshipMilestone });
      if (fd.workshopDetails) rows.push({ label: 'Workshop Details', value: fd.workshopDetails });
      if (fd.startupEntityAndRegNo) rows.push({ label: 'Startup Reg No.', value: fd.startupEntityAndRegNo });
      if (fd.productNameAndUrl) rows.push({ label: 'Released Product', value: fd.productNameAndUrl });
      break;
    case 'form-7-sports':
      rows.push(
        { label: 'Sport / Game', value: fd.sportName },
        { label: 'Tournament / Event', value: fd.tournamentName },
        { label: 'Format', value: fd.teamOrIndividual },
        { label: 'Participation Level', value: fd.participationLevel },
        { label: 'Venue', value: fd.venue },
        { label: 'Date', value: formatDate(fd.date) },
        { label: 'Prize won, if any', value: fd.prizeWon }
      );
      if (fd.prizeDetails) rows.push({ label: 'Prize / Medal Details', value: fd.prizeDetails });
      break;
  }

  return rows;
}

export const SubmissionDetailModal: React.FC<SubmissionDetailModalProps> = ({
  submission,
  onClose,
  onPreviewAttachment,
  canVerify = false,
  canDelete = false,
  onRequestDelete,
}) => {
  const { session, verifySubmission, pushToast } = useAppContext();

  const [selectedCategoryId, setSelectedCategoryId] = useState<OfficialSAPCategoryId>('cat-1');
  const [pointsInput, setPointsInput] = useState<number>(0);
  const [remarksInput, setRemarksInput] = useState<string>('');
  const [verifyError, setVerifyError] = useState<string>('');
  const [verifying, setVerifying] = useState(false);

  useEffect(() => {
    if (!submission) return;
    setSelectedCategoryId(submission.officialCategoryId);
    setPointsInput(
      submission.verificationStatus === 'approved'
        ? submission.approvedPoints
        : submission.recommendedPoints
    );
    setRemarksInput(submission.coordinatorRemarks || '');
    setVerifyError('');
  }, [submission]);

  if (!submission) return null;

  const category = SAP_CATEGORIES.find((c) => c.id === submission.officialCategoryId);
  const details = getDetailEntries(submission);

  const handleVerifyAction = async (status: 'approved' | 'rejected') => {
    setVerifyError('');
    if (status === 'rejected' && !remarksInput.trim()) {
      setVerifyError('Coordinator remarks are required when rejecting a submission.');
      return;
    }

    setVerifying(true);
    try {
      await verifySubmission({
        submissionId: submission.id,
        verificationStatus: status,
        approvedPoints: status === 'approved' ? pointsInput : 0,
        officialCategoryId: selectedCategoryId,
        coordinatorRemarks: remarksInput,
      });
      pushToast({
        tone: status === 'approved' ? 'success' : 'info',
        title: status === 'approved' ? 'Submission Approved' : 'Submission Rejected',
        detail:
          status === 'approved'
            ? `Awarded ${pointsInput} SAP points to ${submission.studentName}.`
            : `Marked "${submission.activityTitle}" as rejected with remarks.`,
      });
      onClose();
    } catch (err) {
      setVerifyError(err instanceof Error ? err.message : 'Unable to save verification.');
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#132625]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_20px_50px_rgba(19,38,37,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#CFE0DD] px-6 py-4">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="forest">{category?.shortName ?? submission.officialCategoryId}</Badge>
              {submission.verificationStatus === 'approved' && (
                <Badge tone="success" className="tabular-nums">
                  <CheckCircle2 className="h-3 w-3" />
                  Approved · +{submission.approvedPoints} SAP Pts
                </Badge>
              )}
              {submission.verificationStatus === 'pending' && (
                <Badge tone="warning" className="tabular-nums">
                  <Clock className="h-3 w-3" />
                  Pending Verification (Est. {submission.recommendedPoints} pts)
                </Badge>
              )}
              {submission.verificationStatus === 'rejected' && (
                <Badge tone="danger">
                  <XCircle className="h-3 w-3" />
                  Rejected (0 pts)
                </Badge>
              )}
            </div>
            <h3 className="mt-2 font-display text-lg font-semibold text-[#132625]">
              {submission.activityTitle}
            </h3>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-[#5A7270]">
              <Calendar className="h-3.5 w-3.5" />
              Activity Date: {formatDate(submission.participationDate)} · Submitted{' '}
              {formatDateTime(submission.submittedAt)}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#5A7270] hover:bg-[#E6F0EE] hover:text-[#132625]"
            aria-label="Close details"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
          {submission.pointsNote && (
            <div className="rounded-lg border border-[#99DFD6] bg-[#E6F5F3]/70 px-4 py-2.5 text-xs text-[#0F766E]">
              <strong className="font-semibold">Rule Classification:</strong> {submission.pointsNote}
            </div>
          )}

          {submission.ambiguityNotice && (
            <div className="flex items-start gap-2.5 rounded-lg border border-[#FCD9A8] bg-[#FEF4E6] px-4 py-2.5 text-xs text-[#92400E]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <div>
                <p className="font-semibold">Requires Coordinator Confirmation</p>
                <p className="mt-0.5 leading-relaxed">{submission.ambiguityNotice}</p>
              </div>
            </div>
          )}

          {!canVerify && submission.coordinatorRemarks && (
            <div
              className={`rounded-lg border px-4 py-3 text-xs ${
                submission.verificationStatus === 'rejected'
                  ? 'border-[#F8C7C7] bg-[#FDECEC] text-[#DC2626]'
                  : 'border-[#A7DFB9] bg-[#EAF7EE] text-[#15803D]'
              }`}
            >
              <p className="font-semibold">Coordinator Remarks</p>
              <p className="mt-1">{submission.coordinatorRemarks}</p>
              {submission.verifiedBy && (
                <p className="mt-1 text-[11px] opacity-80">
                  Verified by {submission.verifiedBy}
                  {submission.verifiedAt ? ` on ${formatDateTime(submission.verifiedAt)}` : ''}
                </p>
              )}
            </div>
          )}

          <div>
            <h4 className="mb-2.5 text-xs font-semibold uppercase tracking-[0.07em] text-[#5A7270]">
              Submitted Particulars
            </h4>
            <dl className="grid grid-cols-1 gap-x-6 gap-y-3 rounded-lg border border-[#CFE0DD] bg-[#F4F7F6]/65 p-4 sm:grid-cols-2">
              {details.map((item) => (
                <div key={item.label} className="min-w-0">
                  <dt className="text-[11px] font-medium uppercase tracking-wide text-[#5A7270]">
                    {item.label}
                  </dt>
                  <dd className="mt-0.5 break-words text-sm font-medium text-[#132625]">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <h4 className="text-xs font-semibold uppercase tracking-[0.07em] text-[#5A7270]">
                Uploaded Documents ({submission.attachments.length})
              </h4>
              {submission.driveFolderUrl && (
                <a
                  href={submission.driveFolderUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0F766E] hover:underline"
                >
                  Open Private Drive Folder
                  <ExternalLink className="h-3 w-3" />
                </a>
              )}
            </div>
            {submission.attachments.length === 0 ? (
              <p className="text-sm text-[#5A7270]">No documents attached.</p>
            ) : (
              <div className="space-y-2">
                {submission.attachments.map((att) => (
                  <div
                    key={att.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-[#F4F7F6] text-[#0F766E]">
                        <FileText className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-[#132625]">
                          {att.fileName}
                        </p>
                        <p className="text-xs text-[#5A7270] capitalize">
                          {att.attachmentRole} · {formatFileSize(att.fileSize)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onPreviewAttachment(att, submission.id)}
                        className="inline-flex items-center gap-1 rounded-md border border-[#A7DFB9] bg-[#EAF7EE] px-2.5 py-1 text-xs font-medium text-[#15803D] hover:bg-[#D2F0DC]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Preview
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          void documentService.downloadAttachment(
                            att,
                            submission.id,
                            session?.idToken,
                            session?.user.role
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-md border border-[#CFE0DD] bg-[#FFFFFF] px-2.5 py-1 text-xs font-medium text-[#132625] hover:bg-[#F4F7F6]"
                      >
                        <Download className="h-3.5 w-3.5" />
                        Download
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {canVerify && (
            <div className="rounded-xl border border-[#99DFD6] bg-[#E6F5F3]/45 p-4 sm:p-5">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0F766E]">
                <ShieldCheck className="h-4 w-4" />
                Coordinator Verification &amp; SAP Points Approval
              </div>
              <p className="mt-1 text-xs text-[#3F5755]">
                Only approved SAP points count toward {submission.studentName}&apos;s 150-point
                total.
              </p>

              {verifyError && (
                <div className="mt-3 rounded-lg border border-[#F8C7C7] bg-[#FDECEC] px-3 py-2 text-xs text-[#DC2626]">
                  {verifyError}
                </div>
              )}

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#132625]">
                    Official SAP Category
                  </label>
                  <select
                    value={selectedCategoryId}
                    onChange={(e) =>
                      setSelectedCategoryId(e.target.value as OfficialSAPCategoryId)
                    }
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  >
                    {SAP_CATEGORIES.map((c) => (
                      <option key={c.id} value={c.id}>
                        Sl. {c.slNo} — {c.name} (Max {c.maxPoints})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#132625]">
                    Approved SAP Points (Rule Est.: {submission.recommendedPoints})
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={150}
                    value={pointsInput}
                    onChange={(e) => setPointsInput(Number(e.target.value))}
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-sm font-semibold text-[#0F766E] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#132625]">
                    Coordinator Remarks (Required if rejecting)
                  </label>
                  <textarea
                    rows={2}
                    value={remarksInput}
                    onChange={(e) => setRemarksInput(e.target.value)}
                    placeholder="Enter verification note, point adjustment reason, or rejection feedback..."
                    className="mt-1 w-full rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-xs text-[#132625] focus:border-[#0F766E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-end gap-2.5">
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => void handleVerifyAction('rejected')}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#F8C7C7] bg-[#FDECEC] px-4 py-2 text-xs font-semibold text-[#DC2626] hover:bg-[#FAD8D8] disabled:opacity-60"
                >
                  <XCircle className="h-3.5 w-3.5" />
                  Reject Submission
                </button>
                <button
                  type="button"
                  disabled={verifying}
                  onClick={() => void handleVerifyAction('approved')}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#15803D] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#166534] disabled:opacity-60"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  {verifying ? 'Saving...' : `Approve (+${pointsInput} pts)`}
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#CFE0DD] bg-[#F4F7F6]/65 px-6 py-3">
          {canDelete && onRequestDelete ? (
            <button
              type="button"
              onClick={() => onRequestDelete(submission)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F8C7C7] bg-[#FDECEC] px-3 py-1.5 text-xs font-medium text-[#DC2626] transition hover:bg-[#FAD8D8]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Delete Submission
            </button>
          ) : (
            <span className="text-xs text-[#5A7270]">
              Record: {submission.uniqueSubmissionCode}
            </span>
          )}
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-4 py-1.5 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
