const ALLOWED_EXT = ['.pdf', '.docx'];
const ALLOWED_MIME = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const MAX_RESUME_BYTES = 5 * 1024 * 1024;

export interface ResumeFileCheck {
  valid: boolean;
  error: string | null;
}

export function validateResumeFile(
  file: Pick<File, 'name' | 'size' | 'type'> | null | undefined
): ResumeFileCheck {
  if (!file) {
    return { valid: false, error: 'Select a PDF or DOCX resume file.' };
  }

  const lower = (file.name || '').toLowerCase();
  const hasValidExt = ALLOWED_EXT.some((ext) => lower.endsWith(ext));
  const hasValidMime = !file.type || ALLOWED_MIME.includes(file.type);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: 'Unsupported format. Upload a .pdf or .docx document.',
    };
  }

  if (file.size <= 0) {
    return { valid: false, error: 'Selected file is empty.' };
  }

  if (file.size > MAX_RESUME_BYTES) {
    return { valid: false, error: 'File exceeds the 5 MB maximum upload size.' };
  }

  return { valid: true, error: null };
}

export interface PasswordStrengthInfo {
  score: number;
  label: 'Weak' | 'Fair' | 'Strong';
  barColor: string;
  textColor: string;
}

export function getPasswordStrength(password = ''): PasswordStrengthInfo {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) {
    return { score, label: 'Weak', barColor: 'bg-semantic-error', textColor: 'text-semantic-error' };
  }
  if (score <= 4) {
    return { score, label: 'Fair', barColor: 'bg-semantic-warning', textColor: 'text-semantic-warning' };
  }
  return { score, label: 'Strong', barColor: 'bg-acidtext', textColor: 'text-acidtext' };
}

export function sanitizeText(value = ''): string {
  return String(value).replace(/[<>]/g, '').trim();
}
