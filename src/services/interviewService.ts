import { INITIAL_INTERVIEW_REPORTS } from '@/data/mock/analytics';
import { INTERVIEW_QUESTION_BANK } from '@/data/mock/interview';
import {
  InterviewQuestionItem,
  InterviewReport,
  InterviewSetupConfig,
  InterviewType,
} from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';

const REPORTS_KEY = 'interview_reports';

function getReports(): InterviewReport[] {
  const saved = storage.get<InterviewReport[] | null>(REPORTS_KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.set(REPORTS_KEY, INITIAL_INTERVIEW_REPORTS);
  return INITIAL_INTERVIEW_REPORTS;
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
      const bank = INTERVIEW_QUESTION_BANK[setup.type] || {};
      const pool = bank[setup.topic] || Object.values(bank).flat();
      const matching = pool.filter((q) => q.difficulty === setup.difficulty);
      const others = pool.filter((q) => q.difficulty !== setup.difficulty);
      return [...matching, ...others].slice(0, setup.questionCount);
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

      const report: InterviewReport = {
        id: `iv-rep-${Date.now()}`,
        type: payload.setup.type,
        topic: payload.setup.topic,
        difficulty: payload.setup.difficulty,
        overallScore: avg((r) => r.score),
        dimensions: {
          communication: avg((r) => r.communication),
          technicalKnowledge: avg((r) => r.technicalKnowledge),
          confidence: avg((r) => r.confidence),
          relevance: avg((r) => r.relevance),
        },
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
        createdAt: new Date().toISOString(),
      };

      storage.set(REPORTS_KEY, [report, ...getReports()]);
      return report;
    }, { delayMs: 320 });
  },

  async getReports(): Promise<InterviewReport[]> {
    return simulateRequest(() => getReports());
  },
};
