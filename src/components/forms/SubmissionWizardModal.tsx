import React, { useEffect, useState } from 'react';
import { ArrowLeft, CalendarClock, CheckCircle2, ChevronRight, Clock, X } from 'lucide-react';
import {
  getSemesterTrackingPolicy,
  SAP_CONFIG,
  SEMESTER_TRACKING_POLICY,
} from '../../config/sapPointsConfig';
import { useAppContext } from '../../context/AppContext';
import { sapService } from '../../services/sapService';
import type { SubmissionFormCategoryId } from '../../types/sap';
import type { Student } from '../../types/student';
import type { SubmissionAttachment, SubmissionFormData } from '../../types/submission';
import { Badge } from '../common/Badge';
import { Form1Events } from './Form1Events';
import { Form2Courses } from './Form2Courses';
import { Form3IPT } from './Form3IPT';
import { Form4Membership } from './Form4Membership';
import { Form5Research } from './Form5Research';
import { Form6Career } from './Form6Career';
import { Form7Sports } from './Form7Sports';

interface SubmissionWizardModalProps {
  open: boolean;
  student: Student;
  onClose: () => void;
  onPreviewAttachment: (att: SubmissionAttachment) => void;
}

export const SubmissionWizardModal: React.FC<SubmissionWizardModalProps> = ({
  open,
  student,
  onClose,
  onPreviewAttachment,
}) => {
  const { createSubmission, pushToast } = useAppContext();
  const formOptions = sapService.getFormOptions();

  const [selectedFormId, setSelectedFormId] = useState<SubmissionFormCategoryId | null>(null);
  const [activitySemester, setActivitySemester] = useState<number>(
    student.semester >= SAP_CONFIG.officialTrackingStartSemester
      ? student.semester
      : SAP_CONFIG.officialTrackingStartSemester
  );
  const [livePreview, setLivePreview] = useState<{
    recommendedPoints: number;
    pointsNote: string;
  } | null>(null);
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setActivitySemester(
        student.semester >= SAP_CONFIG.officialTrackingStartSemester
          ? student.semester
          : SAP_CONFIG.officialTrackingStartSemester
      );
    }
  }, [open, student.semester]);

  if (!open) return null;

  const effectiveStudent: Student = {
    ...student,
    semester: activitySemester,
  };
  const semesterPolicy = getSemesterTrackingPolicy(activitySemester);
  const selectedOption = formOptions.find((f) => f.id === selectedFormId) ?? null;

  const handleClose = () => {
    setSelectedFormId(null);
    setLivePreview(null);
    setSubmitError('');
    onClose();
  };

  const handleLivePreview = (formData: SubmissionFormData) => {
    const evalRes = sapService.previewFormPoints(formData);
    setLivePreview({
      recommendedPoints: evalRes.recommendedPoints,
      pointsNote: evalRes.pointsNote,
    });
  };

  const handleFormSubmit = async (
    formData: SubmissionFormData,
    attachments: SubmissionAttachment[]
  ) => {
    setSubmitError('');
    setSubmitting(true);
    try {
      const created = await createSubmission(formData, attachments);
      pushToast({
        tone: 'success',
        title: 'SAP submission recorded',
        detail: `"${created.activityTitle}" submitted (${created.uniqueSubmissionCode}) and awaiting coordinator verification.`,
      });
      handleClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Unable to save submission. Please check your inputs.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 flex items-center justify-center bg-[#132625]/45 p-3 backdrop-blur-[2px] sm:p-5"
      onClick={handleClose}
    >
      <div
        className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_24px_60px_rgba(19,38,37,0.2)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-4 border-b border-[#CFE0DD] px-6 py-4">
          <div className="flex min-w-0 items-center gap-3">
            {selectedOption && (
              <button
                type="button"
                onClick={() => {
                  setSelectedFormId(null);
                  setLivePreview(null);
                  setSubmitError('');
                }}
                className="rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] p-1.5 text-[#132625] hover:bg-[#E6F0EE]"
                title="Back to 7 official SAP forms"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="min-w-0">
              <h2 className="truncate font-display text-lg font-bold text-[#132625]">
                {selectedOption ? selectedOption.officialTitle : 'Submit New SAP Activity'}
              </h2>
              <p className="truncate text-xs text-[#5A7270]">
                {selectedOption
                  ? selectedOption.mappedCategoryLabels.join(' · ')
                  : 'Select one of the 7 SAP submission forms covering all 8 official KEC SAP categories'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleClose}
            className="rounded-lg p-1.5 text-[#5A7270] hover:bg-[#E6F0EE] hover:text-[#132625]"
            aria-label="Close submission modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Pending Verification & Estimated Rule Preview Strip */}
        {selectedOption && livePreview && (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE0DD] bg-[#F4F7F6] px-6 py-2.5 text-xs">
            <div className="flex items-center gap-2 text-[#3F5755]">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#D97706]" />
              <span>
                <strong>Rule Estimate (Pending Coordinator Verification):</strong>{' '}
                {livePreview.pointsNote}
              </span>
            </div>
            <Badge tone="bronze" className="tabular-nums font-semibold">
              Est. {livePreview.recommendedPoints} pts (Approved by Coordinator)
            </Badge>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5">
          {selectedOption && (
            <div className="mb-4 flex flex-col gap-2 rounded-xl border border-[#CFE0DD] bg-[#F4F7F6] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2 text-xs text-[#3F5755]">
                <CalendarClock className="mt-0.5 h-4 w-4 shrink-0 text-[#0F766E]" />
                <div>
                  <p className="font-semibold text-[#132625]">
                    Recording Semester: {semesterPolicy.label} ({semesterPolicy.shortTag})
                  </p>
                  <p className="text-[11px] text-[#5A7270]">
                    {semesterPolicy.description}
                  </p>
                </div>
              </div>
              <div className="shrink-0">
                <label className="sr-only" htmlFor="sap-activity-semester">
                  Activity Semester
                </label>
                <select
                  id="sap-activity-semester"
                  value={activitySemester}
                  onChange={(e) => setActivitySemester(Number(e.target.value))}
                  className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-1.5 text-xs font-medium text-[#132625] focus:border-[#0F766E] focus:outline-none"
                >
                  {SEMESTER_TRACKING_POLICY.map((sem) => (
                    <option
                      key={sem.semester}
                      value={sem.semester}
                      disabled={sem.status === 'not-applicable'}
                    >
                      Sem {sem.roman} — {sem.shortTag}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {submitError && (
            <div className="mb-4 rounded-lg border border-[#F8C7C7] bg-[#FDECEC] px-4 py-3 text-xs text-[#DC2626]">
              {submitError}
            </div>
          )}

          {!selectedFormId ? (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {formOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setSelectedFormId(opt.id)}
                  className="group flex flex-col justify-between rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-4 text-left transition hover:border-[#0F766E] hover:bg-[#F4F7F6]/75"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <Badge tone="forest">{opt.shortCode}</Badge>
                      <span className="text-[11px] font-medium text-[#5A7270]">
                        Official SAP Form
                      </span>
                    </div>
                    <h3 className="mt-2.5 font-display text-sm font-bold text-[#132625] group-hover:text-[#0F766E]">
                      {opt.officialTitle}
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#5A7270]">
                      {opt.subtitle}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {opt.mappedCategoryLabels.map((lbl) => (
                        <span
                          key={lbl}
                          className="rounded border border-[#CFE0DD] bg-[#F4F7F6] px-2 py-0.5 text-[10px] font-medium text-[#3F5755]"
                        >
                          {lbl}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#DFECEA] pt-3 text-[11px] font-medium text-[#0F766E]">
                    <span className="truncate">{opt.uploadSummary}</span>
                    <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" />
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <>
              {selectedFormId === 'form-1-events' && (
                <Form1Events
                  student={effectiveStudent}
                  onSubmit={handleFormSubmit}
                  onPreviewAttachment={onPreviewAttachment}
                  onLivePreviewChange={handleLivePreview}
                  submitting={submitting}
                />
              )}
              {selectedFormId === 'form-2-courses' && (
                <Form2Courses
                  student={effectiveStudent}
                  onSubmit={handleFormSubmit}
                  onPreviewAttachment={onPreviewAttachment}
                  onLivePreviewChange={handleLivePreview}
                  submitting={submitting}
                />
              )}
              {selectedFormId === 'form-3-ipt' && (
                <Form3IPT
                  student={effectiveStudent}
                  onSubmit={handleFormSubmit}
                  onPreviewAttachment={onPreviewAttachment}
                  onLivePreviewChange={handleLivePreview}
                  submitting={submitting}
                />
              )}
              {selectedFormId === 'form-4-membership' && (
                <Form4Membership
                  student={effectiveStudent}
                  onSubmit={handleFormSubmit}
                  onPreviewAttachment={onPreviewAttachment}
                  onLivePreviewChange={handleLivePreview}
                  submitting={submitting}
                />
              )}
              {selectedFormId === 'form-5-research' && (
                <Form5Research
                  student={effectiveStudent}
                  onSubmit={handleFormSubmit}
                  onPreviewAttachment={onPreviewAttachment}
                  onLivePreviewChange={handleLivePreview}
                  submitting={submitting}
                />
              )}
              {selectedFormId === 'form-6-career' && (
                <Form6Career
                  student={effectiveStudent}
                  onSubmit={handleFormSubmit}
                  onPreviewAttachment={onPreviewAttachment}
                  onLivePreviewChange={handleLivePreview}
                  submitting={submitting}
                />
              )}
              {selectedFormId === 'form-7-sports' && (
                <Form7Sports
                  student={effectiveStudent}
                  onSubmit={handleFormSubmit}
                  onPreviewAttachment={onPreviewAttachment}
                  onLivePreviewChange={handleLivePreview}
                  submitting={submitting}
                />
              )}
            </>
          )}
        </div>

        {/* Footer note */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#CFE0DD] bg-[#F4F7F6]/75 px-6 py-2.5 text-[11px] text-[#5A7270]">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[#15803D]" />
            Approved points accumulate from Semester IV onwards toward your 150-point target (Sem V–VIII carry forward without reset).
          </span>
          <span>Multiple submissions allowed per category</span>
        </div>
      </div>
    </div>
  );
};
