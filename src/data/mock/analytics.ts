import {
  AptitudeAttempt,
  CodingSubmission,
  InterviewReport,
  ResumeReport,
  SqlSubmission,
} from '@/types/domain';

export const INITIAL_WEEKLY_TREND = [
  { label: 'Mon', aptitude: 64, technical: 66, coding: 58, overall: 63 },
  { label: 'Tue', aptitude: 68, technical: 70, coding: 62, overall: 67 },
  { label: 'Wed', aptitude: 70, technical: 73, coding: 66, overall: 70 },
  { label: 'Thu', aptitude: 72, technical: 75, coding: 70, overall: 72 },
  { label: 'Fri', aptitude: 75, technical: 78, coding: 72, overall: 75 },
  { label: 'Sat', aptitude: 77, technical: 79, coding: 75, overall: 77 },
  { label: 'Sun', aptitude: 78, technical: 81, coding: 77, overall: 79 },
];

export const INITIAL_MONTHLY_TREND = [
  { label: 'Week 1', aptitude: 58, technical: 60, coding: 52, overall: 57 },
  { label: 'Week 2', aptitude: 65, technical: 68, coding: 60, overall: 64 },
  { label: 'Week 3', aptitude: 72, technical: 75, coding: 69, overall: 72 },
  { label: 'Week 4', aptitude: 78, technical: 81, coding: 77, overall: 79 },
];

export const INITIAL_APTITUDE_ATTEMPTS: AptitudeAttempt[] = [
  {
    id: 'apt-att-1',
    category: 'Quantitative Aptitude',
    difficulty: 'Medium',
    totalQuestions: 5,
    correctCount: 4,
    score: 80,
    timeTakenSeconds: 210,
    submittedAt: '2026-12-15T10:15:00Z',
  },
  {
    id: 'apt-att-2',
    category: 'Logical Reasoning',
    difficulty: 'Easy',
    totalQuestions: 5,
    correctCount: 3,
    score: 60,
    timeTakenSeconds: 185,
    submittedAt: '2026-12-16T15:40:00Z',
  },
];

export const INITIAL_CODING_SUBMISSIONS: CodingSubmission[] = [
  {
    id: 'code-sub-1',
    problemId: 'two-sum',
    problemTitle: 'Two Sum',
    language: 'javascript',
    status: 'Accepted',
    passedCases: 3,
    totalCases: 3,
    runtimeMs: 42,
    isSimulated: true,
    submittedAt: '2026-12-15T11:20:00Z',
  },
  {
    id: 'code-sub-2',
    problemId: 'valid-parentheses',
    problemTitle: 'Valid Parentheses',
    language: 'python',
    status: 'Accepted',
    passedCases: 3,
    totalCases: 3,
    runtimeMs: 38,
    isSimulated: true,
    submittedAt: '2026-12-16T18:10:00Z',
  },
];

export const INITIAL_SQL_SUBMISSIONS: SqlSubmission[] = [
  {
    id: 'sql-sub-1',
    problemId: 'sql-1',
    problemTitle: 'High-Performing Computer Science Candidates',
    query: `SELECT student_name, department, cgpa FROM students WHERE department = 'Computer Science' AND cgpa >= 8.5 ORDER BY cgpa DESC;`,
    status: 'Accepted',
    rowsMatched: 2,
    isSimulated: true,
    submittedAt: '2026-12-15T14:05:00Z',
  },
];

export const INITIAL_RESUME_REPORT: ResumeReport = {
  id: 'res-rep-1',
  fileName: 'Candidate_SDE_Resume.pdf',
  fileSize: 234880,
  targetRole: 'Software Development Engineer',
  analyzedAt: '2026-12-16T09:45:00Z',
  isSimulated: true,
  overallScore: 78,
  atsCompatibility: 85,
  technicalSkillsDetected: ['TypeScript', 'React', 'Python', 'SQL', 'Data Structures', 'Git'],
  softSkillsDetected: ['Technical Documentation', 'Cross-Team Collaboration', 'Ownership'],
  missingKeywords: ['Docker', 'CI/CD', 'Redis', 'Unit & E2E Testing', 'Query Indexing'],
  educationSummary: 'B.Tech in Computer Science & Engineering (Expected 2026)',
  experienceSummary: '1 Software Engineering Internship + 2 Full-Stack Academic Builds',
  strengths: [
    'Clean single-column document hierarchy parseable by standard ATS engines',
    'Strong foundational alignment with backend and full-stack engineering roles',
  ],
  weaknesses: [
    'Project bullet points describe responsibilities rather than quantified latency or scale gains',
    'Missing explicit testing and observability metrics',
  ],
  recommendations: [
    'Rewrite top project bullets using Action + Mechanism + Quantified Metric.',
    'Surface SQL optimization and test coverage numbers clearly in project summaries.',
    'Group technical skills into Languages, Frameworks, Databases, and Tooling.',
  ],
  sections: [
    { name: 'Contact & Links', score: 94, status: 'Strong', feedback: 'Email, repository, and portfolio links are clearly visible.' },
    { name: 'Education', score: 90, status: 'Strong', feedback: 'Degree, institution, and graduation year are cleanly positioned.' },
    { name: 'Technical Skills', score: 80, status: 'Good', feedback: 'Solid core stack; consider grouping by category.' },
    { name: 'Projects', score: 72, status: 'Needs Polish', feedback: 'Add measurable performance or throughput outcomes.' },
    { name: 'Experience', score: 70, status: 'Needs Polish', feedback: 'Lead every bullet with strong engineering action verbs.' },
    { name: 'Formatting', score: 86, status: 'Strong', feedback: 'Consistent spacing without multi-column parsing traps.' },
  ],
};

export const INITIAL_INTERVIEW_REPORTS: InterviewReport[] = [
  {
    id: 'iv-rep-1',
    type: 'Technical',
    topic: 'Data Structures & Algorithms',
    difficulty: 'Intermediate',
    overallScore: 79,
    dimensions: {
      communication: 76,
      technicalKnowledge: 82,
      confidence: 78,
      relevance: 80,
    },
    strengths: [
      'Accurate explanation of hash collision resolution strategies',
      'Consistent awareness of asymptotic time and space complexity',
    ],
    improvements: [
      'Walk through edge cases explicitly before finalizing answers',
      'Include load-factor resizing thresholds in hash table discussions',
    ],
    suggestedActions: [
      'Practice 2-minute concise architectural explanations',
      'Complete one Systems & Databases mock interview track',
    ],
    questionFeedback: [
      {
        question: 'Explain how a Hash Table handles collisions and compare Separate Chaining with Open Addressing.',
        answer: 'Separate chaining stores collided keys in bucket linked lists or balanced trees, while open addressing probes empty slots linearly or quadratically.',
        score: 82,
        feedback: 'Strong core comparison. Mention load factor resizing for complete depth.',
      },
    ],
    isSimulated: true,
    createdAt: '2026-12-16T17:30:00Z',
  },
];
