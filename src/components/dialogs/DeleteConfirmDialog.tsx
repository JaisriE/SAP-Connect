import React from 'react';
import { AlertTriangle, Trash2 } from 'lucide-react';
import type { StudentSubmission } from '../../types/submission';

interface DeleteConfirmDialogProps {
  submission: StudentSubmission | null;
  isDeleting?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const DeleteConfirmDialog: React.FC<DeleteConfirmDialogProps> = ({
  submission,
  isDeleting = false,
  onCancel,
  onConfirm,
}) => {
  if (!submission) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#132625]/45 p-4 backdrop-blur-[2px]"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-md rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] p-6 shadow-[0_20px_50px_rgba(19,38,37,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#FDECEC] text-[#DC2626]">
            <AlertTriangle className="h-5 w-5" />
          </div>
          <div>
            <h3 className="font-display text-base font-semibold text-[#132625]">
              Delete Submission?
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#3F5755]">
              You are about to permanently remove{' '}
              <strong className="font-semibold text-[#132625]">
                &quot;{submission.activityTitle}&quot;
              </strong>{' '}
              ({submission.uniqueSubmissionCode}) submitted by{' '}
              <strong className="font-semibold text-[#132625]">
                {submission.studentName} ({submission.registerNumber})
              </strong>
              .
            </p>
            <p className="mt-2 rounded-md border border-[#CFE0DD] bg-[#F4F7F6] px-3 py-2 text-xs text-[#3F5755]">
              This removes <strong className="tabular-nums">{submission.approvedPoints} approved SAP points</strong> and updates the student&apos;s SAP progress immediately.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isDeleting}
            onClick={onCancel}
            className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-4 py-2 text-xs font-medium text-[#132625] hover:bg-[#E6F0EE] disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isDeleting}
            onClick={onConfirm}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#DC2626] px-4 py-2 text-xs font-medium text-white transition hover:bg-[#B91C1C] disabled:opacity-60"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {isDeleting ? 'Deleting...' : 'Confirm Delete'}
          </button>
        </div>
      </div>
    </div>
  );
};
