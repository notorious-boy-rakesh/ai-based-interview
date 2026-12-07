import {
  INITIAL_APTITUDE_ATTEMPTS,
  INITIAL_CODING_SUBMISSIONS,
  INITIAL_INTERVIEW_REPORTS,
  INITIAL_MONTHLY_PROGRESS,
  INITIAL_RESUME_REPORT,
  INITIAL_SQL_SUBMISSIONS,
  INITIAL_WEEKLY_PROGRESS,
} from '@/data/mockAnalytics';
import { storage } from '@/utils/storage';
import { simulateApiCall } from './apiClient';

/**
 * Aggregates live student activity across all 6 preparation modules
 * to dynamically compute Readiness Score, Strengths, Weaknesses,
 * Analytics series, and Rule-Based Personalized Recommendations.
 */
export const analyticsService = {
  async getStudentDashboardAndAnalytics({ timeframe = 'weekly', moduleFilter = 'all' } = {}) {
    return simulateApiCall(() => {
      const aptitudeAttempts = storage.get('aptitude_attempts', INITIAL_APTITUDE_ATTEMPTS) || [];
      const technicalProgress = storage.get('technical_progress', {}) || {};
      const codingSubmissions = storage.get('coding_submissions', INITIAL_CODING_SUBMISSIONS) || [];
      const sqlSubmissions = storage.get('sql_submissions', INITIAL_SQL_SUBMISSIONS) || [];
      const resumeReport = storage.get('resume_report', INITIAL_RESUME_REPORT) || INITIAL_RESUME_REPORT;
      const interviewReports = storage.get('interview_reports', INITIAL_INTERVIEW_REPORTS) || [];

      // Compute module scores (0-100)
      const aptitudeScore = aptitudeAttempts.length
        ? Math.round(aptitudeAttempts.reduce((acc, a) => acc + (a.score || 0), 0) / aptitudeAttempts.length)
        : 65;

      const techEntries = Object.values(technicalProgress);
      const technicalScore = techEntries.length
        ? Math.round((techEntries.filter((t) => t.isCorrect).length / techEntries.length) * 100)
        : 74;

      const acceptedCodingIds = new Set(
        codingSubmissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId)
      );
      const codingScore = codingSubmissions.length
        ? Math.min(100, Math.max(40, Math.round((acceptedCodingIds.size / 6) * 100)))
        : 55;

      const acceptedSqlIds = new Set(
        sqlSubmissions.filter((s) => s.status === 'Accepted').map((s) => s.problemId)
      );
      const sqlScore = sqlSubmissions.length
        ? Math.min(100, Math.max(40, Math.round((acceptedSqlIds.size / 6) * 100)))
        : 52;

      const resumeScore = resumeReport?.overallScore ?? 76;

      const interviewScore = interviewReports.length
        ? Math.round(interviewReports.reduce((acc, r) => acc + (r.overallScore || 0), 0) / interviewReports.length)
        : 72;

      const overallScore = Math.round(
        (aptitudeScore + technicalScore + codingScore + sqlScore + resumeScore + interviewScore) / 6
      );
      const readinessScore = Math.min(
        99,
        Math.round(
          codingScore * 0.25 +
            technicalScore * 0.2 +
            interviewScore * 0.2 +
            aptitudeScore * 0.15 +
            sqlScore * 0.1 +
            resumeScore * 0.1
        )
      );

      const moduleScores = [
        { module: 'Aptitude', key: 'aptitude', score: aptitudeScore, target: 85, route: '/student/aptitude' },
        { module: 'Technical', key: 'technical', score: technicalScore, target: 85, route: '/student/technical' },
        { module: 'Coding', key: 'coding', score: codingScore, target: 85, route: '/student/coding' },
        { module: 'SQL', key: 'sql', score: sqlScore, target: 85, route: '/student/sql' },
        { module: 'Resume', key: 'resume', score: resumeScore, target: 85, route: '/student/resume' },
        { module: 'Mock Interview', key: 'interview', score: interviewScore, target: 85, route: '/student/interview' },
      ];

      const sortedModules = [...moduleScores].sort((a, b) => b.score - a.score);
      const strengths = sortedModules.slice(0, 2).map((m) => ({
        title: `${m.module} Mastery (${m.score}%)`,
        detail: `Consistently performing well in ${m.module.toLowerCase()} assessments.`,
      }));
      const weaknesses = sortedModules.slice(-2).reverse().map((m) => ({
        title: `${m.module} Growth Opportunity (${m.score}%)`,
        detail: `Focused practice here will lift your Interview Readiness Score fastest.`,
      }));

      // Dynamic rule-based personalized recommendations
      const recommendations = [];
      if (aptitudeScore < 75) {
        recommendations.push({
          id: 'rec-apt',
          module: 'Aptitude Preparation',
          reason: `Your recent aptitude average is ${aptitudeScore}%, below the 75% placement screening benchmark.`,
          suggestedDifficulty: 'Medium',
          suggestedActivity: 'Complete a 5-question Timed Quantitative & Logical Assessment',
          priority: aptitudeScore < 65 ? 'High' : 'Medium',
          status: 'Action Recommended',
          route: '/student/aptitude',
        });
      }
      if (codingScore < 75) {
        recommendations.push({
          id: 'rec-code',
          module: 'Coding Practice',
          reason: `You have solved ${acceptedCodingIds.size} of 6 core DSA problems (${codingScore}%).`,
          suggestedDifficulty: 'Medium',
          suggestedActivity: 'Solve Maximum Subarray and Merge Intervals in the Coding Workspace',
          priority: 'High',
          status: 'In Progress',
          route: '/student/coding',
        });
      }
      if (sqlScore < 75) {
        recommendations.push({
          id: 'rec-sql',
          module: 'SQL Practice',
          reason: `SQL completion stands at ${sqlScore}% (${acceptedSqlIds.size} accepted queries).`,
          suggestedDifficulty: 'Medium',
          suggestedActivity: 'Practice JOINS and HAVING clauses in the SQL Sandbox',
          priority: 'Medium',
          status: 'Pending',
          route: '/student/sql',
        });
      }
      if (technicalScore < 80) {
        recommendations.push({
          id: 'rec-tech',
          module: 'Technical Interview Prep',
          reason: `Topic accuracy is ${technicalScore}%. Core CS fundamentals are heavily tested in interviews.`,
          suggestedDifficulty: 'Intermediate',
          suggestedActivity: 'Review DBMS Indexing, OS Deadlocks, and Data Structures Q&A',
          priority: 'Medium',
          status: 'Pending',
          route: '/student/technical',
        });
      }
      const latestInterview = interviewReports[0];
      if (!latestInterview || (latestInterview.dimensions?.communication ?? 80) < 78 || interviewScore < 80) {
        recommendations.push({
          id: 'rec-int',
          module: 'AI Mock Interview',
          reason: latestInterview
            ? `Communication score (${latestInterview.dimensions?.communication ?? interviewScore}%) can be sharpened with structured practice.`
            : 'Complete a mock interview to unlock communication & technical depth metrics.',
          suggestedDifficulty: 'Intermediate',
          suggestedActivity: 'Run a 4-question HR or Technical Mock Interview session',
          priority: 'High',
          status: 'Recommended Next',
          route: '/student/interview',
        });
      }
      if (resumeScore < 82) {
        recommendations.push({
          id: 'rec-res',
          module: 'AI Resume Analyzer',
          reason: `Current ATS resume score is ${resumeScore}/100. Adding quantified metrics can push it past 85+.`,
          suggestedDifficulty: 'Polish',
          suggestedActivity: 'Review project impact suggestions and upload an updated PDF/DOCX',
          priority: 'Low',
          status: 'Ready for Review',
          route: '/student/resume',
        });
      }

      if (recommendations.length === 0) {
        recommendations.push({
          id: 'rec-stretch',
          module: 'Advanced Mock Interview',
          reason: 'All core modules exceed 80%. Maintain momentum with advanced system design interviews.',
          suggestedDifficulty: 'Advanced',
          suggestedActivity: 'Attempt an Advanced Technical Mock Interview',
          priority: 'Low',
          status: 'Stretch Goal',
          route: '/student/interview',
        });
      }

      // Build unified recent activity feed
      const recentActivity = [
        ...aptitudeAttempts.slice(0, 3).map((a) => ({
          id: a.id,
          module: 'Aptitude',
          title: `${a.category} (${a.mode})`,
          meta: `${a.correctCount}/${a.totalQuestions} correct • ${a.score}%`,
          timestamp: a.submittedAt,
        })),
        ...codingSubmissions.slice(0, 3).map((c) => ({
          id: c.id,
          module: 'Coding',
          title: `${c.problemTitle} (${c.language})`,
          meta: `${c.status} • ${c.passedCases}/${c.totalCases} cases`,
          timestamp: c.submittedAt,
        })),
        ...sqlSubmissions.slice(0, 2).map((s) => ({
          id: s.id,
          module: 'SQL',
          title: s.problemTitle,
          meta: `${s.status}`,
          timestamp: s.submittedAt,
        })),
        ...interviewReports.slice(0, 2).map((i) => ({
          id: i.id,
          module: 'Mock Interview',
          title: `${i.type}: ${i.subject}`,
          meta: `Score: ${i.overallScore}%`,
          timestamp: i.createdAt,
        })),
      ]
        .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp))
        .slice(0, 8);

      const baseSeries = timeframe === 'monthly' ? INITIAL_MONTHLY_PROGRESS : INITIAL_WEEKLY_PROGRESS;
      const progressSeries = baseSeries.map((point, idx) =>
        idx === baseSeries.length - 1
          ? {
              ...point,
              aptitude: aptitudeScore,
              technical: technicalScore,
              coding: codingScore,
              overall: overallScore,
            }
          : point
      );

      const filteredModuleScores =
        moduleFilter === 'all'
          ? moduleScores
          : moduleScores.filter((m) => m.key === moduleFilter);

      const radarData = [
        { skill: 'Quantitative', value: aptitudeScore },
        { skill: 'CS Core', value: technicalScore },
        { skill: 'Algorithms', value: codingScore },
        { skill: 'SQL', value: sqlScore },
        { skill: 'Communication', value: interviewScore },
        { skill: 'ATS Profile', value: resumeScore },
      ];

      const completionDistribution = [
        { name: 'Aptitude', value: aptitudeAttempts.length },
        { name: 'Coding', value: codingSubmissions.length },
        { name: 'SQL', value: sqlSubmissions.length },
        { name: 'Tech Q&A', value: Math.max(1, techEntries.length) },
        { name: 'Interviews', value: interviewReports.length },
      ];

      const totalPracticeQuestions =
        aptitudeAttempts.reduce((sum, a) => sum + (a.totalQuestions || 0), 0) + techEntries.length;

      return {
        summary: {
          overallScore,
          readinessScore,
          totalPracticeQuestions,
          codingSolved: acceptedCodingIds.size,
          sqlSolved: acceptedSqlIds.size,
          mockInterviewsCompleted: interviewReports.length,
          resumeScore,
        },
        moduleScores: filteredModuleScores,
        allModuleScores: moduleScores,
        strengths,
        weaknesses,
        recommendations,
        recentActivity,
        progressSeries,
        radarData,
        completionDistribution,
        history: {
          aptitudeAttempts,
          codingSubmissions,
          sqlSubmissions,
          interviewReports,
        },
      };
    }, { delayMs: 140 });
  },
};
