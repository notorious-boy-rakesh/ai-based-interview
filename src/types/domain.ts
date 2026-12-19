import type { AdminPermission, AdminSubRole } from '@/utils/permissions';

export type UserRole = 'student' | 'admin';
export type AccountStatus = 'Active' | 'Needs Attention' | 'Inactive' | 'Suspended';

export interface UserProfile {
  id: string;
  studentCode?: string;
  fullName: string;
  email: string;
  role: UserRole;
  adminRole?: AdminSubRole;
  permissions?: AdminPermission[];
  institution: string;
  department: string;
  graduationYear: string;
  batchId?: string;
  groupIds?: string[];
  targetRole: string;
  skills: string[];
  preferences: {
    dailyGoalMinutes: number;
    focusTrack: string;
    emailDigest: boolean;
    reducedEffects: boolean;
  };
  joinedAt: string;
  lastLoginAt?: string;
  status: AccountStatus;
  suspendedReason?: string;
  isDeleted?: boolean;
  deletedAt?: string;
}

export interface AuthSession {
  user: UserProfile;
  token: string;
  isDemoAuth: boolean;
  rememberMe: boolean;
  authenticatedAt: string;
  expiresAt?: string;
}

export type QuestionPublicationStatus = 'Published' | 'Draft' | 'Archived';
export type QuestionType = 'single' | 'multi';
export type QuestionDomain = 'aptitude' | 'technical';

export type AptitudeCategory =
  | 'Quantitative Aptitude'
  | 'Logical Reasoning'
  | 'Verbal Ability'
  | 'Data Interpretation';

export type DifficultyLevel = 'Easy' | 'Medium' | 'Hard';
export type TechnicalDifficulty = 'Beginner' | 'Intermediate' | 'Advanced';

export interface AptitudeQuestion {
  id: string;
  title?: string;
  category: AptitudeCategory;
  topic: string;
  difficulty: DifficultyLevel;
  questionType?: QuestionType;
  question: string;
  options: string[];
  correctIndex: number;
  correctIndices?: number[];
  explanation: string;
  marks?: number;
  negativeMarks?: number;
  tags?: string[];
  status?: QuestionPublicationStatus;
  version?: number;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicAptitudeQuestion extends Omit<AptitudeQuestion, 'correctIndex' | 'correctIndices'> {
  questionType: QuestionType;
  marks: number;
  negativeMarks: number;
}

export interface AptitudeReviewItem {
  number: number;
  questionId: string;
  question: string;
  topic: string;
  difficulty: DifficultyLevel;
  questionType?: QuestionType;
  options: string[];
  selectedIndex: number | null;
  selectedIndices?: number[];
  correctIndex: number;
  correctIndices?: number[];
  isCorrect: boolean;
  marksEarned?: number;
  explanation: string;
}

export interface AptitudeAttempt {
  id: string;
  studentId?: string;
  studentName?: string;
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
  title?: string;
  topicId: string;
  topic: string;
  difficulty: TechnicalDifficulty;
  questionType?: QuestionType;
  question: string;
  options: string[];
  correctIndex: number;
  correctIndices?: number[];
  explanation: string;
  marks?: number;
  negativeMarks?: number;
  tags?: string[];
  status?: QuestionPublicationStatus;
  version?: number;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PublicTechnicalQuestion extends Omit<TechnicalQuestion, 'correctIndex' | 'correctIndices'> {
  questionType: QuestionType;
  marks: number;
  negativeMarks: number;
}

export interface BankQuestion {
  id: string;
  domain: QuestionDomain;
  title: string;
  question: string;
  category: string;
  topicId?: string;
  topic: string;
  difficulty: DifficultyLevel | TechnicalDifficulty;
  questionType: QuestionType;
  options: string[];
  correctIndices: number[];
  explanation: string;
  marks: number;
  negativeMarks: number;
  tags: string[];
  status: QuestionPublicationStatus;
  version: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionUsageStats {
  questionId: string;
  attempts: number;
  correctCount: number;
  incorrectCount: number;
  correctRate: number;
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
  hiddenTestCases?: Array<{ id: number; input: string; expected: string }>;
  allowedLanguages?: string[];
  timeLimitMs?: number;
  memoryLimitMb?: number;
  marks?: number;
  status?: QuestionPublicationStatus;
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
  studentId?: string;
  studentName?: string;
  problemId: string;
  problemTitle: string;
  language: string;
  codeSnippet?: string;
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
  marks?: number;
  status?: QuestionPublicationStatus;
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
  studentId?: string;
  studentName?: string;
  problemId: string;
  problemTitle: string;
  query: string;
  status: SqlExecutionResult['status'];
  rowsMatched: number;
  isSimulated: boolean;
  submittedAt: string;
}

export type ResumeReviewStatus =
  | 'Newly Submitted'
  | 'Under Review'
  | 'Reviewed'
  | 'Feedback Sent'
  | 'Revision Requested';

export interface ResumeFeedback {
  id: string;
  studentId: string;
  resumeId: string;
  resumeVersion: number;
  adminId: string;
  adminName: string;
  overallFeedback: string;
  strengths: string[];
  improvements: string[];
  suggestions: string[];
  status: ResumeReviewStatus;
  createdAt: string;
}

export interface ResumeVersionRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentEmail: string;
  version: number;
  fileName: string;
  fileSize: number;
  mimeType: string;
  previewDataUrl?: string;
  targetRole: string;
  uploadedAt: string;
  isActive: boolean;
  reviewStatus: ResumeReviewStatus;
  report: ResumeReport;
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
  studentId?: string;
  studentName?: string;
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
  adminSupplementaryFeedback?: string;
  evaluatedByAdmin?: string;
  feedbackSentAt?: string;
  isSimulated: true;
  createdAt: string;
}

export interface CohortStudentRecord {
  id: string;
  studentCode?: string;
  fullName: string;
  email: string;
  institution?: string;
  department: string;
  graduationYear: string;
  batchId?: string;
  batchName?: string;
  groupIds?: string[];
  targetRole?: string;
  skills?: string[];
  joinedAt?: string;
  lastLoginAt?: string;
  overallProgress: number;
  aptitudeScore: number;
  technicalScore?: number;
  codingSolved: number;
  sqlSolved: number;
  interviewsCompleted: number;
  resumeScore?: number;
  status: AccountStatus;
  suspendedReason?: string;
  passwordResetRequestedAt?: string;
  isDeleted?: boolean;
  deletedAt?: string;
  lastActive: string;
}

export type ActivityType =
  | 'auth_login'
  | 'auth_logout'
  | 'profile_updated'
  | 'resume_uploaded'
  | 'resume_replaced'
  | 'aptitude_started'
  | 'aptitude_completed'
  | 'technical_attempted'
  | 'coding_submitted'
  | 'sql_submitted'
  | 'interview_started'
  | 'interview_completed'
  | 'support_request_sent'
  | 'notification_read';

export type ActivityClassification =
  | 'Informational Event'
  | 'Review Required'
  | 'Feedback Available'
  | 'Action Required'
  | 'Completed'
  | 'Attention Required';

export interface StudentActivity {
  id: string;
  studentId: string;
  studentName: string;
  activityType: ActivityType;
  module: string;
  description: string;
  resourceId?: string;
  resourceType?: 'aptitude' | 'technical' | 'coding' | 'sql' | 'resume' | 'interview' | 'profile' | 'support';
  status: string;
  classification: ActivityClassification;
  metadata?: Record<string, string | number | boolean>;
  createdAt: string;
}

export interface AdminResponse {
  id: string;
  studentId: string;
  activityId?: string;
  resourceType?: StudentActivity['resourceType'];
  resourceId?: string;
  adminId: string;
  adminName: string;
  responseType: ActivityClassification;
  message: string;
  status: 'Sent' | 'Resolved';
  createdAt: string;
}

export interface AdminNote {
  id: string;
  studentId: string;
  adminId: string;
  adminName: string;
  note: string;
  createdAt: string;
}

export type CommunicationType =
  | 'feedback'
  | 'resume_review'
  | 'assessment_update'
  | 'announcement'
  | 'direct_message'
  | 'student_request'
  | 'system';

export interface CommunicationMessage {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  recipientId: string; // specific userId, 'all_students', or 'admin'
  recipientName?: string;
  type: CommunicationType;
  title: string;
  message: string;
  resourceType?: StudentActivity['resourceType'];
  resourceId?: string;
  classification?: ActivityClassification;
  actionRequired?: boolean;
  readBy: string[];
  deliveryStatus: 'Delivered' | 'Queued';
  requestStatus?: 'Open' | 'Replied' | 'Resolved';
  createdAt: string;
}

export interface AdminAuditEntry {
  id: string;
  adminId: string;
  adminName: string;
  action: string;
  targetType:
    | 'student'
    | 'batch'
    | 'question'
    | 'resume'
    | 'communication'
    | 'assessment'
    | 'interview'
    | 'admin_user'
    | 'settings';
  targetId?: string;
  details: string;
  previousValue?: string;
  updatedValue?: string;
  outcome?: 'Success' | 'Blocked';
  createdAt: string;
}

export interface PlatformSettings {
  platformTitle: string;
  maintenanceMode?: boolean;
  maintenanceBanner: string;
  allowSelfRegistration: boolean;
  defaultPassThreshold: number;
  autoFlagScoreBelow: number;
  defaultNegativeMarking?: number;
  allowedResumeTypes?: string[];
  maxResumeSizeMb?: number;
  updatedAt: string;
}

export interface StudentBatch {
  id: string;
  name: string;
  department: string;
  graduationYear: string;
  description: string;
  studentIds: string[];
  archived: boolean;
  createdAt: string;
}

export interface StudentGroup {
  id: string;
  name: string;
  batchId?: string;
  category: string;
  description: string;
  studentIds: string[];
  createdAt: string;
}

export interface AssessmentBlueprint {
  id: string;
  title: string;
  description: string;
  moduleType: 'aptitude' | 'technical' | 'mixed';
  category: string;
  durationMinutes: number;
  questionCount: number;
  maxMarks: number;
  negativeMarkingPerWrong: number;
  difficultyMix: { easy: number; medium: number; hard: number };
  questionIds: string[];
  assignedScope: 'all' | 'batch' | 'group' | 'students';
  assignedIds: string[];
  availableFrom: string;
  deadline: string;
  reopenUntil?: string;
  status: 'Draft' | 'Published' | 'Disabled' | 'Archived';
  version: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuestionCollection {
  id: string;
  name: string;
  description: string;
  questionIds: string[];
  createdBy: string;
  createdAt: string;
}

export interface QuestionIssueReport {
  id: string;
  questionId: string;
  reportedBy: string;
  reason: string;
  status: 'Open' | 'Resolved';
  createdAt: string;
}

export interface InterviewTemplateConfig {
  id: string;
  title: string;
  type: InterviewType;
  topic: string;
  difficulty: TechnicalDifficulty;
  questionCount: number;
  durationMinutes: number;
  weights: {
    technicalKnowledge: number;
    communication: number;
    confidence: number;
    relevance: number;
  };
  customPrompts: Array<{ id: string; question: string; followUp: string; expectedKeywords: string[] }>;
  status: 'Published' | 'Draft';
  updatedAt: string;
}

export type TicketPriority = 'Low' | 'Medium' | 'High' | 'Urgent';
export type TicketStatus = 'Open' | 'In Progress' | 'Resolved' | 'Reopened';

export interface TicketReply {
  id: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  createdAt: string;
}

export interface SupportTicket {
  id: string;
  ticketNumber: string;
  studentId: string;
  studentName: string;
  subject: string;
  category: 'Assessment' | 'Resume Review' | 'Coding / SQL' | 'Account' | 'General';
  priority: TicketPriority;
  status: TicketStatus;
  assignedTo?: string;
  replies: TicketReply[];
  createdAt: string;
  updatedAt: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  message: string;
  targetScope: 'all' | 'batch' | 'student';
  targetIds: string[];
  publishAt: string;
  expiresAt?: string;
  status: 'Scheduled' | 'Published' | 'Archived';
  createdBy: string;
  createdAt: string;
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
