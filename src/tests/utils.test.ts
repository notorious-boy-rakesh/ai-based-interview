import { beforeEach, describe, expect, it } from 'vitest';
import { formatBytes, formatTimer, getInitials } from '@/utils/formatters';
import { storage } from '@/utils/storage';
import { getPasswordStrength, sanitizeText, validateResumeFile } from '@/utils/validators';

describe('Utility & Validation Suite', () => {
  beforeEach(() => {
    storage.clearAll();
  });

  it('persists and safely recovers from corrupted JSON storage', () => {
    storage.set('demo_metric', { score: 84 });
    expect(storage.get('demo_metric', null)).toEqual({ score: 84 });

    window.localStorage.setItem('aips_v1_broken', '{invalid-json');
    expect(storage.get('broken', { fallback: true })).toEqual({ fallback: true });
  });

  it('validates PDF/DOCX file types and 5 MB limit', () => {
    expect(validateResumeFile(null).valid).toBe(false);
    expect(
      validateResumeFile({ name: 'payload.exe', type: 'application/octet-stream', size: 1024 }).valid
    ).toBe(false);
    expect(
      validateResumeFile({ name: 'oversized.pdf', type: 'application/pdf', size: 6 * 1024 * 1024 }).valid
    ).toBe(false);
    expect(
      validateResumeFile({ name: 'candidate.pdf', type: 'application/pdf', size: 120000 }).valid
    ).toBe(true);
    expect(
      validateResumeFile({
        name: 'candidate.docx',
        type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        size: 140000,
      }).valid
    ).toBe(true);
  });

  it('computes password strength and strips angle brackets', () => {
    expect(getPasswordStrength('weak').label).toBe('Weak');
    expect(getPasswordStrength('Strong@123').label).toBe('Strong');
    expect(sanitizeText('<b>Aarav</b>')).toBe('bAarav/b');
  });

  it('formats timers, file bytes, and initials', () => {
    expect(formatTimer(65)).toBe('01:05');
    expect(formatBytes(4096)).toBe('4.0 KB');
    expect(getInitials('Aarav Sharma')).toBe('AS');
  });
});
