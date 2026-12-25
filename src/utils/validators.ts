export type UploadAcceptKind = 'pdf' | 'image' | 'pdf-or-image';

export interface UploadRuleSpec {
  acceptKind: UploadAcceptKind;
  maxFiles: number;
  minFiles?: number;
  maxFileSizeBytes: number;
  preserveMetadata?: boolean;
  requirementLabel: string;
}

export const ONE_MB = 1 * 1024 * 1024;
export const TWO_MB = 2 * 1024 * 1024;
export const TEN_MB = 10 * 1024 * 1024;

export const UPLOAD_RULES: Record<
  | 'form1Certificate'
  | 'form2Certificates'
  | 'form3GeotaggedPhotos'
  | 'form3Certificate'
  | 'form3SignedReport'
  | 'form4Certificate'
  | 'form5Research'
  | 'form6Career'
  | 'form7Certificate'
  | 'form7Supporting'
  | 'coordinatorSupporting',
  UploadRuleSpec
> = {
  form1Certificate: {
    acceptKind: 'pdf',
    maxFiles: 1,
    minFiles: 1,
    maxFileSizeBytes: ONE_MB,
    requirementLabel: 'PDF only · Max 1 file · Max 1 MB',
  },
  form2Certificates: {
    acceptKind: 'pdf',
    maxFiles: 5,
    minFiles: 1,
    maxFileSizeBytes: ONE_MB,
    requirementLabel: 'PDF only · Up to 5 files · Max 1 MB per file',
  },
  form3GeotaggedPhotos: {
    acceptKind: 'image',
    maxFiles: 5,
    minFiles: 2,
    maxFileSizeBytes: ONE_MB,
    preserveMetadata: true,
    requirementLabel: 'Images (JPG/JPEG/PNG) · Min 2–3 (up to 5) · Max 1 MB/file · EXIF preserved',
  },
  form3Certificate: {
    acceptKind: 'pdf',
    maxFiles: 1,
    minFiles: 1,
    maxFileSizeBytes: ONE_MB,
    requirementLabel: 'PDF only · Max 1 file · Max 1 MB',
  },
  form3SignedReport: {
    acceptKind: 'pdf',
    maxFiles: 1,
    minFiles: 1,
    maxFileSizeBytes: TEN_MB,
    requirementLabel: 'PDF only (Signed by Company, Faculty & HOD) · Max 1 file · Max 10 MB',
  },
  form4Certificate: {
    acceptKind: 'pdf',
    maxFiles: 1,
    minFiles: 1,
    maxFileSizeBytes: ONE_MB,
    requirementLabel: 'PDF only · Max 1 file · Max 1 MB',
  },
  form5Research: {
    acceptKind: 'pdf',
    maxFiles: 2,
    minFiles: 1,
    maxFileSizeBytes: ONE_MB,
    requirementLabel: 'PDF only · Up to 2 files · Max 1 MB per file',
  },
  form6Career: {
    acceptKind: 'pdf',
    maxFiles: 2,
    minFiles: 1,
    maxFileSizeBytes: TWO_MB,
    requirementLabel: 'PDF only · Up to 2 files · Max 2 MB per file',
  },
  form7Certificate: {
    acceptKind: 'pdf',
    maxFiles: 1,
    minFiles: 1,
    maxFileSizeBytes: ONE_MB,
    requirementLabel: 'PDF only · Max 1 file · Max 1 MB',
  },
  form7Supporting: {
    acceptKind: 'pdf-or-image',
    maxFiles: 2,
    minFiles: 0,
    maxFileSizeBytes: ONE_MB,
    preserveMetadata: true,
    requirementLabel: 'PDF or Image · Up to 2 files · Max 1 MB per file (Optional)',
  },
  coordinatorSupporting: {
    acceptKind: 'pdf-or-image',
    maxFiles: 5,
    minFiles: 0,
    maxFileSizeBytes: TEN_MB,
    preserveMetadata: false,
    requirementLabel: 'PDF or Image · Up to 5 files · Max 10 MB per file',
  },
};

const PDF_MIMES = ['application/pdf'];
const IMAGE_MIMES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

export function getAcceptAttribute(kind: UploadAcceptKind): string {
  switch (kind) {
    case 'pdf':
      return '.pdf,application/pdf';
    case 'image':
      return '.jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp';
    case 'pdf-or-image':
      return '.pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp';
  }
}

export function validateUploadFileAgainstRule(
  file: File,
  rule: UploadRuleSpec
): { valid: boolean; error?: string } {
  const lowerName = file.name.toLowerCase();
  const lowerMime = file.type.toLowerCase();

  const isPdf = lowerName.endsWith('.pdf') || PDF_MIMES.includes(lowerMime);
  const isImage =
    ['.jpg', '.jpeg', '.png', '.webp'].some((ext) => lowerName.endsWith(ext)) ||
    IMAGE_MIMES.includes(lowerMime);

  if (rule.acceptKind === 'pdf' && !isPdf) {
    return {
      valid: false,
      error: `"${file.name}" must be a PDF file (.pdf).`,
    };
  }

  if (rule.acceptKind === 'image' && !isImage) {
    return {
      valid: false,
      error: `"${file.name}" must be a supported image file (JPG, JPEG, PNG, or WEBP).`,
    };
  }

  if (rule.acceptKind === 'pdf-or-image' && !isPdf && !isImage) {
    return {
      valid: false,
      error: `"${file.name}" is not a supported format. Allowed: PDF, JPG, JPEG, PNG, WEBP.`,
    };
  }

  if (file.size > rule.maxFileSizeBytes) {
    const maxMb = (rule.maxFileSizeBytes / (1024 * 1024)).toFixed(0);
    return {
      valid: false,
      error: `"${file.name}" exceeds the ${maxMb} MB maximum file size.`,
    };
  }

  if (file.size === 0) {
    return {
      valid: false,
      error: `"${file.name}" is empty (0 bytes). Please choose a valid file.`,
    };
  }

  return { valid: true };
}

/**
 * Reads exact file bytes as raw Base64 without canvas re-encoding,
 * ensuring geotagged photograph EXIF/GPS metadata is strictly preserved.
 */
export function readFileAsRawBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      const commaIdx = result.indexOf(',');
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(new Error(`Unable to read "${file.name}".`));
    reader.readAsDataURL(file);
  });
}

export interface PasswordStrengthCheck {
  key: string;
  label: string;
  passed: boolean;
}

export interface PasswordStrengthEvaluation {
  valid: boolean;
  score: 0 | 1 | 2 | 3 | 4;
  label: 'Too Weak' | 'Weak' | 'Fair' | 'Good' | 'Strong';
  checks: PasswordStrengthCheck[];
  error?: string;
}

/**
 * Evaluates password strength consistently across Forced First-Time Password Change,
 * Profile Change Password, and Forgot Password Reset views.
 */
export function evaluatePasswordStrength(
  password: string,
  context?: {
    email?: string;
    registerNumber?: string;
    currentPassword?: string;
  }
): PasswordStrengthEvaluation {
  const pwd = String(password || '');
  const lower = pwd.toLowerCase();
  const localPart = String(context?.email || '').split('@')[0].toLowerCase();
  const regNo = String(context?.registerNumber || '').toLowerCase();

  const hasLength = pwd.length >= 8 && pwd.length <= 128;
  const hasUpper = /[A-Z]/.test(pwd);
  const hasLower = /[a-z]/.test(pwd);
  const hasDigit = /[0-9]/.test(pwd);
  const hasSpecial = /[^A-Za-z0-9]/.test(pwd);

  const notPersonalOrCommon =
    pwd.length > 0 &&
    !lower.includes('password') &&
    !lower.includes('123456') &&
    !lower.includes('qwerty') &&
    !(localPart && localPart.length >= 4 && lower.includes(localPart)) &&
    !(regNo && lower.includes(regNo));

  const differsFromCurrent =
    context?.currentPassword !== undefined
      ? pwd.length > 0 && pwd !== context.currentPassword
      : true;

  const checks: PasswordStrengthCheck[] = [
    { key: 'length', label: 'At least 8 characters', passed: hasLength },
    { key: 'upper', label: 'One uppercase letter (A–Z)', passed: hasUpper },
    { key: 'lower', label: 'One lowercase letter (a–z)', passed: hasLower },
    { key: 'digit', label: 'One number (0–9)', passed: hasDigit },
    { key: 'special', label: 'One special character (@, #, $, !)', passed: hasSpecial },
    {
      key: 'personal',
      label: 'Avoid common words, email username, or roll number',
      passed: notPersonalOrCommon,
    },
  ];

  if (context?.currentPassword !== undefined) {
    checks.push({
      key: 'different',
      label: 'Different from your current password',
      passed: differsFromCurrent,
    });
  }

  const passedCore = [hasLength, hasUpper, hasLower, hasDigit, hasSpecial].filter(Boolean).length;
  let score: 0 | 1 | 2 | 3 | 4 = 0;
  if (pwd.length > 0) {
    if (passedCore <= 2) score = 1;
    else if (passedCore === 3) score = 2;
    else if (passedCore === 4) score = 3;
    else score = notPersonalOrCommon ? 4 : 3;
  }

  const labelMap: Record<0 | 1 | 2 | 3 | 4, PasswordStrengthEvaluation['label']> = {
    0: 'Too Weak',
    1: 'Weak',
    2: 'Fair',
    3: 'Good',
    4: 'Strong',
  };

  const firstFailed = checks.find((c) => !c.passed);
  const valid = checks.every((c) => c.passed);

  return {
    valid,
    score,
    label: labelMap[score],
    checks,
    error: firstFailed ? `${firstFailed.label} is required.` : undefined,
  };
}
