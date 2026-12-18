import { INITIAL_TECHNICAL_QUESTIONS, TECHNICAL_TOPICS } from '@/data/mock/technical';
import { TechnicalQuestion, TechnicalTopic } from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';

const TECH_QUESTIONS_KEY = 'technical_questions';
const TECH_PROGRESS_KEY = 'technical_progress';

export interface TechnicalAnswerRecord {
  selectedIndex: number;
  isCorrect: boolean;
  answeredAt: string;
}

function getQuestions(): TechnicalQuestion[] {
  const saved = storage.get<TechnicalQuestion[] | null>(TECH_QUESTIONS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(TECH_QUESTIONS_KEY, INITIAL_TECHNICAL_QUESTIONS);
  return INITIAL_TECHNICAL_QUESTIONS;
}

export const technicalService = {
  async getTopicsWithProgress(): Promise<TechnicalTopic[]> {
    return simulateRequest(() => {
      const questions = getQuestions();
      const progress = storage.get<Record<string, TechnicalAnswerRecord>>(TECH_PROGRESS_KEY, {});
      return TECHNICAL_TOPICS.map((topic) => {
        const subset = questions.filter((q) => q.topicId === topic.id);
        const answered = subset.filter((q) => Boolean(progress[q.id]));
        const correct = answered.filter((q) => progress[q.id]?.isCorrect);
        return {
          ...topic,
          questionCount: subset.length,
          answeredCount: answered.length,
          accuracy: answered.length ? Math.round((correct.length / answered.length) * 100) : 0,
        };
      });
    });
  },

  async getQuestions(params: { topicId?: string; difficulty?: string; search?: string }) {
    return simulateRequest(() => {
      let list = getQuestions();
      if (params.topicId && params.topicId !== 'all') {
        list = list.filter((q) => q.topicId === params.topicId);
      }
      if (params.difficulty && params.difficulty !== 'All') {
        list = list.filter((q) => q.difficulty === params.difficulty);
      }
      if (params.search?.trim()) {
        const term = params.search.trim().toLowerCase();
        list = list.filter(
          (q) =>
            q.question.toLowerCase().includes(term) ||
            q.topic.toLowerCase().includes(term) ||
            q.explanation.toLowerCase().includes(term)
        );
      }
      return {
        questions: list,
        progress: storage.get<Record<string, TechnicalAnswerRecord>>(TECH_PROGRESS_KEY, {}),
      };
    });
  },

  recordAnswer(questionId: string, selectedIndex: number, isCorrect: boolean) {
    const prev = storage.get<Record<string, TechnicalAnswerRecord>>(TECH_PROGRESS_KEY, {});
    const next = {
      ...prev,
      [questionId]: { selectedIndex, isCorrect, answeredAt: new Date().toISOString() },
    };
    storage.set(TECH_PROGRESS_KEY, next);
    return next;
  },
};
