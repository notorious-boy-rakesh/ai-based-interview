import {
  CommunicationMessage,
  ResumeFeedback,
  ResumeReport,
  ResumeReviewStatus,
  ResumeVersionRecord,
} from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText, validateResumeFile } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import {
  getActivitiesList,
  getCommunicationMessages,
  getEffectiveStudentIdentity,
  getPlatformSettings,
  getResumeFeedbackList,
  getResumeVersions,
  logStudentActivity,
  recordAdminAudit,
  requireAdminPermission,
  requireAdminSession,
  requireSession,
  STORE_KEYS,
  upsertCohortStudent,
} from './platformStore';

const LEGACY_RESUME_KEY = 'resume_report';

function readFileAsDataUrlSafe(file: File): Promise<string | undefined> {
  return new Promise((resolve) => {
    if (file.size > 350 * 1024 || typeof FileReader === 'undefined') {
      resolve(undefined);
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      resolve(typeof reader.result === 'string' ? reader.result : undefined);
    };
    reader.onerror = () => resolve(undefined);
    reader.readAsDataURL(file);
  });
}

export const resumeService = {
  getLatestReport(): ResumeReport | null {
    const student = getEffectiveStudentIdentity();
    const versions = getResumeVersions().filter((v) => v.studentId === student.id);
    const active = versions.find((v) => v.isActive) || versions[0];
    return active?.report || null;
  },

  getStudentVersions(studentId?: string): ResumeVersionRecord[] {
    const targetId = studentId || getEffectiveStudentIdentity().id;
    return getResumeVersions()
      .filter((v) => v.studentId === targetId)
      .sort((a, b) => b.version - a.version);
  },

  getStudentFeedback(studentId?: string): ResumeFeedback[] {
    const targetId = studentId || getEffectiveStudentIdentity().id;
    return getResumeFeedbackList()
      .filter((f) => f.studentId === targetId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async analyzeResume(file: File, targetRole = 'Software Development Engineer'): Promise<ResumeReport> {
    const check = validateResumeFile(file);
    if (!check.valid) throw new Error(check.error || 'Invalid resume file.');

    const settings = getPlatformSettings();
    const maxBytes = (settings.maxResumeSizeMb || 5) * 1024 * 1024;
    const allowedExts = settings.allowedResumeTypes || ['.pdf', '.docx'];
    const lowerName = file.name.toLowerCase();
    if (!allowedExts.some((ext) => lowerName.endsWith(ext))) {
      throw new Error(`Upload restricted by platform settings. Allowed: ${allowedExts.join(', ')}`);
    }
    if (file.size > maxBytes) {
      throw new Error(`File exceeds administrator limit of ${settings.maxResumeSizeMb || 5} MB.`);
    }

    const previewDataUrl = await readFileAsDataUrlSafe(file);

    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const detailedName = /final|updated|v2|senior/i.test(file.name) || file.size > 160000;
      const overallScore = detailedName ? 84 : 76;
      const now = new Date().toISOString();

      const report: ResumeReport = {
        id: `res-rep-${Date.now()}`,
        fileName: sanitizeText(file.name),
        fileSize: file.size,
        targetRole: sanitizeText(targetRole) || 'Software Development Engineer',
        analyzedAt: now,
        isSimulated: true,
        overallScore,
        atsCompatibility: detailedName ? 90 : 82,
        technicalSkillsDetected: ['TypeScript', 'React', 'Python', 'SQL', 'Data Structures', 'Git'],
        softSkillsDetected: ['Analytical Problem Solving', 'Technical Writing', 'Collaboration'],
        missingKeywords: ['Docker', 'CI/CD Pipelines', 'Redis Caching', 'Observability', 'Query Tuning'],
        educationSummary: 'Undergraduate Engineering Curriculum (2026 Cohort)',
        experienceSummary: 'Academic Projects & Applied Engineering Experience',
        strengths: [
          `Good keyword alignment for ${targetRole} screening`,
          'ATS-compliant single-column PDF/DOCX structure',
          'Clear grouping of education and technical stack',
        ],
        weaknesses: [
          'Some bullets describe responsibilities instead of quantified latency or reliability gains',
          'Automated test coverage and deployment metrics could be surfaced more prominently',
        ],
        recommendations: [
          'Apply Action + Mechanism + Metric structure to top 3 project bullets.',
          'Highlight database indexing, API latency, or test pass-rate improvements.',
          'Link live project repositories or architecture documentation directly.',
        ],
        sections: [
          { name: 'Contact & Links', score: 95, status: 'Strong', feedback: 'Header links and contact details parse cleanly.' },
          { name: 'Education', score: 90, status: 'Strong', feedback: 'Institution, degree, and timeline are clearly formatted.' },
          { name: 'Technical Skills', score: detailedName ? 86 : 78, status: detailedName ? 'Strong' : 'Good', feedback: 'Categorize into Languages, Frameworks, and Data Stores.' },
          { name: 'Projects', score: detailedName ? 82 : 71, status: detailedName ? 'Good' : 'Needs Polish', feedback: 'Add before/after metrics to demonstrate engineering impact.' },
          { name: 'Experience', score: detailedName ? 80 : 68, status: detailedName ? 'Good' : 'Needs Polish', feedback: 'Begin bullets with concrete technical action verbs.' },
          { name: 'Formatting', score: 88, status: 'Strong', feedback: 'Clean visual hierarchy without ATS-blocking tables.' },
        ],
      };

      const allVersions = getResumeVersions();
      const studentVersions = allVersions.filter((v) => v.studentId === student.id);
      const nextVersionNum = studentVersions.reduce((max, v) => Math.max(max, v.version), 0) + 1;
      const isReplacement = studentVersions.length > 0;

      const updatedAll = allVersions.map((v) =>
        v.studentId === student.id ? { ...v, isActive: false } : v
      );

      const versionRecord: ResumeVersionRecord = {
        id: `res-ver-${Date.now()}`,
        studentId: student.id,
        studentName: student.fullName,
        studentEmail: student.email,
        version: nextVersionNum,
        fileName: report.fileName,
        fileSize: file.size,
        mimeType: file.type || (file.name.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'),
        previewDataUrl,
        targetRole: report.targetRole,
        uploadedAt: now,
        isActive: true,
        reviewStatus: 'Newly Submitted',
        report,
      };

      storage.set(STORE_KEYS.resumeVersions, [versionRecord, ...updatedAll]);
      storage.set(LEGACY_RESUME_KEY, report);

      upsertCohortStudent(student.id, (existing) => ({
        ...(existing || {
          id: student.id,
          fullName: student.fullName,
          email: student.email,
          department: 'Computer Science',
          graduationYear: '2026',
          overallProgress: overallScore,
          aptitudeScore: 0,
          codingSolved: 0,
          sqlSolved: 0,
          interviewsCompleted: 0,
          status: 'Active',
          lastActive: now,
        }),
        resumeScore: overallScore,
        lastActive: now,
      }));

      logStudentActivity({
        studentId: student.id,
        studentName: student.fullName,
        activityType: isReplacement ? 'resume_replaced' : 'resume_uploaded',
        module: 'Resume',
        description: `${isReplacement ? 'Replaced' : 'Uploaded'} ${report.fileName} (v${nextVersionNum}) — ATS Score ${overallScore}/100`,
        resourceId: versionRecord.id,
        resourceType: 'resume',
        status: 'Newly Submitted',
        classification: 'Review Required',
        metadata: { version: nextVersionNum, score: overallScore, fileName: report.fileName },
      });

      return report;
    }, { delayMs: 550 });
  },

  // Admin Resume Management APIs
  async getAdminResumeOverview() {
    return simulateRequest(() => {
      requireAdminSession();
      const versions = getResumeVersions();
      const feedback = getResumeFeedbackList();
      return { versions, feedback };
    });
  },

  async updateResumeReviewStatus(resumeId: string, status: ResumeReviewStatus) {
    return simulateRequest(() => {
      requireAdminSession();
      const versions = getResumeVersions();
      const target = versions.find((v) => v.id === resumeId);
      if (!target) throw new Error('Resume version record not found.');

      const next = versions.map((v) => (v.id === resumeId ? { ...v, reviewStatus: status } : v));
      storage.set(STORE_KEYS.resumeVersions, next);

      recordAdminAudit({
        action: `Updated Resume Status (${status})`,
        targetType: 'resume',
        targetId: resumeId,
        details: `${target.studentName} — ${target.fileName} v${target.version}`,
      });
      return next;
    });
  },

  async submitAdminResumeFeedback(payload: {
    resumeId: string;
    overallFeedback: string;
    strengths: string[];
    improvements: string[];
    suggestions: string[];
    status: ResumeReviewStatus;
  }): Promise<ResumeFeedback> {
    return simulateRequest(() => {
      const session = requireAdminPermission('review_resumes');
      const overall = sanitizeText(payload.overallFeedback);
      if (overall.length < 8) {
        throw new Error('Provide clear overall resume feedback (at least 8 characters).');
      }

      const versions = getResumeVersions();
      const target = versions.find((v) => v.id === payload.resumeId);
      if (!target) throw new Error('Target resume version not found.');

      const now = new Date().toISOString();
      const fb: ResumeFeedback = {
        id: `rfb-${Date.now()}`,
        studentId: target.studentId,
        resumeId: target.id,
        resumeVersion: target.version,
        adminId: session.user.id,
        adminName: session.user.fullName,
        overallFeedback: overall,
        strengths: payload.strengths.map(sanitizeText).filter(Boolean),
        improvements: payload.improvements.map(sanitizeText).filter(Boolean),
        suggestions: payload.suggestions.map(sanitizeText).filter(Boolean),
        status: payload.status,
        createdAt: now,
      };

      const nextVersions = versions.map((v) =>
        v.id === target.id ? { ...v, reviewStatus: payload.status } : v
      );
      storage.set(STORE_KEYS.resumeVersions, nextVersions);
      storage.set(STORE_KEYS.resumeFeedback, [fb, ...getResumeFeedbackList()]);

      // Notify student in Communication Center
      const notif: CommunicationMessage = {
        id: `msg-${Date.now()}-res`,
        senderId: session.user.id,
        senderName: session.user.fullName,
        senderRole: 'admin',
        recipientId: target.studentId,
        recipientName: target.studentName,
        type: 'resume_review',
        title: `Resume v${target.version} Review (${payload.status})`,
        message: overall,
        resourceType: 'resume',
        resourceId: target.id,
        classification:
          payload.status === 'Revision Requested' ? 'Action Required' : 'Feedback Available',
        actionRequired: payload.status === 'Revision Requested',
        readBy: [session.user.id],
        deliveryStatus: 'Delivered',
        createdAt: now,
      };
      storage.set(STORE_KEYS.messages, [notif, ...getCommunicationMessages()]);

      // Update any matching activity entry
      const updatedActivities = getActivitiesList().map((a) =>
        a.resourceId === target.id
          ? { ...a, status: payload.status, classification: 'Feedback Available' as const }
          : a
      );
      storage.set(STORE_KEYS.activities, updatedActivities);

      recordAdminAudit({
        action: `Submitted Resume Review (${payload.status})`,
        targetType: 'resume',
        targetId: target.id,
        details: `${target.studentName} — ${target.fileName} (v${target.version})`,
      });

      return fb;
    });
  },

  canDownloadOrView(studentId: string): boolean {
    try {
      const session = requireSession();
      return session.user.role === 'admin' || session.user.id === studentId;
    } catch {
      return false;
    }
  },
};
