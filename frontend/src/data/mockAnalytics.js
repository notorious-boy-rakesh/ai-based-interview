export const INITIAL_WEEKLY_PROGRESS = [
  { label: 'Mon', aptitude: 64, technical: 68, coding: 58, overall: 63 },
  { label: 'Tue', aptitude: 68, technical: 70, coding: 62, overall: 67 },
  { label: 'Wed', aptitude: 70, technical: 73, coding: 66, overall: 70 },
  { label: 'Thu', aptitude: 72, technical: 75, coding: 70, overall: 72 },
  { label: 'Fri', aptitude: 75, technical: 77, coding: 72, overall: 75 },
  { label: 'Sat', aptitude: 76, technical: 79, coding: 75, overall: 77 },
  { label: 'Sun', aptitude: 78, technical: 81, coding: 77, overall: 79 },
];

export const INITIAL_MONTHLY_PROGRESS = [
  { label: 'Week 1', aptitude: 58, technical: 60, coding: 52, overall: 57 },
  { label: 'Week 2', aptitude: 65, technical: 68, coding: 60, overall: 64 },
  { label: 'Week 3', aptitude: 71, technical: 74, coding: 69, overall: 71 },
  { label: 'Week 4', aptitude: 78, technical: 81, coding: 77, overall: 79 },
];

export const INITIAL_APTITUDE_ATTEMPTS = [
  {
    id: 'apt-att-1',
    category: 'Quantitative Aptitude',
    mode: 'Timed Assessment',
    difficulty: 'Medium',
    totalQuestions: 5,
    correctCount: 4,
    score: 80,
    timeTakenSeconds: 215,
    submittedAt: '2026-12-03T10:15:00Z',
  },
  {
    id: 'apt-att-2',
    category: 'Logical Reasoning',
    mode: 'Practice',
    difficulty: 'Easy',
    totalQuestions: 5,
    correctCount: 3,
    score: 60,
    timeTakenSeconds: 190,
    submittedAt: '2026-12-05T15:40:00Z',
  },
];

export const INITIAL_CODING_SUBMISSIONS = [
  {
    id: 'code-sub-1',
    problemId: 'two-sum',
    problemTitle: 'Two Sum',
    language: 'javascript',
    status: 'Accepted',
    passedCases: 3,
    totalCases: 3,
    runtimeMs: 54,
    submittedAt: '2026-12-04T11:20:00Z',
  },
  {
    id: 'code-sub-2',
    problemId: 'valid-parentheses',
    problemTitle: 'Valid Parentheses',
    language: 'python',
    status: 'Accepted',
    passedCases: 3,
    totalCases: 3,
    runtimeMs: 41,
    submittedAt: '2026-12-05T18:10:00Z',
  },
];

export const INITIAL_SQL_SUBMISSIONS = [
  {
    id: 'sql-sub-1',
    problemId: 'sql-1',
    problemTitle: 'Active High-Score Students',
    status: 'Accepted',
    rowsMatched: 2,
    submittedAt: '2026-12-04T14:05:00Z',
  },
];

export const INITIAL_INTERVIEW_REPORTS = [
  {
    id: 'int-rep-1',
    type: 'Technical',
    subject: 'Data Structures & Algorithms',
    difficulty: 'Intermediate',
    overallScore: 78,
    dimensions: {
      technicalAccuracy: 80,
      relevance: 82,
      communication: 74,
      completeness: 76,
      confidence: 78,
    },
    strengths: ['Clear explanation of hash collisions', 'Good complexity awareness'],
    weaknesses: ['Elaborate more on edge-case space optimizations'],
    recommendedTopics: ['Graph Shortest Paths', 'System Caching Trade-offs'],
    questionResults: [
      {
        question: 'Explain how a Hash Table handles collisions and compare Separate Chaining with Open Addressing.',
        answer: 'Hash tables handle collisions using separate chaining with linked lists or trees per bucket, or open addressing via linear/quadratic probing.',
        score: 82,
        feedback: 'Solid coverage of both collision strategies. Mention load factor resizing thresholds next time.',
        followUp: 'What happens to lookup time complexity as load factor approaches 1.0?',
      },
      {
        question: 'How would you detect a cycle in a singly linked list in O(1) extra space?',
        answer: 'Use Floyd tortoise and hare slow/fast pointers; if they meet, a cycle exists.',
        score: 74,
        feedback: 'Accurate core idea. Remember to explain resetting one pointer to head to locate the cycle start.',
        followUp: 'Why does resetting one pointer to head after meeting guarantee finding the entry node?',
      },
    ],
    createdAt: '2026-12-05T17:30:00Z',
  },
];

export const INITIAL_RESUME_REPORT = {
  id: 'res-rep-1',
  fileName: 'Aarav_Sharma_SDE_Resume.pdf',
  fileSize: 248320,
  analyzedAt: '2026-12-04T09:45:00Z',
  overallScore: 76,
  atsReadability: 84,
  sections: [
    { name: 'Contact Information', score: 95, status: 'Strong', feedback: 'Email, phone, GitHub, and LinkedIn links are clearly formatted.' },
    { name: 'Education', score: 90, status: 'Strong', feedback: 'Degree, institution, graduation year, and CGPA are clearly stated.' },
    { name: 'Technical Skills', score: 80, status: 'Good', feedback: 'Core languages and frameworks listed; group into Languages, Frameworks, Databases for faster ATS scanning.' },
    { name: 'Projects', score: 72, status: 'Needs Polish', feedback: 'Good technical stack, but bullet points lack quantified latency, scale, or user impact metrics.' },
    { name: 'Experience', score: 68, status: 'Needs Polish', feedback: 'Internship responsibilities should lead with strong action verbs and measurable outcomes.' },
    { name: 'Certifications', score: 65, status: 'Fair', feedback: 'Add cloud or SQL/DSA verification credentials if completed.' },
    { name: 'Formatting', score: 85, status: 'Strong', feedback: 'Clean single-column layout with consistent section hierarchy.' },
  ],
  missingInformation: [
    'Quantified impact metrics (e.g., "Reduced API response latency by 35%") in project bullets',
    'Direct live demo or architecture diagram links for top 2 projects',
  ],
  strengths: [
    'Clean ATS-friendly single-column typography without tables or graphics',
    'Relevant full-stack and SQL project alignment for SDE-1 roles',
    'Strong academic foundation and clear graduation timeline',
  ],
  weaknesses: [
    'Passive phrasing in internship bullets ("Worked on..." instead of "Engineered...")',
    'Missing testing/CI/CD keywords such as Vitest, Playwright, or Docker',
  ],
  suggestedImprovements: [
    'Rewrite project bullets using the Google XYZ formula: Accomplished [X] as measured by [Y], by doing [Z].',
    'Group Technical Skills into concise categories: Languages, Frontend, Backend, Databases, Tooling.',
    'Add 1-2 measurable performance or reliability achievements per project.',
  ],
  suggestedSkills: ['TypeScript', 'Docker', 'Redis', 'Unit & E2E Testing', 'System Design'],
  projectRecommendations: [
    'Add user scale, test coverage, or API throughput numbers to your primary full-stack project.',
    'Highlight database indexing or query optimization work in your SQL-backed application.',
  ],
};
