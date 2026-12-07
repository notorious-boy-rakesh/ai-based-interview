import { INTERVIEW_QUESTION_BANK } from '@/data/interviewQuestions';
import { INITIAL_INTERVIEW_REPORTS } from '@/data/mockAnalytics';
import { storage } from '@/utils/storage';
import { simulateApiCall } from './apiClient';

const REPORTS_KEY = 'interview_reports';

function getReportsStore() {
  const saved = storage.get(REPORTS_KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.set(REPORTS_KEY, INITIAL_INTERVIEW_REPORTS);
  return INITIAL_INTERVIEW_REPORTS;
}

/**
 * Deterministic Simulated Answer Evaluator (Frontend-Only Phase)
 * Evaluates answer depth, keyword coverage, structure, and length without claiming real LLM grading.
 */
function evaluateSimulatedAnswer(questionObj, answerText) {
  const cleaned = (answerText || '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const lower = cleaned.toLowerCase();

  const keywords = questionObj.expectedKeywords || [];
  const matchedKeywords = keywords.filter((kw) => lower.includes(kw.toLowerCase()));
  const keywordRatio = keywords.length > 0 ? matchedKeywords.length / keywords.length : 0.5;

  const lengthScore = Math.min(100, Math.round((wordCount / 38) * 100));
  const accuracy = Math.min(96, Math.max(35, Math.round(45 + keywordRatio * 50)));
  const relevance = wordCount < 6 ? 35 : Math.min(95, Math.round(55 + keywordRatio * 40));
  const communication = Math.min(94, Math.max(40, Math.round(50 + (wordCount >= 18 ? 30 : wordCount * 1.5) + (cleaned.includes('.') ? 10 : 0))));
  const completeness = Math.min(95, Math.max(30, Math.round((lengthScore * 0.55) + (accuracy * 0.45))));
  const confidence = Math.min(92, Math.max(45, Math.round((communication + relevance) / 2)));

  const score = Math.round((accuracy + relevance + communication + completeness + confidence) / 5);

  let feedback = '';
  if (wordCount < 10) {
    feedback = 'Response is too brief. Expand with concrete mechanisms, trade-offs, and a brief example.';
  } else if (score >= 80) {
    feedback = `Strong, well-structured answer covering key concepts (${matchedKeywords.slice(0, 3).join(', ') || 'core mechanics'}).`;
  } else if (score >= 65) {
    feedback = `Good foundation. Strengthen depth by explicitly addressing: ${keywords.filter((k) => !matchedKeywords.includes(k)).slice(0, 3).join(', ')}.`;
  } else {
    feedback = `Needs clearer technical detail and structure. Try organizing with definition, how it works, complexity/trade-offs, and an example.`;
  }

  return {
    score,
    dimensions: {
      technicalAccuracy: accuracy,
      relevance,
      communication,
      completeness,
      confidence,
    },
    matchedKeywords,
    feedback,
    followUp: questionObj.followUp,
  };
}

export const interviewService = {
  getConfigOptions() {
    return {
      types: Object.keys(INTERVIEW_QUESTION_BANK),
      subjectsByType: Object.fromEntries(
        Object.entries(INTERVIEW_QUESTION_BANK).map(([type, subjects]) => [
          type,
          Object.keys(subjects),
        ])
      ),
    };
  },

  async createSessionQuestions(setup) {
    return simulateApiCall(() => {
      const subjectMap = INTERVIEW_QUESTION_BANK[setup.type] || {};
      const pool = subjectMap[setup.subject] || Object.values(subjectMap).flat();
      const matchingDiff = pool.filter((q) => q.difficulty === setup.difficulty);
      const others = pool.filter((q) => q.difficulty !== setup.difficulty);
      const ordered = [...matchingDiff, ...others];
      return ordered.slice(0, Math.min(setup.questionCount, ordered.length));
    }, { delayMs: 220 });
  },

  async evaluateAnswer(questionObj, answerText) {
    return simulateApiCall(() => {
      return {
        ...evaluateSimulatedAnswer(questionObj, answerText),
        isSimulatedAi: true,
      };
    }, { delayMs: 280 });
  },

  async finalizeInterview({ setup, questions, answersMap }) {
    return simulateApiCall(() => {
      const questionResults = questions.map((q) => {
        const answer = answersMap[q.id] || '';
        const evalRes = evaluateSimulatedAnswer(q, answer);
        return {
          questionId: q.id,
          question: q.question,
          answer: answer || '(No answer submitted)',
          ...evalRes,
        };
      });

      const count = questionResults.length || 1;
      const avg = (key) =>
        Math.round(
          questionResults.reduce((sum, r) => sum + (r.dimensions?.[key] || 0), 0) / count
        );

      const dimensions = {
        technicalAccuracy: avg('technicalAccuracy'),
        relevance: avg('relevance'),
        communication: avg('communication'),
        completeness: avg('completeness'),
        confidence: avg('confidence'),
      };

      const overallScore = Math.round(
        questionResults.reduce((sum, r) => sum + r.score, 0) / count
      );

      const strengths = [];
      const weaknesses = [];
      if (dimensions.technicalAccuracy >= 75) strengths.push('Consistent conceptual accuracy across core prompts');
      else weaknesses.push('Deepen precision on core technical definitions and edge cases');

      if (dimensions.communication >= 75) strengths.push('Clear and structured written articulation');
      else weaknesses.push('Practice STAR / structured framing to improve response clarity');

      if (dimensions.completeness >= 75) strengths.push('Thorough coverage of follow-up dimensions');
      else weaknesses.push('Include complexity analysis and concrete real-world examples');

      const report = {
        id: `int-rep-${Date.now()}`,
        type: setup.type,
        subject: setup.subject,
        difficulty: setup.difficulty,
        overallScore,
        dimensions,
        strengths: strengths.length ? strengths : ['Attempted all interview prompts thoughtfully'],
        weaknesses: weaknesses.length ? weaknesses : ['Continue practicing advanced scenario follow-ups'],
        recommendedTopics: [setup.subject, 'Time & Space Trade-offs', 'Structured Behavioral Framing'],
        improvementPlan: [
          `Review ${setup.subject} fundamentals and articulate solutions aloud before typing.`,
          'Use the Situation-Task-Action-Result (STAR) structure for behavioral/project questions.',
          'Aim for 40–80 word crisp answers covering mechanism, trade-off, and edge case.',
        ],
        questionResults,
        isSimulatedAi: true,
        createdAt: new Date().toISOString(),
      };

      const existing = getReportsStore();
      storage.set(REPORTS_KEY, [report, ...existing]);
      return report;
    }, { delayMs: 400 });
  },

  async getReports() {
    return simulateApiCall(() => getReportsStore(), { delayMs: 120 });
  },

  async getReportById(reportId) {
    return simulateApiCall(() => {
      const list = getReportsStore();
      return list.find((r) => r.id === reportId) || list[0] || null;
    }, { delayMs: 100 });
  },
};
