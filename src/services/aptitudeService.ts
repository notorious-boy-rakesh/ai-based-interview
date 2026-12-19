import { APTITUDE_TOPICS_META } from '@/data/mock/aptitude';
import { INITIAL_APTITUDE_ATTEMPTS } from '@/data/mock/analytics';
import { AptitudeAttempt, AptitudeQuestion, PublicAptitudeQuestion } from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';
import {
  getEffectiveStudentIdentity,
  getPlatformSettings,
  logStudentActivity,
  upsertCohortStudent,
} from './platformStore';
import {
  getQuestionBankList,
  recordQuestionAttemptStats,
  sanitizeAptitudeQuestion,
} from './questionBankService';

const ATTEMPTS_KEY = 'aptitude_attempts';

function normalizeAttempts(): AptitudeAttempt[] {
  const saved = storage.get<AptitudeAttempt[] | null>(ATTEMPTS_KEY, null);
  const seeded = INITIAL_APTITUDE_ATTEMPTS.map((a) => ({
    ...a,
    studentId: a.studentId || 'usr-stu-01',
    studentName: a.studentName || 'Aarav Sharma',
  }));
  if (Array.isArray(saved)) {
    return saved.map((a) => ({
      ...a,
      studentId: a.studentId || 'usr-stu-01',
      studentName: a.studentName || 'Aarav Sharma',
    }));
  }
  storage.set(ATTEMPTS_KEY, seeded);
  return seeded;
}

export function getAllAptitudeAttempts(): AptitudeAttempt[] {
  return normalizeAttempts();
}

function getStudentAttempts(studentId: string): AptitudeAttempt[] {
  return normalizeAttempts().filter((a) => a.studentId === studentId);
}

export const aptitudeService = {
  async getOverview() {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const published = getQuestionBankList()
        .filter((q) => q.domain === 'aptitude' && q.status === 'Published')
        .map(sanitizeAptitudeQuestion);
      return {
        categories: APTITUDE_TOPICS_META,
        questions: published,
        attempts: getStudentAttempts(student.id),
      };
    });
  },

  async getTestQuestions(params: {
    category?: string;
    difficulty?: string;
    limit?: number;
  }): Promise<PublicAptitudeQuestion[]> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      let list = getQuestionBankList().filter(
        (q) => q.domain === 'aptitude' && q.status === 'Published'
      );
      if (params.category && params.category !== 'All') {
        list = list.filter((q) => q.category === params.category);
      }
      if (params.difficulty && params.difficulty !== 'All') {
        const filtered = list.filter((q) => q.difficulty === params.difficulty);
        if (filtered.length > 0) list = filtered;
      }

      const selected = list.slice(0, params.limit || 5).map(sanitizeAptitudeQuestion);

      if (selected.length > 0) {
        logStudentActivity({
          studentId: student.id,
          studentName: student.fullName,
          activityType: 'aptitude_started',
          module: 'Aptitude',
          description: `Started ${params.category && params.category !== 'All' ? params.category : 'Mixed'} aptitude assessment (${selected.length} questions)`,
          resourceType: 'aptitude',
          status: 'In Progress',
          classification: 'Informational Event',
        });
      }

      return selected;
    });
  },

  async submitAttempt(payload: {
    category: string;
    difficulty: string;
    questions: Array<PublicAptitudeQuestion | AptitudeQuestion>;
    answers: Record<string, number>;
    multiAnswers?: Record<string, number[]>;
    timeTakenSeconds: number;
    autoSubmitted?: boolean;
  }): Promise<AptitudeAttempt> {
    return simulateRequest(() => {
      const student = getEffectiveStudentIdentity();
      const bank = getQuestionBankList();
      const settings = getPlatformSettings();

      let correctCount = 0;
      const review = payload.questions.map((q, idx) => {
        const bankRecord = bank.find((b) => b.id === q.id);
        const authoritativeCorrectIndices = bankRecord?.correctIndices?.length
          ? bankRecord.correctIndices
          : 'correctIndices' in q && q.correctIndices?.length
          ? q.correctIndices
          : ['correctIndex' in q ? q.correctIndex : 0];
        const authoritativeExplanation =
          bankRecord?.explanation || q.explanation || 'Reviewed solution explanation.';
        const qType = q.questionType || bankRecord?.questionType || 'single';

        const selectedIndices =
          qType === 'multi'
            ? [...new Set(payload.multiAnswers?.[q.id] || [])].sort((a, b) => a - b)
            : payload.answers[q.id] !== undefined
            ? [payload.answers[q.id]]
            : [];
        const selectedIndex = selectedIndices[0] ?? null;

        const sortedAuth = [...authoritativeCorrectIndices].sort((a, b) => a - b);
        const isCorrect =
          selectedIndices.length === sortedAuth.length &&
          selectedIndices.every((v, i) => v === sortedAuth[i]);

        if (isCorrect) correctCount += 1;
        recordQuestionAttemptStats(q.id, isCorrect);

        return {
          number: idx + 1,
          questionId: q.id,
          question: q.question,
          topic: q.topic,
          difficulty: q.difficulty,
          questionType: qType,
          options: [...q.options],
          selectedIndex,
          selectedIndices,
          correctIndex: sortedAuth[0] ?? 0,
          correctIndices: sortedAuth,
          isCorrect,
          marksEarned: isCorrect ? q.marks ?? 1 : -(q.negativeMarks ?? 0),
          explanation: authoritativeExplanation,
        };
      });

      const totalQuestions = payload.questions.length || 1;
      const score = Math.round((correctCount / totalQuestions) * 100);
      const attempt: AptitudeAttempt = {
        id: `apt-att-${Date.now()}`,
        studentId: student.id,
        studentName: student.fullName,
        category: payload.category,
        difficulty: payload.difficulty,
        totalQuestions,
        correctCount,
        score,
        timeTakenSeconds: payload.timeTakenSeconds,
        autoSubmitted: payload.autoSubmitted,
        submittedAt: new Date().toISOString(),
        review,
      };

      const all = normalizeAttempts();
      storage.set(ATTEMPTS_KEY, [attempt, ...all]);

      const studentAttempts = [attempt, ...all.filter((a) => a.studentId === student.id)];
      const avgAptitude = Math.round(
        studentAttempts.reduce((sum, a) => sum + a.score, 0) / studentAttempts.length
      );
      upsertCohortStudent(student.id, (existing) => ({
        ...(existing || {
          id: student.id,
          fullName: student.fullName,
          email: student.email,
          department: 'Computer Science',
          graduationYear: '2026',
          overallProgress: avgAptitude,
          aptitudeScore: avgAptitude,
          codingSolved: 0,
          sqlSolved: 0,
          interviewsCompleted: 0,
          status: 'Active',
          lastActive: attempt.submittedAt,
        }),
        aptitudeScore: avgAptitude,
        status: score < settings.autoFlagScoreBelow ? 'Needs Attention' : existing?.status || 'Active',
        lastActive: attempt.submittedAt,
      }));

      logStudentActivity({
        studentId: student.id,
        studentName: student.fullName,
        activityType: 'aptitude_completed',
        module: 'Aptitude',
        description: `Completed ${attempt.category} (${attempt.score}%, ${attempt.correctCount}/${attempt.totalQuestions} correct)`,
        resourceId: attempt.id,
        resourceType: 'aptitude',
        status: score < settings.autoFlagScoreBelow ? 'Below Threshold' : 'Submitted',
        classification:
          score < settings.autoFlagScoreBelow
            ? 'Attention Required'
            : score < settings.defaultPassThreshold
            ? 'Review Required'
            : 'Completed',
        metadata: {
          score: attempt.score,
          category: attempt.category,
          autoSubmitted: Boolean(attempt.autoSubmitted),
        },
      });

      return attempt;
    });
  },
};
