import { APTITUDE_CATEGORIES, INITIAL_APTITUDE_QUESTIONS } from '@/data/aptitudeQuestions';
import { INITIAL_APTITUDE_ATTEMPTS } from '@/data/mockAnalytics';
import { storage } from '@/utils/storage';
import { simulateApiCall } from './apiClient';

const QUESTIONS_KEY = 'aptitude_questions';
const ATTEMPTS_KEY = 'aptitude_attempts';

function getQuestionsStore() {
  const saved = storage.get(QUESTIONS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(QUESTIONS_KEY, INITIAL_APTITUDE_QUESTIONS);
  return INITIAL_APTITUDE_QUESTIONS;
}

function getAttemptsStore() {
  const saved = storage.get(ATTEMPTS_KEY, null);
  if (Array.isArray(saved)) return saved;
  storage.set(ATTEMPTS_KEY, INITIAL_APTITUDE_ATTEMPTS);
  return INITIAL_APTITUDE_ATTEMPTS;
}

export const aptitudeService = {
  async getOverview() {
    return simulateApiCall(() => {
      const questions = getQuestionsStore();
      const attempts = getAttemptsStore();
      return {
        categories: APTITUDE_CATEGORIES,
        totalQuestions: questions.length,
        attempts,
      };
    }, { delayMs: 120 });
  },

  async getSessionQuestions({ category, topic, difficulty, limit = 5 }) {
    return simulateApiCall(() => {
      let list = getQuestionsStore();
      if (category && category !== 'All') {
        list = list.filter((q) => q.category === category);
      }
      if (topic && topic !== 'All') {
        list = list.filter((q) => q.topic === topic);
      }
      if (difficulty && difficulty !== 'All') {
        const filtered = list.filter((q) => q.difficulty === difficulty);
        if (filtered.length > 0) list = filtered;
      }
      return list.slice(0, limit);
    }, { delayMs: 150 });
  },

  async submitAttempt({ category, mode, difficulty, questions, answers, timeTakenSeconds, autoSubmitted = false }) {
    return simulateApiCall(() => {
      let correctCount = 0;
      const review = questions.map((q, index) => {
        const selectedIndex = answers[q.id] ?? null;
        const isCorrect = selectedIndex === q.correctIndex;
        if (isCorrect) correctCount += 1;
        return {
          number: index + 1,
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

      const totalQuestions = questions.length || 1;
      const score = Math.round((correctCount / totalQuestions) * 100);
      const attempt = {
        id: `apt-att-${Date.now()}`,
        category: category || 'Mixed Aptitude',
        mode,
        difficulty: difficulty || 'Mixed',
        totalQuestions,
        correctCount,
        score,
        timeTakenSeconds,
        autoSubmitted,
        submittedAt: new Date().toISOString(),
        review,
      };

      const existing = getAttemptsStore();
      storage.set(ATTEMPTS_KEY, [attempt, ...existing]);
      return attempt;
    }, { delayMs: 200 });
  },

  async getAttempts() {
    return simulateApiCall(() => getAttemptsStore(), { delayMs: 100 });
  },
};
