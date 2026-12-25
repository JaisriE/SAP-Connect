import React, { useEffect, useState } from 'react';
import { Download, FileText, Info, Loader2, X } from 'lucide-react';
import { useAppContext } from '../../context/AppContext';
import { isGasBackendConfigured } from '../../services/config';
import { documentService } from '../../services/documentService';
import type { SubmissionAttachment } from '../../types/submission';
import { formatDateTime, formatFileSize } from '../../utils/formatters';
import { Badge } from '../common/Badge';

interface DocumentPreviewModalProps {
  attachment: SubmissionAttachment | null;
  submissionId?: string;
  onClose: () => void;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  attachment,
  submissionId,
  onClose,
}) => {
  const { session } = useAppContext();
  const [resolvedUrl, setResolvedUrl] = useState<string | undefined>(attachment?.previewUrl);
  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let active = true;
    let objectUrlToRevoke: string | undefined;

    if (!attachment) {
      setResolvedUrl(undefined);
      return;
    }

    setLoadError('');
    if (attachment.previewUrl) {
      setResolvedUrl(attachment.previewUrl);
      return;
    }

    if (attachment.driveFileId && submissionId && session?.idToken && isGasBackendConfigured()) {
      setLoading(true);
      documentService
        .fetchPrivateDrivePreviewUrl(
          attachment,
          submissionId,
          session.idToken,
          session.user.role
        )
        .then((url) => {
          if (!active) {
            if (url) URL.revokeObjectURL(url);
            return;
          }
          objectUrlToRevoke = url;
          setResolvedUrl(url);
        })
        .catch((err) => {
          if (active) {
            setLoadError(
              err instanceof Error ? err.message : 'Unable to stream private Google Drive file.'
            );
          }
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    } else {
      setResolvedUrl(undefined);
    }

    return () => {
      active = false;
      if (objectUrlToRevoke) URL.revokeObjectURL(objectUrlToRevoke);
    };
  }, [attachment, submissionId, session?.idToken]);

  if (!attachment) return null;

  const isPdf = attachment.fileType.toLowerCase().includes('pdf');

  const isImage = attachment.fileType.toLowerCase().startsWith('image/');

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#132625]/45 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-[#CFE0DD] bg-[#FFFFFF] shadow-[0_20px_50px_rgba(19,38,37,0.18)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 border-b border-[#CFE0DD] px-5 py-3.5">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 shrink-0 text-[#0F766E]" />
              <h3 className="truncate font-display text-base font-semibold text-[#132625]">
                {attachment.fileName}
              </h3>
              <Badge tone="neutral" className="capitalize">
                {attachment.attachmentRole}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-[#5A7270]">
              {formatFileSize(attachment.fileSize)} · {attachment.fileType} · Uploaded{' '}
              {formatDateTime(attachment.uploadedAt)}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                void documentService.downloadAttachment(
                  attachment,
                  submissionId,
                  session?.idToken,
                  session?.user.role
                )
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#CFE0DD] bg-[#F4F7F6] px-3 py-1.5 text-xs font-medium text-[#132625] transition hover:bg-[#E6F0EE]"
            >
              <Download className="h-3.5 w-3.5 text-[#0F766E]" />
              Download
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-[#5A7270] hover:bg-[#E6F0EE] hover:text-[#132625]"
              aria-label="Close preview"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-auto bg-[#F4F7F6] p-5">
          {loading ? (
            <div className="flex h-64 flex-col items-center justify-center gap-2 rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] text-xs text-[#5A7270]">
              <Loader2 className="h-6 w-6 animate-spin text-[#0F766E]" />
              <span>Fetching private document from Google Drive...</span>
            </div>
          ) : loadError ? (
            <div className="rounded-lg border border-[#F8C7C7] bg-[#FDECEC] p-6 text-center text-xs text-[#DC2626]">
              {loadError}
            </div>
          ) : resolvedUrl ? (
            isPdf ? (
              <iframe
                src={resolvedUrl}
                title={attachment.fileName}
                className="h-[60vh] w-full rounded-lg border border-[#CFE0DD] bg-white"
              />
            ) : isImage ? (
              <div className="flex justify-center">
                <img
                  src={resolvedUrl}
                  alt={attachment.fileName}
                  className="max-h-[62vh] rounded-lg border border-[#CFE0DD] bg-white object-contain shadow-sm"
                />
              </div>
            ) : (
              <div className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] p-8 text-center text-sm text-[#5A7270]">
                Preview is available for PDF, JPG, JPEG, and PNG files. Use Download to inspect this file.
              </div>
            )
          ) : (
            <div className="rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] p-8 text-center text-sm text-[#5A7270]">
              In-memory preview expired or Drive file ID not linked. Use Download to inspect metadata or connect Google Drive.
            </div>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-[#CFE0DD] bg-[#F4F7F6]/75 px-5 py-2.5 text-xs text-[#5A7270]">
          <Info className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
          <span>
            {attachment.driveFileId
              ? 'Stored privately in Google Drive under SAP/STUDENT_DOCUMENTS; streamed securely via Apps Script without public sharing.'
              : 'In-memory upload held without compression or EXIF metadata stripping.'}
          </span>
        </div>
      </div>
    </div>
  );
};
