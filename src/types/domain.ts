export type UserRole = 'student' | 'admin';

export interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  role: UserRole;
  institution: string;
  department: string;
  graduationYear: string;
  targetRole: string;
  skills: string[];
  preferences: {
    dailyGoalMinutes: number;
    focusTrack: string;
    emailDigest: boolean;
    reducedEffects: boolean;
  };
  joinedAt: string;
  status: 'Active' | 'Needs Attention';
}

export interface AuthSession {
  user: UserProfile;
  token: string;
  isDemoAuth: boolean;
  rememberMe: boolean;
  authenticatedAt: string;
}

export type AptitudeCategory =
  | 'Quantitative Aptitude'
  | 'Logical Reasoning'
  | 'Verbal Ability'
  | 'Data Interpretation';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';
export type TechnicalDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AptitudeQuestion {
  id: string;
  category: AptitudeCategory;
  topic: string;
  difficulty: DifficultyLevel;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface AptitudeReviewItem {
  number: number;
  questionId: string;
  question: string;
  topic: string;
  difficulty: DifficultyLevel;
  options: string[];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

export interface AptitudeAttempt {
  id: string;
  category: string;
  difficulty: string;
  totalQuestions: number;
  correctCount: number;
  score: number;
  timeTakenSeconds: number;
  autoSubmitted?: boolean;
  submittedAt: string;
  review?: AptitudeReviewItem[];
}

export interface TechnicalTopic {
  id: string;
  name: string;
  group: string;
  summary: string;
  questionCount?: number;
  answeredCount?: number;
  accuracy?: number;
}

export interface TechnicalQuestion {
  id: string;
  topicId: string;
  topic: string;
  difficulty: TechnicalDifficulty;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface CodingLanguageOption {
  id: 'javascript' | 'python' | 'java' | 'cpp' | 'c';
  label: string;
  monacoId: string;
}

export interface CodingProblem {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  topic: string;
  acceptanceRate: string;
  description: string;
  examples: Array<{ input: string; output: string; explanation?: string }>;
  constraints: string[];
  testCases: Array<{ id: number; input: string; expected: string }>;
  starterCode: Record<string, string>;
  expectedKeywords: string[];
}

export interface CodingExecutionResult {
  status: 'Accepted' | 'Wrong Answer' | 'Compilation Error' | 'Runtime Error';
  passedCases: number;
  totalCases: number;
  runtimeMs: number;
  memoryKb: number;
  compilerOutput: string;
  isSimulated: boolean;
  caseResults: Array<{
    id: number;
    input: string;
    expected: string;
    actual: string;
    passed: boolean;
  }>;
}

export interface CodingSubmission {
  id: string;
  problemId: string;
  problemTitle: string;
  language: string;
  status: CodingExecutionResult['status'];
  passedCases: number;
  totalCases: number;
  runtimeMs: number;
  isSimulated: boolean;
  submittedAt: string;
}

export interface SqlTableSchema {
  tableName: string;
  columns: Array<{ name: string; type: string }>;
  sampleRows: Array<Record<string, string | number>>;
}

export interface SqlProblem {
  id: string;
  title: string;
  difficulty: DifficultyLevel;
  topic: string;
  description: string;
  schema: SqlTableSchema[];
  starterQuery: string;
  expectedColumns: string[];
  expectedRows: Array<Record<string, string | number>>;
  requiredClauses: string[];
}

export interface SqlExecutionResult {
  status: 'Accepted' | 'Wrong Output' | 'Syntax Error' | 'Blocked Statement';
  message: string;
  columns: string[];
  rows: Array<Record<string, string | number>>;
  matched: boolean;
  isSimulated: boolean;
}

export interface SqlSubmission {
  id: string;
  problemId: string;
  problemTitle: string;
  query: string;
  status: SqlExecutionResult['status'];
  rowsMatched: number;
  isSimulated: boolean;
  submittedAt: string;
}

export interface ResumeReport {
  id: string;
  fileName: string;
  fileSize: number;
  targetRole: string;
  analyzedAt: string;
  isSimulated: true;
  overallScore: number;
  atsCompatibility: number;
  technicalSkillsDetected: string[];
  softSkillsDetected: string[];
  missingKeywords: string[];
  educationSummary: string;
  experienceSummary: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  sections: Array<{
    name: string;
    score: number;
    status: 'Strong' | 'Good' | 'Needs Polish';
    feedback: string;
  }>;
}

export type InterviewType = 'Technical' | 'HR' | 'Resume-Based';

export interface InterviewSetupConfig {
  type: InterviewType;
  topic: string;
  difficulty: TechnicalDifficulty;
  questionCount: number;
  durationMinutes: number;
}

export interface InterviewQuestionItem {
  id: string;
  difficulty: TechnicalDifficulty;
  question: string;
  followUp: string;
  expectedKeywords: string[];
}

export interface InterviewTurn {
  id: string;
  sender: 'interviewer' | 'candidate' | 'feedback';
  text: string;
  score?: number;
  followUp?: string;
  timestamp: string;
}

export interface InterviewReport {
  id: string;
  type: InterviewType;
  topic: string;
  difficulty: TechnicalDifficulty;
  overallScore: number;
  dimensions: {
    communication: number;
    technicalKnowledge: number;
    confidence: number;
    relevance: number;
  };
  strengths: string[];
  improvements: string[];
  suggestedActions: string[];
  questionFeedback: Array<{
    question: string;
    answer: string;
    score: number;
    feedback: string;
  }>;
  isSimulated: true;
  createdAt: string;
}

export interface CohortStudentRecord {
  id: string;
  fullName: string;
  email: string;
  department: string;
  graduationYear: string;
  overallProgress: number;
  aptitudeScore: number;
  codingSolved: number;
  sqlSolved: number;
  interviewsCompleted: number;
  status: 'Active' | 'Needs Attention';
  lastActive: string;
}

export interface AnalyticsSnapshot {
  summary: {
    overallProgress: number;
    aptitudeProgress: number;
    technicalProgress: number;
    codingProgress: number;
    sqlProgress: number;
    resumeScore: number;
    interviewScore: number;
    codingSolvedCount: number;
    sqlSolvedCount: number;
    interviewsCount: number;
    practiceAnsweredCount: number;
  };
  moduleSeries: Array<{ module: string; key: string; score: number; target: number }>;
  trendSeries: Array<{ label: string; overall: number; aptitude: number; technical: number; coding: number }>;
  skillDistribution: Array<{ skill: string; value: number }>;
  recommendations: Array<{
    id: string;
    module: string;
    title: string;
    reason: string;
    priority: 'High' | 'Medium' | 'Low';
    route: string;
  }>;
  achievements: Array<{ id: string; title: string; criteria: string; unlocked: boolean }>;
  recentActivities: Array<{
    id: string;
    module: string;
    title: string;
    detail: string;
    timestamp: string;
  }>;
  history: {
    aptitudeAttempts: AptitudeAttempt[];
    codingSubmissions: CodingSubmission[];
    sqlSubmissions: SqlSubmission[];
    interviewReports: InterviewReport[];
  };
}
