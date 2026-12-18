import { APTITUDE_TOPICS_META, INITIAL_APTITUDE_QUESTIONS } from '@/data/mock/aptitude';
import { INITIAL_APTITUDE_ATTEMPTS } from '@/data/mock/analytics';
import { AptitudeAttempt, AptitudeQuestion } from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';

const QUESTIONS_KEY = 'aptitude_questions';
const ATTEMPTS_KEY = 'aptitude_attempts';

function getQuestions(): AptitudeQuestion[] {
  const saved = storage.get<AptitudeQuestion[] | null>(QUESTIONS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(QUESTIONS_KEY, INITIAL_APTITUDE_QUESTIONS);
  return INITIAL_APTITUDE_QUESTIONS;
}

function getAttempts(): AptitudeAttempt[] {
  const saved = storage.get<AptitudeAttempt[] | null>(ATTEMPTS_KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.set(ATTEMPTS_KEY, INITIAL_APTITUDE_ATTEMPTS);
  return INITIAL_APTITUDE_ATTEMPTS;
}

export const aptitudeService = {
  async getOverview() {
    return simulateRequest(() => ({
      categories: APTITUDE_TOPICS_META,
      questions: getQuestions(),
      attempts: getAttempts(),
    }));
  },

  async getTestQuestions(params: {
    category?: string;
    difficulty?: string;
    limit?: number;
  }): Promise<AptitudeQuestion[]> {
    return simulateRequest(() => {
      let list = getQuestions();
      if (params.category && params.category !== 'All') {
        list = list.filter((q) => q.category === params.category);
      }
      if (params.difficulty && params.difficulty !== 'All') {
        const filtered = list.filter((q) => q.difficulty === params.difficulty);
        if (filtered.length > 0) list = filtered;
      }
      return list.slice(0, params.limit || 5);
    });
  },

  async submitAttempt(payload: {
    category: string;
    difficulty: string;
    questions: AptitudeQuestion[];
    answers: Record<string, number>;
    timeTakenSeconds: number;
    autoSubmitted?: boolean;
  }): Promise<AptitudeAttempt> {
    return simulateRequest(() => {
      let correctCount = 0;
      const review = payload.questions.map((q, idx) => {
        const selectedIndex = payload.answers[q.id] ?? null;
        const isCorrect = selectedIndex === q.correctIndex;
        if (isCorrect) correctCount += 1;
        return {
          number: idx + 1,
          questionId: q.id,
          question: q.question,
          topic: q.topic,
          difficulty: q.difficulty,
          options: q.options,
          selectedIndex,
          correctIndex: q.correctIndex,
          isCorrect,
          explanation: q.explanation,
        };
      });

      const totalQuestions = payload.questions.length || 1;
      const attempt: AptitudeAttempt = {
        id: `apt-att-${Date.now()}`,
        category: payload.category,
        difficulty: payload.difficulty,
        totalQuestions,
        correctCount,
        score: Math.round((correctCount / totalQuestions) * 100),
        timeTakenSeconds: payload.timeTakenSeconds,
        autoSubmitted: payload.autoSubmitted,
        submittedAt: new Date().toISOString(),
        review,
      };

      storage.set(ATTEMPTS_KEY, [attempt, ...getAttempts()]);
      return attempt;
    });
  },
};
