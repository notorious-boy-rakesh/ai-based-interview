import { INITIAL_RESUME_REPORT } from '@/data/mock/analytics';
import { ResumeReport } from '@/types/domain';
import { storage } from '@/utils/storage';
import { validateResumeFile } from '@/utils/validators';
import { simulateRequest } from './apiClient';

const RESUME_KEY = 'resume_report';

export const resumeService = {
  getLatestReport(): ResumeReport {
    const saved = storage.get<ResumeReport | null>(RESUME_KEY, null);
    if (saved) return saved;
    storage.set(RESUME_KEY, INITIAL_RESUME_REPORT);
    return INITIAL_RESUME_REPORT;
  },

  async analyzeResume(file: File, targetRole = 'Software Development Engineer'): Promise<ResumeReport> {
    const check = validateResumeFile(file);
    if (!check.valid) throw new Error(check.error || 'Invalid resume file.');

    return simulateRequest(() => {
      const detailedName = /final|updated|v2|senior/i.test(file.name) || file.size > 160000;
      const overallScore = detailedName ? 84 : 76;

      const report: ResumeReport = {
        id: `res-rep-${Date.now()}`,
        fileName: file.name,
        fileSize: file.size,
        targetRole,
        analyzedAt: new Date().toISOString(),
        isSimulated: true,
        overallScore,
        atsCompatibility: detailedName ? 90 : 82,
        technicalSkillsDetected: ['TypeScript', 'React', 'Python', 'SQL', 'Data Structures', 'Git'],
        softSkillsDetected: ['Analytical Problem Solving', 'Technical Writing', 'Collaboration'],
        missingKeywords: ['Docker', 'CI/CD Pipelines', 'Redis Caching', 'Observability', 'Query Tuning'],
        educationSummary: 'Undergraduate Engineering Curriculum (2026 Cohort)',
        experienceSummary: 'Academic Projects & Applied Engineering Experience',
        strengths: [
          `Good keyword alignment for ${targetRole} screening`,
          'ATS-compliant single-column PDF/DOCX structure',
          'Clear grouping of education and technical stack',
        ],
        weaknesses: [
          'Some bullets describe responsibilities instead of quantified latency or reliability gains',
          'Automated test coverage and deployment metrics could be surfaced more prominently',
        ],
        recommendations: [
          'Apply Action + Mechanism + Metric structure to top 3 project bullets.',
          'Highlight database indexing, API latency, or test pass-rate improvements.',
          'Link live project repositories or architecture documentation directly.',
        ],
        sections: [
          { name: 'Contact & Links', score: 95, status: 'Strong', feedback: 'Header links and contact details parse cleanly.' },
          { name: 'Education', score: 90, status: 'Strong', feedback: 'Institution, degree, and timeline are clearly formatted.' },
          { name: 'Technical Skills', score: detailedName ? 86 : 78, status: detailedName ? 'Strong' : 'Good', feedback: 'Categorize into Languages, Frameworks, and Data Stores.' },
          { name: 'Projects', score: detailedName ? 82 : 71, status: detailedName ? 'Good' : 'Needs Polish', feedback: 'Add before/after metrics to demonstrate engineering impact.' },
          { name: 'Experience', score: detailedName ? 80 : 68, status: detailedName ? 'Good' : 'Needs Polish', feedback: 'Begin bullets with concrete technical action verbs.' },
          { name: 'Formatting', score: 88, status: 'Strong', feedback: 'Clean visual hierarchy without ATS-blocking tables.' },
        ],
      };

      storage.set(RESUME_KEY, report);
      return report;
    }, { delayMs: 550 });
  },
};
