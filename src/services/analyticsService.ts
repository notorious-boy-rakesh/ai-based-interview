import { INITIAL_MONTHLY_TREND, INITIAL_WEEKLY_TREND } from '@/data/mock/analytics';
import { AnalyticsSnapshot } from '@/types/domain';
import { simulateRequest } from './apiClient';
import { getAllAptitudeAttempts } from './aptitudeService';
import { getAllCodingSubmissions } from './codingService';
import { getAllInterviewReports } from './interviewService';
import { getEffectiveStudentIdentity, getResumeVersions, upsertCohortStudent } from './platformStore';
import { getAllSqlSubmissions } from './sqlService';
import { getStudentTechnicalProgress } from './technicalService';

export function buildStudentAnalyticsSnapshot(
  studentId: string,
  filters: { timeframe?: 'weekly' | 'monthly'; moduleFilter?: string } = {}
): AnalyticsSnapshot {
  const aptitudeAttempts = getAllAptitudeAttempts().filter((a) => a.studentId === studentId);
  const technicalMap = getStudentTechnicalProgress(studentId);
  const codingSubmissions = getAllCodingSubmissions().filter((c) => c.studentId === studentId);
  const sqlSubmissions = getAllSqlSubmissions().filter((s) => s.studentId === studentId);
  const resumeVersions = getResumeVersions().filter((r) => r.studentId === studentId);
  const activeResume = resumeVersions.find((r) => r.isActive) || resumeVersions[0] || null;
  const interviewReports = getAllInterviewReports().filter((i) => i.studentId === studentId);

  const aptitudeProgress = aptitudeAttempts.length
    ? Math.round(aptitudeAttempts.reduce((s, a) => s + a.score, 0) / aptitudeAttempts.length)
    : 0;

  const techValues = Object.values(technicalMap);
  const technicalProgress = techValues.length
    ? Math.round((techValues.filter((t) => t.isCorrect).length / techValues.length) * 100)
    : studentId === 'usr-stu-01'
    ? 74
    : 0;

  const acceptedCoding = new Set(
    codingSubmissions.filter((c) => c.status === 'Accepted').map((c) => c.problemId)
  );
  const codingProgress = codingSubmissions.length
    ? Math.min(100, Math.round((acceptedCoding.size / 5) * 100))
    : 0;

  const acceptedSql = new Set(
    sqlSubmissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId)
  );
  const sqlProgress = sqlSubmissions.length
    ? Math.min(100, Math.round((acceptedSql.size / 4) * 100))
    : 0;

  const resumeScore = activeResume?.report?.overallScore ?? 0;
  const interviewScore = interviewReports.length
    ? Math.round(interviewReports.reduce((s, r) => s + r.overallScore, 0) / interviewReports.length)
    : 0;

  const overallProgress = Math.round(
    (aptitudeProgress + technicalProgress + codingProgress + sqlProgress + resumeScore + interviewScore) / 6
  );

  // Synchronize overall progress with cohort student record
  const currentActive = getEffectiveStudentIdentity();
  if (currentActive.id === studentId) {
    upsertCohortStudent(studentId, (existing) =>
      existing
        ? {
            ...existing,
            overallProgress,
            aptitudeScore: aptitudeProgress,
            technicalScore: technicalProgress,
            codingSolved: acceptedCoding.size,
            sqlSolved: acceptedSql.size,
            interviewsCompleted: interviewReports.length,
            resumeScore,
          }
        : {
            id: studentId,
            fullName: currentActive.fullName,
            email: currentActive.email,
            department: 'Computer Science',
            graduationYear: '2026',
            overallProgress,
            aptitudeScore: aptitudeProgress,
            technicalScore: technicalProgress,
            codingSolved: acceptedCoding.size,
            sqlSolved: acceptedSql.size,
            interviewsCompleted: interviewReports.length,
            resumeScore,
            status: 'Active',
            lastActive: new Date().toISOString(),
          }
    );
  }

  const allModuleSeries = [
    { module: 'Aptitude', key: 'aptitude', score: aptitudeProgress, target: 85 },
    { module: 'Technical', key: 'technical', score: technicalProgress, target: 85 },
    { module: 'Coding', key: 'coding', score: codingProgress, target: 85 },
    { module: 'SQL', key: 'sql', score: sqlProgress, target: 85 },
    { module: 'Resume', key: 'resume', score: resumeScore, target: 85 },
    { module: 'Interview', key: 'interview', score: interviewScore, target: 85 },
  ];

  const moduleSeries =
    filters.moduleFilter && filters.moduleFilter !== 'all'
      ? allModuleSeries.filter((m) => m.key === filters.moduleFilter)
      : allModuleSeries;

  const baseTrend = filters.timeframe === 'monthly' ? INITIAL_MONTHLY_TREND : INITIAL_WEEKLY_TREND;
  const trendSeries = baseTrend.map((pt, i) =>
    i === baseTrend.length - 1
      ? { ...pt, aptitude: aptitudeProgress, technical: technicalProgress, coding: codingProgress, overall: overallProgress }
      : pt
  );

  const recommendations: AnalyticsSnapshot['recommendations'] = [];
  if (aptitudeProgress < 75) {
    recommendations.push({
      id: 'rec-apt',
      module: 'Aptitude',
      title: 'Raise Timed Quantitative & Logical Accuracy',
      reason: `Current average is ${aptitudeProgress}% (target 75%+).`,
      priority: 'High',
      route: '/aptitude',
    });
  }
  if (codingProgress < 80) {
    recommendations.push({
      id: 'rec-code',
      module: 'Coding',
      title: 'Solve Dynamic Programming & Interval Problems',
      reason: `${acceptedCoding.size} of 5 core coding challenges accepted.`,
      priority: 'High',
      route: '/coding',
    });
  }
  if (sqlProgress < 80) {
    recommendations.push({
      id: 'rec-sql',
      module: 'SQL',
      title: 'Practice Relational Joins & Subqueries',
      reason: `${acceptedSql.size} of 4 SQL problems verified.`,
      priority: 'Medium',
      route: '/sql',
    });
  }
  if (interviewScore < 82) {
    recommendations.push({
      id: 'rec-iv',
      module: 'Mock Interview',
      title: 'Run a Timed Systems & Behavioral Interview',
      reason: `Mock interview score is ${interviewScore}% — sharpen structured explanations.`,
      priority: 'Medium',
      route: '/interview/setup',
    });
  }
  if (resumeScore < 75) {
    recommendations.push({
      id: 'rec-res',
      module: 'Resume',
      title: 'Upload & Review Your ATS Resume',
      reason: activeResume
        ? `Current resume score is ${resumeScore}/100.`
        : 'No resume version uploaded yet for administrator review.',
      priority: 'High',
      route: '/resume',
    });
  }
  if (recommendations.length === 0) {
    recommendations.push({
      id: 'rec-adv',
      module: 'Resume & Interview',
      title: 'Refine Resume Impact Metrics & Advanced Drills',
      reason: 'All core tracks exceed 80%. Focus on polish and advanced edge cases.',
      priority: 'Low',
      route: '/resume',
    });
  }

  const recentActivities = [
    ...aptitudeAttempts.slice(0, 3).map((a) => ({
      id: a.id,
      module: 'Aptitude',
      title: `${a.category} Test`,
      detail: `${a.correctCount}/${a.totalQuestions} correct (${a.score}%)`,
      timestamp: a.submittedAt,
    })),
    ...codingSubmissions.slice(0, 3).map((c) => ({
      id: c.id,
      module: 'Coding',
      title: `${c.problemTitle} (${c.language})`,
      detail: `${c.status} • ${c.passedCases}/${c.totalCases} cases`,
      timestamp: c.submittedAt,
    })),
    ...sqlSubmissions.slice(0, 2).map((s) => ({
      id: s.id,
      module: 'SQL',
      title: s.problemTitle,
      detail: s.status,
      timestamp: s.submittedAt,
    })),
    ...interviewReports.slice(0, 2).map((r) => ({
      id: r.id,
      module: 'Interview',
      title: `${r.type}: ${r.topic}`,
      detail: `Score ${r.overallScore}%`,
      timestamp: r.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
    .slice(0, 7);

  return {
    summary: {
      overallProgress,
      aptitudeProgress,
      technicalProgress,
      codingProgress,
      sqlProgress,
      resumeScore,
      interviewScore,
      codingSolvedCount: acceptedCoding.size,
      sqlSolvedCount: acceptedSql.size,
      interviewsCount: interviewReports.length,
      practiceAnsweredCount:
        aptitudeAttempts.reduce((sum, a) => sum + a.totalQuestions, 0) + techValues.length,
    },
    moduleSeries,
    trendSeries,
    skillDistribution: [
      { skill: 'Quantitative', value: aptitudeProgress },
      { skill: 'CS Theory', value: technicalProgress },
      { skill: 'Algorithms', value: codingProgress },
      { skill: 'SQL', value: sqlProgress },
      { skill: 'Communication', value: interviewScore },
      { skill: 'ATS Resume', value: resumeScore },
    ],
    recommendations,
    achievements: [
      { id: 'ach-1', title: 'First Aptitude Benchmark', criteria: 'Complete at least 1 timed test', unlocked: aptitudeAttempts.length >= 1 },
      { id: 'ach-2', title: 'Algorithmic Solver', criteria: 'Accept 2+ coding challenges', unlocked: acceptedCoding.size >= 2 },
      { id: 'ach-3', title: 'Schema Navigator', criteria: 'Accept 1+ SQL query', unlocked: acceptedSql.size >= 1 },
      { id: 'ach-4', title: 'Interview Ready', criteria: 'Complete a mock interview & resume check', unlocked: interviewReports.length >= 1 && Boolean(activeResume) },
    ],
    recentActivities,
    history: {
      aptitudeAttempts,
      codingSubmissions,
      sqlSubmissions,
      interviewReports,
    },
  };
}

export const analyticsService = {
  async getSnapshot(
    filters: { timeframe?: 'weekly' | 'monthly'; moduleFilter?: string; studentId?: string } = {}
  ): Promise<AnalyticsSnapshot> {
    return simulateRequest(() => {
      const targetId = filters.studentId || getEffectiveStudentIdentity().id;
      return buildStudentAnalyticsSnapshot(targetId, filters);
    });
  },
};
