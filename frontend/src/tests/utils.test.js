import { beforeEach, describe, expect, it } from 'vitest';
import { formatBytes, formatTimer, getInitials } from '@/utils/formatters';
import { storage } from '@/utils/storage';
import { getPasswordStrength, sanitizeText, validateResumeFile } from '@/utils/validators';

describe('Utility & Validation Layer', () => {
  beforeEach(() => {
    storage.clearAll();
  });

  it('persists and recovers safely from corrupted JSON in storage', () => {
    storage.set('sample', { score: 88 });
    expect(storage.get('sample')).toEqual({ score: 88 });

    window.localStorage.setItem('skillnex_v1_corrupt', '{bad-json');
    expect(storage.get('corrupt', { fallback: true })).toEqual({ fallback: true });
  });

  it('validates resume file extensions and file sizes safely', () => {
    expect(validateResumeFile(null).valid).toBe(false);
    expect(
      validateResumeFile({ name: 'script.exe', type: 'application/octet-stream', size: 1024 }).valid
    ).toBe(false);
    expect(
      validateResumeFile({ name: 'huge.pdf', type: 'application/pdf', size: 6 * 1024 * 1024 }).valid
    ).toBe(false);
    expect(
      validateResumeFile({ name: 'resume.pdf', type: 'application/pdf', size: 150000 }).valid
    ).toBe(true);
    expect(
      validateResumeFile({
        name: 'resume.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: 120000,
      }).valid
    ).toBe(true);
  });

  it('calculates password strength and sanitizes text', () => {
    expect(getPasswordStrength('abc').label).toBe('Weak');
    expect(getPasswordStrength('Student@123').label).toBe('Strong');
    expect(sanitizeText('  <script>alert(1)</script>Aarav  ')).toBe('scriptalert(1)/scriptAarav');
  });

  it('formats timers, bytes, and initials consistently', () => {
    expect(formatTimer(125)).toBe('02:05');
    expect(formatBytes(2048)).toBe('2.0 KB');
    expect(getInitials('Aarav Sharma')).toBe('AS');
  });
});
