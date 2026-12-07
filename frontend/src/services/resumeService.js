import { INITIAL_RESUME_REPORT } from '@/data/mockAnalytics';
import { storage } from '@/utils/storage';
import { validateResumeFile } from '@/utils/validators';
import { simulateApiCall } from './apiClient';

const RESUME_REPORT_KEY = 'resume_report';
const RESUME_HISTORY_KEY = 'resume_history';

export const resumeService = {
  getLatestReport() {
    const saved = storage.get(RESUME_REPORT_KEY, null);
    if (saved) return saved;
    storage.set(RESUME_REPORT_KEY, INITIAL_RESUME_REPORT);
    return INITIAL_RESUME_REPORT;
  },

  getHistory() {
    const history = storage.get(RESUME_HISTORY_KEY, null);
    if (Array.isArray(history) && history.length > 0) return history;
    return [INITIAL_RESUME_REPORT];
  },

  async analyzeResume(file, targetRole = 'Software Development Engineer (SDE-1)') {
    const validation = validateResumeFile(file);
    if (!validation.valid) {
      throw new Error(validation.error);
    }

    return simulateApiCall(() => {
      const nameLower = (file.name || '').toLowerCase();
      const isSeniorOrDetailed = nameLower.includes('final') || nameLower.includes('updated') || file.size > 180000;
      const baseScore = isSeniorOrDetailed ? 84 : 74;

      const report = {
        id: `res-rep-${Date.now()}`,
        fileName: file.name,
        fileSize: file.size,
        targetRole,
        analyzedAt: new Date().toISOString(),
        isSimulatedAi: true,
        overallScore: baseScore,
        atsReadability: isSeniorOrDetailed ? 89 : 81,
        sections: [
          {
            name: 'Contact Information',
            score: 96,
            status: 'Strong',
            feedback: 'Header structure, email, and profile links meet standard ATS parsing expectations.',
          },
          {
            name: 'Education',
            score: 90,
            status: 'Strong',
            feedback: 'Degree, institution, and graduation year are clearly visible at the top/bottom.',
          },
          {
            name: 'Technical Skills',
            score: isSeniorOrDetailed ? 86 : 78,
            status: isSeniorOrDetailed ? 'Strong' : 'Good',
            feedback: `Skills align reasonably with ${targetRole}. Group core languages and frameworks separately.`,
          },
          {
            name: 'Projects',
            score: isSeniorOrDetailed ? 82 : 70,
            status: isSeniorOrDetailed ? 'Good' : 'Needs Polish',
            feedback: 'Include measurable impact metrics (latency reduction, test coverage, or user throughput) in every project.',
          },
          {
            name: 'Experience',
            score: isSeniorOrDetailed ? 80 : 66,
            status: isSeniorOrDetailed ? 'Good' : 'Needs Polish',
            feedback: 'Start bullets with strong engineering action verbs ("Architected", "Optimized", "Automated").',
          },
          {
            name: 'Certifications',
            score: 70,
            status: 'Fair',
            feedback: 'Add verifiable credential IDs or links for cloud, database, or algorithmic certifications.',
          },
          {
            name: 'Formatting',
            score: 88,
            status: 'Strong',
            feedback: 'Single-column hierarchy and standard PDF/DOCX structure detected.',
          },
        ],
        missingInformation: [
          'Quantified engineering metrics (latency, uptime, or test pass percentage) in project descriptions',
          'Explicit link to live deployment or architecture documentation',
        ],
        strengths: [
          `Good keyword alignment for ${targetRole} screening`,
          'Clean document size and ATS-compatible file format',
          'Clear separation of education, skills, and project work',
        ],
        weaknesses: [
          'Some bullets describe duties rather than measurable technical outcomes',
          'Automated testing and observability tools could be highlighted more prominently',
        ],
        suggestedImprovements: [
          'Rewrite top 3 project bullets using Action + Context + Quantified Result.',
          'Move core technical stack higher up for faster recruiter 6-second scan.',
          'Add concrete SQL/Database optimization and API security highlights.',
        ],
        suggestedSkills: ['TypeScript', 'Docker', 'PostgreSQL Indexing', 'CI/CD', 'System Design'],
        projectRecommendations: [
          'Document the system bottleneck you solved and measure before/after latency.',
          'Mention unit and end-to-end test coverage percentages for flagship builds.',
        ],
      };

      storage.set(RESUME_REPORT_KEY, report);
      const history = this.getHistory();
      storage.set(RESUME_HISTORY_KEY, [report, ...history].slice(0, 6));
      return report;
    }, { delayMs: 650 });
  },
};
