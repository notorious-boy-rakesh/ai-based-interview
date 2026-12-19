import { TECHNICAL_TOPICS } from '@/data/mock/technical';
import { PublicTechnicalQuestion, TechnicalTopic } from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';
import {
  getEffectiveStudentIdentity,
  logStudentActivity,
  upsertCohortStudent,
} from './platformStore';
import {
  getQuestionBankList,
  recordQuestionAttemptStats,
  sanitizeTechnicalQuestion,
} from './questionBankService';

const TECH_PROGRESS_BY_STUDENT_KEY = 'technical_progress_v2';
const LEGACY_TECH_PROGRESS_KEY = 'technical_progress';

export interface TechnicalAnswerRecord {
  selectedIndex: number;
  selectedIndices?: number[];
  correctIndex: number;
  correctIndices: number[];
  isCorrect: boolean;
  explanation: string;
  answeredAt: string;
}

export function getStudentTechnicalProgress(studentId: string): Record<string, TechnicalAnswerRecord> {
  const byStudent = storage.get<Record<string, Record<string, TechnicalAnswerRecord>>>(
    TECH_PROGRESS_BY_STUDENT_KEY,
    {}
  );
  if (byStudent[studentId]) return byStudent[studentId];

  if (studentId === 'usr-stu-01') {
    const legacy = storage.get<Record<string, TechnicalAnswerRecord>>(LEGACY_TECH_PROGRESS_KEY, {});
    return legacy || {};
  }
  return {};
}

function saveStudentTechnicalProgress(
  studentId: string,
  progress: Record<string, TechnicalAnswerRecord>
): void {
  const byStudent = storage.get<Record<string, Record<string, TechnicalAnswerRecord>>>(
    TECH_PROGRESS_BY_STUDENT_KEY,
    {}
  );
  storage.set(TECH_PROGRESS_BY_STUDENT_KEY, { ...byStudent, [studentId]: progress });
  if (studentId === 'usr-stu-01') {
    storage.set(LEGACY_TECH_PROGRESS_KEY, progress);
  }
}

export const technicalService = {
  async getTopicsWithProgress(): Promise<TechnicalTopic[]> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const publishedBank = getQuestionBankList().filter(
        (q) => q.domain === 'technical' && q.status === 'Published'
      );
      const questions = publishedBank.map(sanitizeTechnicalQuestion);
      const progress = getStudentTechnicalProgress(student.id);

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

  async getQuestions(params: { topicId?: string; difficulty?: string; search?: string }): Promise<{
    questions: PublicTechnicalQuestion[];
    progress: Record<string, TechnicalAnswerRecord>;
  }> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      let list = getQuestionBankList()
        .filter((q) => q.domain === 'technical' && q.status === 'Published')
        .map(sanitizeTechnicalQuestion);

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
            q.topic.toLowerCase().includes(term)
        );
      }
      return {
        questions: list,
        progress: getStudentTechnicalProgress(student.id),
      };
    });
  },

  submitAnswer(questionId: string, selectedIndicesInput: number | number[]) {
    const student = getEffectiveStudentIdentity();
    const bankItem = getQuestionBankList().find((q) => q.id === questionId);
    if (!bankItem) {
      throw new Error('Question no longer exists in active bank.');
    }

    const selectedIndices = (
      Array.isArray(selectedIndicesInput) ? selectedIndicesInput : [selectedIndicesInput]
    )
      .filter((n) => Number.isInteger(n))
      .sort((a, b) => a - b);

    const correctIndices = [...bankItem.correctIndices].sort((a, b) => a - b);
    const isCorrect =
      selectedIndices.length === correctIndices.length &&
      selectedIndices.every((v, idx) => v === correctIndices[idx]);

    const prev = getStudentTechnicalProgress(student.id);
    const now = new Date().toISOString();
    const next: Record<string, TechnicalAnswerRecord> = {
      ...prev,
      [questionId]: {
        selectedIndex: selectedIndices[0] ?? 0,
        selectedIndices,
        correctIndex: correctIndices[0] ?? 0,
        correctIndices,
        isCorrect,
        explanation: bankItem.explanation,
        answeredAt: now,
      },
    };
    saveStudentTechnicalProgress(student.id, next);
    recordQuestionAttemptStats(questionId, isCorrect);

    const values = Object.values(next);
    const accuracy = values.length
      ? Math.round((values.filter((v) => v.isCorrect).length / values.length) * 100)
      : 0;
    upsertCohortStudent(student.id, (existing) => ({
      ...(existing || {
        id: student.id,
        fullName: student.fullName,
        email: student.email,
        department: 'Computer Science',
        graduationYear: '2026',
        overallProgress: accuracy,
        aptitudeScore: 0,
        codingSolved: 0,
        sqlSolved: 0,
        interviewsCompleted: 0,
        status: 'Active',
        lastActive: now,
      }),
      technicalScore: accuracy,
      lastActive: now,
    }));

    logStudentActivity({
      studentId: student.id,
      studentName: student.fullName,
      activityType: 'technical_attempted',
      module: 'Technical',
      description: `${isCorrect ? 'Solved' : 'Attempted'} ${bankItem.category} MCQ (${values.length} total answered, ${accuracy}% accuracy)`,
      resourceId: questionId,
      resourceType: 'technical',
      status: isCorrect ? 'Correct' : 'Incorrect',
      classification: accuracy < 55 ? 'Attention Required' : 'Informational Event',
      metadata: { topic: bankItem.category, isCorrect, accuracy },
    });

    return next;
  },

  recordAnswer(questionId: string, selectedIndex: number, _isCorrect?: boolean) {
    return this.submitAnswer(questionId, [selectedIndex]);
  },
};
