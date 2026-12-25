import React, { useRef, useState } from 'react';
import {
  CheckCircle2,
  Eye,
  FileText,
  Image as ImageIcon,
  Info,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import { documentService } from '../../services/documentService';
import type { AttachmentCategory, SubmissionAttachment } from '../../types/submission';
import { formatFileSize } from '../../utils/formatters';
import {
  getAcceptAttribute,
  UPLOAD_RULES,
  type UploadRuleSpec,
} from '../../utils/validators';

interface FileUploadZoneProps {
  label: string;
  helperText?: string;
  role: AttachmentCategory;
  rule?: UploadRuleSpec;
  required?: boolean;
  files: SubmissionAttachment[];
  onChange: (nextFiles: SubmissionAttachment[]) => void;
  onPreview: (attachment: SubmissionAttachment) => void;
  error?: string;
}

export const FileUploadZone: React.FC<FileUploadZoneProps> = ({
  label,
  helperText,
  role,
  rule = UPLOAD_RULES.coordinatorSupporting,
  required = false,
  files,
  onChange,
  onPreview,
  error,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string>('');
  const [uploadSuccess, setUploadSuccess] = useState<string>('');

  const multiple = rule.maxFiles > 1;

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploadError('');
    setUploadSuccess('');

    const incoming = Array.from(fileList);
    if (!multiple && incoming.length > 1) {
      setUploadError('Only 1 file is allowed for this upload field.');
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    if (multiple && files.length + incoming.length > rule.maxFiles) {
      setUploadError(
        `Maximum ${rule.maxFiles} files allowed here (currently ${files.length} selected).`
      );
      if (inputRef.current) inputRef.current.value = '';
      return;
    }

    const uploaded: SubmissionAttachment[] = [];
    for (const file of incoming) {
      try {
        setUploadProgress(15);
        const att = await documentService.prepareUploadFile(file, role, rule, (pct) =>
          setUploadProgress(pct)
        );
        uploaded.push(att);
      } catch (err) {
        setUploadError(err instanceof Error ? err.message : 'File validation failed.');
      }
    }

    setUploadProgress(null);

    if (uploaded.length > 0) {
      onChange(multiple ? [...files, ...uploaded] : [uploaded[0]]);
      setUploadSuccess(
        `${uploaded.length} ${uploaded.length === 1 ? 'file' : 'files'} ready for submission.`
      );
    }
    if (inputRef.current) inputRef.current.value = '';
  };

  const removeFile = (id: string) => {
    setUploadSuccess('');
    onChange(files.filter((f) => f.id !== id));
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#132625]">
          {label} {required && <span className="text-[#DC2626]">*</span>}
        </label>
        <span className="rounded bg-[#E6F5F3] px-2 py-0.5 text-[11px] font-medium text-[#0F766E]">
          {rule.requirementLabel}
        </span>
      </div>
      {helperText && <p className="text-xs text-[#5A7270]">{helperText}</p>}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setIsDragging(true);
        }}
        onDragLeave={() => setIsDragging(false)}
        onDrop={(e) => {
          e.preventDefault();
          setIsDragging(false);
          void handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
        className={`cursor-pointer rounded-xl border border-dashed px-4 py-5 text-center transition ${
          isDragging
            ? 'border-[#15803D] bg-[#EAF7EE]/75'
            : error || uploadError
              ? 'border-[#DC2626] bg-[#FDECEC]/50'
              : 'border-[#B3CCC8] bg-[#F4F7F6]/65 hover:border-[#0F766E] hover:bg-[#F4F7F6]'
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={getAcceptAttribute(rule.acceptKind)}
          multiple={multiple}
          onChange={(e) => void handleFiles(e.target.files)}
          className="hidden"
        />
        <div className="mx-auto flex h-9 w-9 items-center justify-center rounded-full border border-[#CFE0DD] bg-[#FFFFFF] text-[#0F766E]">
          <UploadCloud className="h-4 w-4" />
        </div>
        <p className="mt-2 text-xs font-medium text-[#132625]">
          Drag &amp; drop {multiple ? 'files' : 'a file'} here, or{' '}
          <span className="text-[#0F766E] underline underline-offset-2">browse device</span>
        </p>
        <p className="mt-0.5 text-[11px] text-[#5A7270]">
          {rule.preserveMetadata
            ? 'Original image files & GPS/EXIF metadata are preserved without compression.'
            : 'Files are stored privately inside the official SAP Google Drive folder.'}
        </p>
      </div>

      {uploadProgress !== null && (
        <div className="space-y-1">
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#E6F0EE]">
            <div
              className="h-full bg-[#15803D] transition-all duration-150"
              style={{ width: `${uploadProgress}%` }}
            />
          </div>
          <p className="text-[11px] text-[#5A7270]">Validating &amp; preparing file... {uploadProgress}%</p>
        </div>
      )}

      {uploadSuccess && !error && !uploadError && (
        <p className="flex items-center gap-1.5 text-xs text-[#15803D]">
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          {uploadSuccess}
        </p>
      )}

      {(error || uploadError) && (
        <p className="flex items-center gap-1.5 text-xs text-[#DC2626]">
          <Info className="h-3.5 w-3.5 shrink-0" />
          {uploadError || error}
        </p>
      )}

      {files.length > 0 && (
        <ul className="space-y-1.5">
          {files.map((file) => {
            const isImg = file.fileType.startsWith('image/');
            return (
              <li
                key={file.id}
                className="flex items-center justify-between gap-3 rounded-lg border border-[#CFE0DD] bg-[#FFFFFF] px-3 py-2 text-xs"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-[#F4F7F6] text-[#0F766E]">
                    {isImg ? <ImageIcon className="h-3.5 w-3.5" /> : <FileText className="h-3.5 w-3.5" />}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate font-medium text-[#132625]">{file.fileName}</p>
                    <p className="text-[11px] text-[#5A7270]">
                      {formatFileSize(file.fileSize)} · {file.attachmentRole}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreview(file);
                    }}
                    className="inline-flex items-center gap-1 rounded border border-[#A7DFB9] bg-[#EAF7EE] px-2 py-1 text-[11px] font-medium text-[#15803D] hover:bg-[#D2F0DC]"
                  >
                    <Eye className="h-3 w-3" />
                    Preview
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeFile(file.id);
                    }}
                    className="rounded border border-[#F8C7C7] bg-[#FDECEC] p-1 text-[#DC2626] hover:bg-[#FAD8D8]"
                    title="Remove file"
                    aria-label={`Remove ${file.fileName}`}
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
