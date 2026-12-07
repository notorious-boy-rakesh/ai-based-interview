import { INITIAL_TECHNICAL_QUESTIONS, TECHNICAL_TOPICS } from '@/data/technicalQuestions';
import { storage } from '@/utils/storage';
import { simulateApiCall } from './apiClient';

const TECH_QUESTIONS_KEY = 'technical_questions';
const TECH_BOOKMARKS_KEY = 'technical_bookmarks';
const TECH_PROGRESS_KEY = 'technical_progress';

function getQuestionsStore() {
  const saved = storage.get(TECH_QUESTIONS_KEY, null);
  if (Array.isArray(saved) && saved.length > 0) return saved;
  storage.set(TECH_QUESTIONS_KEY, INITIAL_TECHNICAL_QUESTIONS);
  return INITIAL_TECHNICAL_QUESTIONS;
}

export const technicalService = {
  async getTopicsSummary() {
    return simulateApiCall(() => {
      const questions = getQuestionsStore();
      const progress = storage.get(TECH_PROGRESS_KEY, {});
      const bookmarks = storage.get(TECH_BOOKMARKS_KEY, []);

      return TECHNICAL_TOPICS.map((topic) => {
        const topicQuestions = questions.filter((q) => q.topicId === topic.id);
        const answeredIds = Object.keys(progress).filter((id) =>
          topicQuestions.some((q) => q.id === id)
        );
        const correctIds = answeredIds.filter((id) => progress[id]?.isCorrect);
        return {
          ...topic,
          questionCount: topicQuestions.length,
          answeredCount: answeredIds.length,
          accuracy: answeredIds.length ? Math.round((correctIds.length / answeredIds.length) * 100) : 0,
          bookmarkedCount: topicQuestions.filter((q) => bookmarks.includes(q.id)).length,
        };
      });
    }, { delayMs: 120 });
  },

  async getQuestions({ topicId, difficulty = 'All', search = '', bookmarkedOnly = false }) {
    return simulateApiCall(() => {
      let list = getQuestionsStore();
      const bookmarks = storage.get(TECH_BOOKMARKS_KEY, []);
      if (topicId && topicId !== 'all') {
        list = list.filter((q) => q.topicId === topicId || q.topic.toLowerCase() === topicId.toLowerCase());
      }
      if (difficulty && difficulty !== 'All') {
        list = list.filter((q) => q.difficulty === difficulty);
      }
      if (search.trim()) {
        const term = search.trim().toLowerCase();
        list = list.filter(
          (q) =>
            q.question.toLowerCase().includes(term) ||
            q.topic.toLowerCase().includes(term) ||
            q.explanation.toLowerCase().includes(term)
        );
      }
      if (bookmarkedOnly) {
        list = list.filter((q) => bookmarks.includes(q.id));
      }
      return {
        questions: list,
        bookmarks,
        progress: storage.get(TECH_PROGRESS_KEY, {}),
      };
    }, { delayMs: 120 });
  },

  toggleBookmark(questionId) {
    const bookmarks = storage.get(TECH_BOOKMARKS_KEY, []);
    const exists = bookmarks.includes(questionId);
    const next = exists ? bookmarks.filter((id) => id !== questionId) : [...bookmarks, questionId];
    storage.set(TECH_BOOKMARKS_KEY, next);
    return next;
  },

  recordAnswer(questionId, selectedIndex, isCorrect) {
    const progress = storage.get(TECH_PROGRESS_KEY, {});
    const next = {
      ...progress,
      [questionId]: {
        selectedIndex,
        isCorrect,
        answeredAt: new Date().toISOString(),
      },
    };
    storage.set(TECH_PROGRESS_KEY, next);
    return next;
  },
};
