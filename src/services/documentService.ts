import type { AttachmentCategory, SubmissionAttachment } from '../types/submission';
import type { UserRole } from '../types/auth';
import {
  readFileAsRawBase64,
  UPLOAD_RULES,
  validateUploadFileAgainstRule,
  type UploadRuleSpec,
} from '../utils/validators';
import { authService } from './authService';
import { isGasBackendConfigured } from './config';
import { callGasApi } from './gasApiClient';

export interface IDocumentService {
  prepareUploadFile(
    file: File,
    role: AttachmentCategory,
    rule?: UploadRuleSpec,
    onProgress?: (percent: number) => void
  ): Promise<SubmissionAttachment>;

  fetchPrivateDrivePreviewUrl(
    attachment: SubmissionAttachment,
    submissionId: string,
    idToken: string,
    preferredRole?: UserRole
  ): Promise<string | undefined>;

  getAttachmentBlob(
    attachment: SubmissionAttachment,
    submissionId?: string,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<Blob>;

  downloadAttachment(
    attachment: SubmissionAttachment,
    submissionId?: string,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<void>;
}

function resolveActiveRole(explicitRole?: UserRole): UserRole {
  if (explicitRole === 'student' || explicitRole === 'coordinator') {
    return explicitRole;
  }

  const session = authService.getCurrentSession();
  if (
    session?.user?.role === 'student' ||
    session?.user?.role === 'coordinator'
  ) {
    return session.user.role;
  }

  throw new Error('Please select Student or Coordinator login.');
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const byteChars = atob(base64);
  const byteNumbers = new Array<number>(byteChars.length);

  for (let i = 0; i < byteChars.length; i++) {
    byteNumbers[i] = byteChars.charCodeAt(i);
  }

  const byteArray = new Uint8Array(byteNumbers);

  return new Blob([byteArray], { type: mimeType });
}

async function fetchPrivateDocument(
  attachment: SubmissionAttachment,
  submissionId: string,
  idToken: string,
  preferredRole?: UserRole
): Promise<{
  fileName: string;
  mimeType: string;
  base64Data: string;
}> {
  if (!isGasBackendConfigured()) {
    throw new Error('SAP Google Drive backend is not configured.');
  }

  const activeRole = resolveActiveRole(preferredRole);

  return callGasApi<{
    fileName: string;
    mimeType: string;
    base64Data: string;
  }>(
    'getDocumentContent',
    {
      driveFileId: attachment.driveFileId,
      submissionId,
      preferredRole: activeRole,
    },
    idToken
  );
}

export const documentService: IDocumentService = {
  async prepareUploadFile(
    file: File,
    role: AttachmentCategory,
    rule: UploadRuleSpec = UPLOAD_RULES.coordinatorSupporting,
    onProgress?: (percent: number) => void
  ): Promise<SubmissionAttachment> {
    const check = validateUploadFileAgainstRule(file, rule);

    if (!check.valid) {
      throw new Error(check.error);
    }

    if (onProgress) onProgress(30);

    // Preserve exact original file bytes and EXIF metadata without compression.
    const rawBase64 = await readFileAsRawBase64(file);

    if (onProgress) onProgress(80);

    const previewUrl = URL.createObjectURL(file);

    if (onProgress) onProgress(100);

    return {
      id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      fileName: file.name,
      fileSize: file.size,
      fileType:
        file.type ||
        (file.name.toLowerCase().endsWith('.pdf')
          ? 'application/pdf'
          : 'image/jpeg'),
      attachmentRole: role,
      previewUrl,
      rawBase64,
      uploadedAt: new Date().toISOString(),
    };
  },

  async fetchPrivateDrivePreviewUrl(
    attachment: SubmissionAttachment,
    submissionId: string,
    idToken: string,
    preferredRole?: UserRole
  ): Promise<string | undefined> {
    if (attachment.previewUrl) {
      return attachment.previewUrl;
    }

    if (!attachment.driveFileId || !isGasBackendConfigured()) {
      return undefined;
    }

    const response = await fetchPrivateDocument(
      attachment,
      submissionId,
      idToken,
      preferredRole
    );

    const blob = base64ToBlob(
      response.base64Data,
      response.mimeType || attachment.fileType
    );

    return URL.createObjectURL(blob);
  },

  async getAttachmentBlob(
    attachment: SubmissionAttachment,
    submissionId?: string,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<Blob> {
    if (attachment.rawBase64) {
      return base64ToBlob(
        attachment.rawBase64,
        attachment.fileType
      );
    }

    if (
      attachment.driveFileId &&
      submissionId &&
      idToken &&
      isGasBackendConfigured()
    ) {
      const response = await fetchPrivateDocument(
        attachment,
        submissionId,
        idToken,
        preferredRole
      );

      return base64ToBlob(
        response.base64Data,
        response.mimeType || attachment.fileType
      );
    }

    if (attachment.previewUrl) {
      const response = await fetch(attachment.previewUrl);

      if (!response.ok) {
        throw new Error('Unable to retrieve the document preview.');
      }

      return response.blob();
    }

    throw new Error(
      'Private document is unavailable. Please sign in again or contact the SAP coordinator.'
    );
  },

  async downloadAttachment(
    attachment: SubmissionAttachment,
    submissionId?: string,
    idToken?: string,
    preferredRole?: UserRole
  ): Promise<void> {
    const blob = await this.getAttachmentBlob(
      attachment,
      submissionId,
      idToken,
      preferredRole
    );

    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');

    anchor.href = url;
    anchor.download = attachment.fileName;

    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);

    setTimeout(() => URL.revokeObjectURL(url), 1200);
  },
};
