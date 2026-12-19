import { INITIAL_INTERVIEW_REPORTS } from '@/data/mock/analytics';
import { INTERVIEW_QUESTION_BANK } from '@/data/mock/interview';
import {
  CommunicationMessage,
  InterviewQuestionItem,
  InterviewReport,
  InterviewSetupConfig,
  InterviewTemplateConfig,
  InterviewType,
} from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import {
  getCommunicationMessages,
  getEffectiveStudentIdentity,
  getInterviewTemplatesList,
  logStudentActivity,
  recordAdminAudit,
  requireAdminPermission,
  requireAdminSession,
  STORE_KEYS,
  upsertCohortStudent,
} from './platformStore';

const REPORTS_KEY = 'interview_reports';

export function getAllInterviewReports(): InterviewReport[] {
  const saved = storage.get<InterviewReport[] | null>(REPORTS_KEY, null);
  const seeded = INITIAL_INTERVIEW_REPORTS.map((r) => ({
    ...r,
    studentId: r.studentId || 'usr-stu-01',
    studentName: r.studentName || 'Aarav Sharma',
  }));
  if (Array.isArray(saved)) {
    return saved.map((r) => ({
      ...r,
      studentId: r.studentId || 'usr-stu-01',
      studentName: r.studentName || 'Aarav Sharma',
    }));
  }
  storage.set(REPORTS_KEY, seeded);
  return seeded;
}

function getStudentReports(studentId: string): InterviewReport[] {
  return getAllInterviewReports().filter((r) => r.studentId === studentId);
}

function evaluateCandidateResponse(item: InterviewQuestionItem, answer: string) {
  const cleaned = (answer || '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = cleaned.toLowerCase();

  const matched = item.expectedKeywords.filter((kw) => lower.includes(kw.toLowerCase()));
  const kwRatio = item.expectedKeywords.length ? matched.length / item.expectedKeywords.length : 0.5;

  const technicalKnowledge = Math.min(96, Math.max(38, Math.round(45 + kwRatio * 50)));
  const relevance = wordCount < 6 ? 35 : Math.min(95, Math.round(54 + kwRatio * 40));
  const communication = Math.min(
    94,
    Math.max(42, Math.round(48 + (wordCount >= 18 ? 32 : wordCount * 1.6) + (cleaned.includes('.') ? 10 : 0)))
  );
  const confidence = Math.min(92, Math.max(45, Math.round((communication + relevance) / 2)));
  const score = Math.round((technicalKnowledge + relevance + communication + confidence) / 4);

  const feedback =
    wordCount < 10
      ? 'Response is too brief. Expand with concrete mechanisms, trade-offs, and an example.'
      : score >= 80
      ? `Clear, well-grounded answer covering key concepts (${matched.slice(0, 3).join(', ') || 'core principles'}).`
      : `Good start. Strengthen precision by explicitly covering: ${item.expectedKeywords
          .filter((k) => !matched.includes(k))
          .slice(0, 3)
          .join(', ')}.`;

  return { score, technicalKnowledge, relevance, communication, confidence, feedback };
}

export const interviewService = {
  getSetupOptions(): { types: InterviewType[]; topicsByType: Record<InterviewType, string[]> } {
    return {
      types: Object.keys(INTERVIEW_QUESTION_BANK) as InterviewType[],
      topicsByType: {
        Technical: Object.keys(INTERVIEW_QUESTION_BANK.Technical),
        HR: Object.keys(INTERVIEW_QUESTION_BANK.HR),
        'Resume-Based': Object.keys(INTERVIEW_QUESTION_BANK['Resume-Based']),
      },
    };
  },

  async startSession(setup: InterviewSetupConfig): Promise<InterviewQuestionItem[]> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const templates = getInterviewTemplatesList().filter((t) => t.status === 'Published');
      const matchedTemplate = templates.find(
        (t) => t.type === setup.type && t.topic.toLowerCase().includes(setup.topic.toLowerCase().split(' ')[0])
      );
      const customQs: InterviewQuestionItem[] = (matchedTemplate?.customPrompts || []).map((p) => ({
        id: p.id,
        difficulty: setup.difficulty,
        question: p.question,
        followUp: p.followUp,
        expectedKeywords: p.expectedKeywords,
      }));

      const bank = INTERVIEW_QUESTION_BANK[setup.type] || {};
      const pool = [...customQs, ...(bank[setup.topic] || Object.values(bank).flat())];
      const matching = pool.filter((q) => q.difficulty === setup.difficulty);
      const others = pool.filter((q) => q.difficulty !== setup.difficulty);
      const selected = [...matching, ...others].slice(0, setup.questionCount);

      logStudentActivity({
        studentId: student.id,
        studentName: student.fullName,
        activityType: 'interview_started',
        module: 'Mock Interview',
        description: `Started ${setup.type} interview (${setup.topic}, ${setup.difficulty})`,
        resourceType: 'interview',
        status: 'In Progress',
        classification: 'Informational Event',
      });

      return selected;
    });
  },

  async evaluateTurn(item: InterviewQuestionItem, answer: string) {
    return simulateRequest(() => ({
      ...evaluateCandidateResponse(item, answer),
      followUp: item.followUp,
      isSimulated: true,
    }), { delayMs: 260 });
  },

  async finalizeSession(payload: {
    setup: InterviewSetupConfig;
    questions: InterviewQuestionItem[];
    answers: Record<string, string>;
  }): Promise<InterviewReport> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const results = payload.questions.map((q) => {
        const answer = payload.answers[q.id] || '';
        const evalData = evaluateCandidateResponse(q, answer);
        return {
          question: q.question,
          answer: answer || '(No response recorded)',
          ...evalData,
        };
      });

      const count = results.length || 1;
      const avg = (fn: (r: (typeof results)[number]) => number) =>
        Math.round(results.reduce((s, r) => s + fn(r), 0) / count);

      const dims = {
        communication: avg((r) => r.communication),
        technicalKnowledge: avg((r) => r.technicalKnowledge),
        confidence: avg((r) => r.confidence),
        relevance: avg((r) => r.relevance),
      };

      const tpl = getInterviewTemplatesList().find(
        (t) => t.status === 'Published' && t.type === payload.setup.type
      );
      const weights = tpl?.weights || {
        technicalKnowledge: 25,
        communication: 25,
        confidence: 25,
        relevance: 25,
      };
      const weightSum =
        weights.technicalKnowledge + weights.communication + weights.confidence + weights.relevance || 100;
      const weightedOverall = Math.round(
        (dims.technicalKnowledge * weights.technicalKnowledge +
          dims.communication * weights.communication +
          dims.confidence * weights.confidence +
          dims.relevance * weights.relevance) /
          weightSum
      );

      const now = new Date().toISOString();
      const report: InterviewReport = {
        id: `iv-rep-${Date.now()}`,
        studentId: student.id,
        studentName: student.fullName,
        type: payload.setup.type,
        topic: payload.setup.topic,
        difficulty: payload.setup.difficulty,
        overallScore: weightedOverall,
        dimensions: dims,
        strengths: [
          'Structured written responses under timed pressure',
          `Consistent focus on ${payload.setup.topic}`,
        ],
        improvements: [
          'Explicitly cover time/space complexity and boundary cases',
          'Include a concise concrete example for behavioral and architectural prompts',
        ],
        suggestedActions: [
          `Drill intermediate and advanced ${payload.setup.topic} questions`,
          'Practice articulating trade-offs in 45–80 words',
        ],
        questionFeedback: results.map((r) => ({
          question: r.question,
          answer: r.answer,
          score: r.score,
          feedback: r.feedback,
        })),
        isSimulated: true,
        createdAt: now,
      };

      const all = getAllInterviewReports();
      const updatedAll = [report, ...all];
      storage.set(REPORTS_KEY, updatedAll);

      const studentCount = updatedAll.filter((r) => r.studentId === student.id).length;
      upsertCohortStudent(student.id, (existing) => ({
        ...(existing || {
          id: student.id,
          fullName: student.fullName,
          email: student.email,
          department: 'Computer Science',
          graduationYear: '2026',
          overallProgress: report.overallScore,
          aptitudeScore: 0,
          codingSolved: 0,
          sqlSolved: 0,
          interviewsCompleted: studentCount,
          status: 'Active',
          lastActive: now,
        }),
        interviewsCompleted: studentCount,
        lastActive: now,
      }));

      logStudentActivity({
        studentId: student.id,
        studentName: student.fullName,
        activityType: 'interview_completed',
        module: 'Mock Interview',
        description: `Completed ${report.type} Mock Interview (${report.topic}) — Score ${report.overallScore}%`,
        resourceId: report.id,
        resourceType: 'interview',
        status: report.overallScore >= 70 ? 'Completed' : 'Review Required',
        classification: report.overallScore < 65 ? 'Review Required' : 'Completed',
        metadata: { score: report.overallScore, type: report.type },
      });

      return report;
    }, { delayMs: 320 });
  },

  async getReports(): Promise<InterviewReport[]> {
    return simulateRequest(() => getStudentReports(getEffectiveStudentIdentity().id));
  },

  // Admin AI Interview Authority
  async getAdminInterviewConsole() {
    return simulateRequest(() => {
      requireAdminSession();
      return {
        templates: getInterviewTemplatesList(),
        reports: getAllInterviewReports(),
      };
    });
  },

  async upsertTemplate(
    payload: Omit<InterviewTemplateConfig, 'id' | 'updatedAt'> & { id?: string }
  ): Promise<InterviewTemplateConfig> {
    return simulateRequest(() => {
      requireAdminPermission('manage_interviews');
      const title = sanitizeText(payload.title);
      if (title.length < 3) throw new Error('Template title is required.');
      const sum =
        payload.weights.technicalKnowledge +
        payload.weights.communication +
        payload.weights.confidence +
        payload.weights.relevance;
      if (sum !== 100) {
        throw new Error(`Scoring weights must equal 100% (currently ${sum}%).`);
      }

      const list = getInterviewTemplatesList();
      const existing = payload.id ? list.find((t) => t.id === payload.id) : undefined;
      const item: InterviewTemplateConfig = {
        ...payload,
        id: existing?.id || `iv-tpl-${Date.now()}`,
        title,
        topic: sanitizeText(payload.topic) || 'General Systems',
        updatedAt: new Date().toISOString(),
      };
      const next = existing ? list.map((t) => (t.id === item.id ? item : t)) : [item, ...list];
      storage.set(STORE_KEYS.interviewTemplates, next);
      recordAdminAudit({
        action: existing ? 'Updated Interview Template' : 'Created Interview Template',
        targetType: 'interview',
        targetId: item.id,
        details: `${item.title} (${item.type}, ${item.status})`,
      });
      return item;
    });
  },

  async addSupplementaryFeedback(reportId: string, feedback: string): Promise<InterviewReport> {
    return simulateRequest(() => {
      const session = requireAdminPermission('manage_interviews');
      const cleaned = sanitizeText(feedback);
      if (cleaned.length < 6) throw new Error('Supplementary feedback must be at least 6 characters.');

      const reports = getAllInterviewReports();
      const target = reports.find((r) => r.id === reportId);
      if (!target) throw new Error('Interview report not found.');

      const now = new Date().toISOString();
      const updated: InterviewReport = {
        ...target,
        adminSupplementaryFeedback: cleaned,
        evaluatedByAdmin: session.user.fullName,
        feedbackSentAt: now,
      };
      storage.set(
        REPORTS_KEY,
        reports.map((r) => (r.id === reportId ? updated : r))
      );

      if (target.studentId) {
        const notif: CommunicationMessage = {
          id: `msg-iv-${Date.now()}`,
          senderId: session.user.id,
          senderName: session.user.fullName,
          senderRole: 'admin',
          recipientId: target.studentId,
          recipientName: target.studentName,
          type: 'feedback',
          title: `Mock Interview Review: ${target.topic}`,
          message: cleaned,
          resourceType: 'interview',
          resourceId: target.id,
          classification: 'Feedback Available',
          actionRequired: false,
          readBy: [session.user.id],
          deliveryStatus: 'Delivered',
          createdAt: now,
        };
        storage.set(STORE_KEYS.messages, [notif, ...getCommunicationMessages()]);
      }

      recordAdminAudit({
        action: 'Added Interview Supplementary Feedback',
        targetType: 'interview',
        targetId: reportId,
        details: `${target.studentName || 'Student'} — ${target.topic}`,
      });

      return updated;
    });
  },
};
