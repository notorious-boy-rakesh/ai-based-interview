const ALLOWED_RESUME_EXTENSIONS = ['.pdf', '.docx'];
const ALLOWED_RESUME_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];
const MAX_RESUME_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export function validateResumeFile(file) {
  if (!file) {
    return { valid: false, error: 'Please select a resume file to upload.' };
  }
  const fileName = (file.name || '').toLowerCase();
  const hasValidExt = ALLOWED_RESUME_EXTENSIONS.some((ext) => fileName.endsWith(ext));
  const hasValidMime = !file.type || ALLOWED_RESUME_MIME_TYPES.includes(file.type);

  if (!hasValidExt || !hasValidMime) {
    return {
      valid: false,
      error: 'Unsupported file format. Only PDF (.pdf) and Word (.docx) files are accepted.',
    };
  }

  if (file.size === 0) {
    return { valid: false, error: 'The selected file is empty.' };
  }

  if (file.size > MAX_RESUME_SIZE_BYTES) {
    return {
      valid: false,
      error: 'File size exceeds the 5 MB limit. Please upload a smaller file.',
    };
  }

  return { valid: true, error: null };
}

export function getPasswordStrength(password = '') {
  let score = 0;
  if (password.length >= 8) score += 1;
  if (/[A-Z]/.test(password)) score += 1;
  if (/[a-z]/.test(password)) score += 1;
  if (/[0-9]/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;

  if (score <= 2) return { score, label: 'Weak', color: 'bg-red-500', text: 'text-red-600 dark:text-red-400' };
  if (score <= 4) return { score, label: 'Medium', color: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' };
  return { score, label: 'Strong', color: 'bg-emerald-500', text: 'text-emerald-600 dark:text-emerald-400' };
}

/**
 * Strips potentially unsafe HTML angle brackets for safe plain-text display.
 */
export function sanitizeText(value = '') {
  return String(value).replace(/[<>]/g, '').trim();
}
