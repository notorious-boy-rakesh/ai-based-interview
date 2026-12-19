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

export interface QuestionValidationInput {
  title?: string;
  question?: string;
  category?: string;
  topic?: string;
  difficulty?: string;
  questionType?: string;
  options?: string[];
  correctIndices?: number[];
  marks?: number;
  negativeMarks?: number;
}

export function validateQuestionPayload(input: QuestionValidationInput): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!input.question || input.question.trim().length < 6) {
    errors.push('Question text must be at least 6 characters.');
  }
  if (!input.category || !input.category.trim()) {
    errors.push('Category is required.');
  }
  if (!input.topic || !input.topic.trim()) {
    errors.push('Topic is required.');
  }
  if (!input.difficulty || !input.difficulty.trim()) {
    errors.push('Difficulty level is required.');
  }
  const opts = (input.options || []).map((o) => o.trim()).filter(Boolean);
  if (opts.length < 4) {
    errors.push('All 4 answer options (A, B, C, D) are required.');
  }
  const uniqueOpts = new Set(opts.map((o) => o.toLowerCase()));
  if (opts.length === 4 && uniqueOpts.size < 4) {
    errors.push('Answer options must be distinct.');
  }
  const correct = (input.correctIndices || []).filter((i) => i >= 0 && i < 4);
  if (correct.length === 0) {
    errors.push('Select at least one valid correct answer.');
  }
  if (input.questionType === 'single' && correct.length > 1) {
    errors.push('Single-choice question can only have one correct option.');
  }
  const marks = Number(input.marks ?? 1);
  if (!Number.isFinite(marks) || marks <= 0 || marks > 100) {
    errors.push('Marks must be between 1 and 100.');
  }
  const neg = Number(input.negativeMarks ?? 0);
  if (!Number.isFinite(neg) || neg < 0 || neg > marks) {
    errors.push('Negative marks must be between 0 and total marks.');
  }
  return { valid: errors.length === 0, errors };
}
