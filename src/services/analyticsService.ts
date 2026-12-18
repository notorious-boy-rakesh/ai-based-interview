import {
  INITIAL_APTITUDE_ATTEMPTS,
  INITIAL_CODING_SUBMISSIONS,
  INITIAL_INTERVIEW_REPORTS,
  INITIAL_MONTHLY_TREND,
  INITIAL_RESUME_REPORT,
  INITIAL_SQL_SUBMISSIONS,
  INITIAL_WEEKLY_TREND,
} from '@/data/mock/analytics';
import { AnalyticsSnapshot, AptitudeAttempt, CodingSubmission, InterviewReport, ResumeReport, SqlSubmission } from '@/types/domain';
import { storage } from '@/utils/storage';
import { simulateRequest } from './apiClient';
import { TechnicalAnswerRecord } from './technicalService';

export const analyticsService = {
  async getSnapshot(filters: { timeframe?: 'weekly' | 'monthly'; moduleFilter?: string } = {}): Promise<AnalyticsSnapshot> {
    return simulateRequest(() => {
      const aptitudeAttempts = storage.get<AptitudeAttempt[]>('aptitude_attempts', INITIAL_APTITUDE_ATTEMPTS);
      const technicalMap = storage.get<Record<string, TechnicalAnswerRecord>>('technical_progress', {});
      const codingSubmissions = storage.get<CodingSubmission[]>('coding_submissions', INITIAL_CODING_SUBMISSIONS);
      const sqlSubmissions = storage.get<SqlSubmission[]>('sql_submissions', INITIAL_SQL_SUBMISSIONS);
      const resumeReport = storage.get<ResumeReport>('resume_report', INITIAL_RESUME_REPORT);
      const interviewReports = storage.get<InterviewReport[]>('interview_reports', INITIAL_INTERVIEW_REPORTS);

      const aptitudeProgress = aptitudeAttempts.length
        ? Math.round(aptitudeAttempts.reduce((s, a) => s + a.score, 0) / aptitudeAttempts.length)
        : 65;

      const techValues = Object.values(technicalMap);
      const technicalProgress = techValues.length
        ? Math.round((techValues.filter((t) => t.isCorrect).length / techValues.length) * 100)
        : 74;

      const acceptedCoding = new Set(codingSubmissions.filter((c) => c.status === 'Accepted').map((c) => c.problemId));
      const codingProgress = Math.min(100, Math.max(40, Math.round((acceptedCoding.size / 5) * 100)));

      const acceptedSql = new Set(sqlSubmissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId));
      const sqlProgress = Math.min(100, Math.max(40, Math.round((acceptedSql.size / 4) * 100)));

      const resumeScore = resumeReport?.overallScore ?? 78;
      const interviewScore = interviewReports.length
        ? Math.round(interviewReports.reduce((s, r) => s + r.overallScore, 0) / interviewReports.length)
        : 74;

      const overallProgress = Math.round(
        (aptitudeProgress + technicalProgress + codingProgress + sqlProgress + resumeScore + interviewScore) / 6
      );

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
          { id: 'ach-4', title: 'Interview Ready', criteria: 'Complete a mock interview & resume check', unlocked: interviewReports.length >= 1 && Boolean(resumeReport) },
        ],
        recentActivities,
        history: {
          aptitudeAttempts,
          codingSubmissions,
          sqlSubmissions,
          interviewReports,
        },
      };
    });
  },
};
