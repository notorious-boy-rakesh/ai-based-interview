import { INITIAL_APTITUDE_QUESTIONS } from '@/data/mock/aptitude';
import { INITIAL_QUESTION_USAGE } from '@/data/mock/ecosystem';
import { INITIAL_TECHNICAL_QUESTIONS, TECHNICAL_TOPICS } from '@/data/mock/technical';
import {
  AptitudeCategory,
  AptitudeQuestion,
  BankQuestion,
  DifficultyLevel,
  PublicAptitudeQuestion,
  PublicTechnicalQuestion,
  QuestionCollection,
  QuestionDomain,
  QuestionIssueReport,
  QuestionPublicationStatus,
  QuestionType,
  QuestionUsageStats,
  TechnicalDifficulty,
  TechnicalQuestion,
} from '@/types/domain';
import { storage } from '@/utils/storage';
import { sanitizeText, validateQuestionPayload } from '@/utils/validators';
import { simulateRequest } from './apiClient';
import {
  getActiveSession,
  getQuestionCollectionsList,
  getQuestionIssuesList,
  recordAdminAudit,
  requireAdminPermission,
  requireAdminSession,
  STORE_KEYS,
} from './platformStore';

const BANK_KEY = 'question_bank_v2';
const USAGE_KEY = 'question_usage_stats';

function mapAptitudeToBank(q: AptitudeQuestion): BankQuestion {
  const now = q.createdAt || '2026-12-01T09:00:00Z';
  const indices = q.correctIndices?.length ? q.correctIndices : [q.correctIndex];
  return {
    id: q.id,
    domain: 'aptitude',
    title: q.title || q.question.slice(0, 64),
    question: q.question,
    category: q.category,
    topic: q.topic,
    difficulty: q.difficulty,
    questionType: q.questionType || 'single',
    options: q.options,
    correctIndices: indices,
    explanation: q.explanation,
    marks: q.marks ?? 1,
    negativeMarks: q.negativeMarks ?? 0,
    tags: q.tags ?? [q.category, q.topic],
    status: q.status ?? 'Published',
    version: q.version ?? 1,
    createdBy: q.createdBy ?? 'Priya Nair',
    createdAt: now,
    updatedAt: q.updatedAt || now,
  };
}

function mapTechnicalToBank(q: TechnicalQuestion): BankQuestion {
  const now = q.createdAt || '2026-12-01T09:00:00Z';
  const indices = q.correctIndices?.length ? q.correctIndices : [q.correctIndex];
  return {
    id: q.id,
    domain: 'technical',
    title: q.title || q.question.slice(0, 64),
    question: q.question,
    category: q.topic,
    topicId: q.topicId,
    topic: q.topic,
    difficulty: q.difficulty,
    questionType: q.questionType || 'single',
    options: q.options,
    correctIndices: indices,
    explanation: q.explanation,
    marks: q.marks ?? 1,
    negativeMarks: q.negativeMarks ?? 0,
    tags: q.tags ?? [q.topic],
    status: q.status ?? 'Published',
    version: q.version ?? 1,
    createdBy: q.createdBy ?? 'Priya Nair',
    createdAt: now,
    updatedAt: q.updatedAt || now,
  };
}

function syncLegacyCaches(bank: BankQuestion[]): void {
  const pubApt: AptitudeQuestion[] = bank
    .filter((q) => q.domain === 'aptitude' && q.status === 'Published')
    .map((q) => ({
      id: q.id,
      title: q.title,
      category: q.category as AptitudeCategory,
      topic: q.topic,
      difficulty: q.difficulty as DifficultyLevel,
      questionType: q.questionType,
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndices[0] ?? 0,
      correctIndices: q.correctIndices,
      explanation: q.explanation,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
      tags: q.tags,
      status: q.status,
      version: q.version,
    }));

  const pubTech: TechnicalQuestion[] = bank
    .filter((q) => q.domain === 'technical' && q.status === 'Published')
    .map((q) => ({
      id: q.id,
      title: q.title,
      topicId:
        q.topicId ||
        TECHNICAL_TOPICS.find((t) => t.name.toLowerCase() === q.category.toLowerCase())?.id ||
        'data-structures',
      topic: q.category,
      difficulty: (['Beginner', 'Intermediate', 'Advanced'].includes(q.difficulty)
        ? q.difficulty
        : q.difficulty === 'Easy'
        ? 'Beginner'
        : q.difficulty === 'Hard'
        ? 'Advanced'
        : 'Intermediate') as TechnicalDifficulty,
      questionType: q.questionType,
      question: q.question,
      options: q.options,
      correctIndex: q.correctIndices[0] ?? 0,
      correctIndices: q.correctIndices,
      explanation: q.explanation,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
      tags: q.tags,
      status: q.status,
      version: q.version,
    }));

  storage.set('aptitude_questions', pubApt);
  storage.set('technical_questions', pubTech);
}

export function getQuestionBankList(): BankQuestion[] {
  const existing = storage.get<BankQuestion[] | null>(BANK_KEY, null);
  if (Array.isArray(existing) && existing.length > 0) return existing;

  // Preserve any custom legacy questions added before bank v2
  const legacyApt = storage.get<AptitudeQuestion[] | null>('aptitude_questions', null) || INITIAL_APTITUDE_QUESTIONS;
  const legacyTech = storage.get<TechnicalQuestion[] | null>('technical_questions', null) || INITIAL_TECHNICAL_QUESTIONS;

  const seeded = [...legacyApt.map(mapAptitudeToBank), ...legacyTech.map(mapTechnicalToBank)];
  storage.set(BANK_KEY, seeded);
  syncLegacyCaches(seeded);
  return seeded;
}

function saveQuestionBankList(next: BankQuestion[]): BankQuestion[] {
  storage.set(BANK_KEY, next);
  syncLegacyCaches(next);
  return next;
}

export function getQuestionUsageMap(): Record<string, QuestionUsageStats> {
  const existing = storage.get<Record<string, QuestionUsageStats> | null>(USAGE_KEY, null);
  if (existing) return existing;
  storage.set(USAGE_KEY, INITIAL_QUESTION_USAGE);
  return INITIAL_QUESTION_USAGE;
}

export function recordQuestionAttemptStats(questionId: string, isCorrect: boolean): void {
  const map = getQuestionUsageMap();
  const prev = map[questionId] || {
    questionId,
    attempts: 0,
    correctCount: 0,
    incorrectCount: 0,
    correctRate: 0,
  };
  const attempts = prev.attempts + 1;
  const correctCount = prev.correctCount + (isCorrect ? 1 : 0);
  const incorrectCount = prev.incorrectCount + (isCorrect ? 0 : 1);
  map[questionId] = {
    questionId,
    attempts,
    correctCount,
    incorrectCount,
    correctRate: Math.round((correctCount / attempts) * 100),
  };
  storage.set(USAGE_KEY, map);
}

export function sanitizeAptitudeQuestion(q: BankQuestion): PublicAptitudeQuestion {
  return {
    id: q.id,
    title: q.title,
    category: q.category as AptitudeCategory,
    topic: q.topic,
    difficulty: (['Easy', 'Medium', 'Hard'].includes(q.difficulty) ? q.difficulty : 'Medium') as DifficultyLevel,
    questionType: q.questionType,
    question: q.question,
    options: [...q.options],
    explanation: '',
    marks: q.marks,
    negativeMarks: q.negativeMarks,
    tags: q.tags,
    status: q.status,
    version: q.version,
  };
}

export function sanitizeTechnicalQuestion(q: BankQuestion): PublicTechnicalQuestion {
  const mappedTopicId =
    q.topicId ||
    TECHNICAL_TOPICS.find((t) => t.name.toLowerCase() === q.category.toLowerCase())?.id ||
    'data-structures';
  return {
    id: q.id,
    title: q.title,
    topicId: mappedTopicId,
    topic: q.category,
    difficulty: (['Beginner', 'Intermediate', 'Advanced'].includes(q.difficulty)
      ? q.difficulty
      : q.difficulty === 'Easy'
      ? 'Beginner'
      : q.difficulty === 'Hard'
      ? 'Advanced'
      : 'Intermediate') as TechnicalDifficulty,
    questionType: q.questionType,
    question: q.question,
    options: [...q.options],
    explanation: '',
    marks: q.marks,
    negativeMarks: q.negativeMarks,
    tags: q.tags,
    status: q.status,
    version: q.version,
  };
}

export interface UpsertBankQuestionInput {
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
}

export const questionBankService = {
  async getAllForAdmin() {
    return simulateRequest(() => {
      requireAdminSession();
      return {
        questions: getQuestionBankList(),
        usage: getQuestionUsageMap(),
      };
    });
  },

  async createQuestion(input: UpsertBankQuestionInput): Promise<BankQuestion> {
    return simulateRequest(() => {
      requireAdminSession();
      const validation = validateQuestionPayload(input);
      if (!validation.valid) {
        throw new Error(validation.errors[0]);
      }

      const bank = getQuestionBankList();
      const normalizedPrompt = input.question.trim().toLowerCase();
      if (bank.some((q) => q.question.trim().toLowerCase() === normalizedPrompt && q.status !== 'Archived')) {
        throw new Error('Duplicate question detected: an active question with identical text already exists.');
      }

      const session = getActiveSession();
      const now = new Date().toISOString();
      const topicId =
        input.topicId ||
        TECHNICAL_TOPICS.find((t) => t.name.toLowerCase() === input.category.toLowerCase())?.id;

      const created: BankQuestion = {
        id: `${input.domain === 'aptitude' ? 'apt' : 'tech'}-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
        domain: input.domain,
        title: sanitizeText(input.title) || sanitizeText(input.question).slice(0, 64),
        question: sanitizeText(input.question),
        category: sanitizeText(input.category),
        topicId,
        topic: sanitizeText(input.topic),
        difficulty: input.difficulty,
        questionType: input.questionType,
        options: input.options.map((o) => sanitizeText(o)),
        correctIndices: [...new Set(input.correctIndices)].sort((a, b) => a - b),
        explanation: sanitizeText(input.explanation) || 'Reviewed solution rationale.',
        marks: Number(input.marks) || 1,
        negativeMarks: Number(input.negativeMarks) || 0,
        tags: input.tags.map((t) => sanitizeText(t)).filter(Boolean),
        status: input.status,
        version: 1,
        createdBy: session?.user?.fullName || 'Priya Nair',
        createdAt: now,
        updatedAt: now,
      };

      saveQuestionBankList([created, ...bank]);
      recordAdminAudit({
        action: `Created Question (${created.status})`,
        targetType: 'question',
        targetId: created.id,
        details: `[${created.category}] ${created.title}`,
      });
      return created;
    });
  },

  async updateQuestion(id: string, input: Partial<UpsertBankQuestionInput>): Promise<BankQuestion> {
    return simulateRequest(() => {
      requireAdminSession();
      const bank = getQuestionBankList();
      const existing = bank.find((q) => q.id === id);
      if (!existing) throw new Error('Question not found.');

      const merged: UpsertBankQuestionInput = {
        domain: input.domain ?? existing.domain,
        title: input.title ?? existing.title,
        question: input.question ?? existing.question,
        category: input.category ?? existing.category,
        topicId: input.topicId ?? existing.topicId,
        topic: input.topic ?? existing.topic,
        difficulty: input.difficulty ?? existing.difficulty,
        questionType: input.questionType ?? existing.questionType,
        options: input.options ?? existing.options,
        correctIndices: input.correctIndices ?? existing.correctIndices,
        explanation: input.explanation ?? existing.explanation,
        marks: input.marks ?? existing.marks,
        negativeMarks: input.negativeMarks ?? existing.negativeMarks,
        tags: input.tags ?? existing.tags,
        status: input.status ?? existing.status,
      };

      const validation = validateQuestionPayload(merged);
      if (!validation.valid) throw new Error(validation.errors[0]);

      const updated: BankQuestion = {
        ...existing,
        ...merged,
        title: sanitizeText(merged.title) || sanitizeText(merged.question).slice(0, 64),
        question: sanitizeText(merged.question),
        category: sanitizeText(merged.category),
        topic: sanitizeText(merged.topic),
        options: merged.options.map((o) => sanitizeText(o)),
        explanation: sanitizeText(merged.explanation),
        tags: merged.tags.map((t) => sanitizeText(t)).filter(Boolean),
        correctIndices: [...new Set(merged.correctIndices)].sort((a, b) => a - b),
        version: existing.version + 1,
        updatedAt: new Date().toISOString(),
      };

      saveQuestionBankList(bank.map((q) => (q.id === id ? updated : q)));
      recordAdminAudit({
        action: 'Updated Question',
        targetType: 'question',
        targetId: id,
        details: `Updated to v${updated.version} (${updated.status}). Past assessment snapshots remain preserved.`,
      });
      return updated;
    });
  },

  async setStatus(id: string, status: QuestionPublicationStatus): Promise<BankQuestion> {
    return this.updateQuestion(id, { status });
  },

  async duplicateQuestion(id: string): Promise<BankQuestion> {
    return simulateRequest(() => {
      requireAdminSession();
      const bank = getQuestionBankList();
      const source = bank.find((q) => q.id === id);
      if (!source) throw new Error('Source question not found.');
      const now = new Date().toISOString();
      const copy: BankQuestion = {
        ...source,
        id: `${source.domain === 'aptitude' ? 'apt' : 'tech'}-${Date.now()}-copy`,
        title: `${source.title} (Copy)`,
        question: `${source.question} (Copy)`,
        status: 'Draft',
        version: 1,
        createdAt: now,
        updatedAt: now,
      };
      saveQuestionBankList([copy, ...bank]);
      recordAdminAudit({
        action: 'Duplicated Question',
        targetType: 'question',
        targetId: copy.id,
        details: `Duplicated from ${source.id} as Draft.`,
      });
      return copy;
    });
  },

  async deleteQuestion(id: string): Promise<void> {
    return simulateRequest(() => {
      requireAdminSession();
      const bank = getQuestionBankList();
      const target = bank.find((q) => q.id === id);
      if (!target) throw new Error('Question not found.');
      saveQuestionBankList(bank.filter((q) => q.id !== id));
      recordAdminAudit({
        action: 'Deleted Question',
        targetType: 'question',
        targetId: id,
        details: `Removed [${target.category}] ${target.title}`,
      });
    });
  },

  async bulkImportJson(rawJson: string): Promise<{ imported: number; rejected: Array<{ index: number; reason: string }> }> {
    return simulateRequest(() => {
      requireAdminSession();
      let parsed: unknown;
      try {
        parsed = JSON.parse(rawJson);
      } catch {
        throw new Error('Invalid JSON syntax. Provide a JSON array of question objects.');
      }
      if (!Array.isArray(parsed)) {
        throw new Error('Import payload must be a JSON array.');
      }

      const bank = getQuestionBankList();
      const existingTexts = new Set(bank.map((b) => b.question.trim().toLowerCase()));
      const validItems: BankQuestion[] = [];
      const rejected: Array<{ index: number; reason: string }> = [];
      const session = getActiveSession();
      const now = new Date().toISOString();

      parsed.forEach((row, idx) => {
        if (!row || typeof row !== 'object') {
          rejected.push({ index: idx + 1, reason: 'Row is not an object.' });
          return;
        }
        const rec = row as Record<string, unknown>;
        const domain: QuestionDomain = rec.domain === 'technical' ? 'technical' : 'aptitude';
        const options = Array.isArray(rec.options) ? rec.options.map((x) => String(x || '')) : [];
        const correctIndices = Array.isArray(rec.correctIndices)
          ? rec.correctIndices.map(Number)
          : [Number(rec.correctIndex ?? 0)];
        const questionType: QuestionType = rec.questionType === 'multi' ? 'multi' : 'single';

        const check = validateQuestionPayload({
          title: String(rec.title || ''),
          question: String(rec.question || ''),
          category: String(rec.category || ''),
          topic: String(rec.topic || rec.category || ''),
          difficulty: String(rec.difficulty || ''),
          questionType,
          options,
          correctIndices,
          marks: Number(rec.marks ?? 1),
          negativeMarks: Number(rec.negativeMarks ?? 0),
        });

        if (!check.valid) {
          rejected.push({ index: idx + 1, reason: check.errors[0] });
          return;
        }

        const qText = sanitizeText(String(rec.question));
        if (existingTexts.has(qText.toLowerCase())) {
          rejected.push({ index: idx + 1, reason: 'Duplicate question text.' });
          return;
        }
        existingTexts.add(qText.toLowerCase());

        validItems.push({
          id: `${domain === 'aptitude' ? 'apt' : 'tech'}-${Date.now()}-${idx}`,
          domain,
          title: sanitizeText(String(rec.title || qText.slice(0, 64))),
          question: qText,
          category: sanitizeText(String(rec.category)),
          topic: sanitizeText(String(rec.topic || rec.category)),
          difficulty: (String(rec.difficulty) || (domain === 'aptitude' ? 'Medium' : 'Intermediate')) as DifficultyLevel,
          questionType,
          options: options.slice(0, 4).map(sanitizeText),
          correctIndices,
          explanation: sanitizeText(String(rec.explanation || 'Imported into centralized bank.')),
          marks: Number(rec.marks ?? 1),
          negativeMarks: Number(rec.negativeMarks ?? 0),
          tags: Array.isArray(rec.tags) ? rec.tags.map((t) => sanitizeText(String(t))).filter(Boolean) : [],
          status: rec.status === 'Published' || rec.status === 'Archived' ? rec.status : 'Draft',
          version: 1,
          createdBy: session?.user?.fullName || 'Priya Nair',
          createdAt: now,
          updatedAt: now,
        });
      });

      if (validItems.length > 0) {
        saveQuestionBankList([...validItems, ...bank]);
        recordAdminAudit({
          action: 'Bulk Question Import',
          targetType: 'question',
          details: `Imported ${validItems.length} question(s), rejected ${rejected.length}.`,
        });
      }

      return { imported: validItems.length, rejected };
    });
  },

  async bulkImportCsv(csvText: string): Promise<{ imported: number; rejected: Array<{ index: number; reason: string }> }> {
    return simulateRequest(() => {
      requireAdminPermission('manage_questions');
      const lines = csvText
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length === 0) throw new Error('CSV payload is empty.');

      let start = 0;
      if (/question/i.test(lines[0]) && /category/i.test(lines[0])) {
        start = 1;
      }

      const bank = getQuestionBankList();
      const existingTexts = new Set(bank.map((b) => b.question.trim().toLowerCase()));
      const validItems: BankQuestion[] = [];
      const rejected: Array<{ index: number; reason: string }> = [];
      const session = getActiveSession();
      const now = new Date().toISOString();

      for (let i = start; i < lines.length; i += 1) {
        const cols = lines[i].split(',').map((c) => c.replace(/^"|"$/g, '').trim());
        const [
          domainRaw = 'aptitude',
          category = '',
          topic = '',
          difficulty = 'Medium',
          question = '',
          optA = '',
          optB = '',
          optC = '',
          optD = '',
          correctIndexRaw = '0',
          explanation = 'Imported via CSV.',
          marksRaw = '1',
          statusRaw = 'Draft',
        ] = cols;

        const domain: QuestionDomain = domainRaw.toLowerCase() === 'technical' ? 'technical' : 'aptitude';
        const correctIdx = Number(correctIndexRaw);
        const check = validateQuestionPayload({
          title: question.slice(0, 64),
          question,
          category,
          topic: topic || category,
          difficulty,
          questionType: 'single',
          options: [optA, optB, optC, optD],
          correctIndices: [correctIdx],
          marks: Number(marksRaw || 1),
          negativeMarks: 0,
        });

        if (!check.valid) {
          rejected.push({ index: i + 1, reason: check.errors[0] });
          continue;
        }
        const cleanedQ = sanitizeText(question);
        if (existingTexts.has(cleanedQ.toLowerCase())) {
          rejected.push({ index: i + 1, reason: 'Duplicate question text.' });
          continue;
        }
        existingTexts.add(cleanedQ.toLowerCase());

        validItems.push({
          id: `${domain === 'aptitude' ? 'apt' : 'tech'}-${Date.now()}-${i}`,
          domain,
          title: cleanedQ.slice(0, 64),
          question: cleanedQ,
          category: sanitizeText(category),
          topic: sanitizeText(topic || category),
          difficulty: difficulty as DifficultyLevel,
          questionType: 'single',
          options: [optA, optB, optC, optD].map(sanitizeText),
          correctIndices: [correctIdx],
          explanation: sanitizeText(explanation),
          marks: Number(marksRaw || 1),
          negativeMarks: 0,
          tags: [sanitizeText(category)],
          status: statusRaw === 'Published' || statusRaw === 'Archived' ? statusRaw : 'Draft',
          version: 1,
          createdBy: session?.user?.fullName || 'Priya Nair',
          createdAt: now,
          updatedAt: now,
        });
      }

      if (validItems.length > 0) {
        saveQuestionBankList([...validItems, ...bank]);
        recordAdminAudit({
          action: 'CSV Question Import',
          targetType: 'question',
          details: `Imported ${validItems.length} CSV row(s), rejected ${rejected.length}.`,
        });
      }

      return { imported: validItems.length, rejected };
    });
  },

  async getCollections(): Promise<QuestionCollection[]> {
    return simulateRequest(() => {
      requireAdminSession();
      return getQuestionCollectionsList();
    });
  },

  async createCollection(payload: { name: string; description: string; questionIds: string[] }) {
    return simulateRequest(() => {
      const session = requireAdminPermission('manage_questions');
      const name = sanitizeText(payload.name);
      if (name.length < 3 || payload.questionIds.length === 0) {
        throw new Error('Provide a collection name and select at least one question.');
      }
      const item: QuestionCollection = {
        id: `col-${Date.now()}`,
        name,
        description: sanitizeText(payload.description),
        questionIds: payload.questionIds,
        createdBy: session.user.fullName,
        createdAt: new Date().toISOString(),
      };
      const next = [item, ...getQuestionCollectionsList()];
      storage.set(STORE_KEYS.collections, next);
      recordAdminAudit({
        action: 'Created Question Collection',
        targetType: 'question',
        targetId: item.id,
        details: `${item.name} (${item.questionIds.length} items)`,
      });
      return next;
    });
  },

  async deleteCollection(id: string) {
    return simulateRequest(() => {
      requireAdminPermission('manage_questions');
      const next = getQuestionCollectionsList().filter((c) => c.id !== id);
      storage.set(STORE_KEYS.collections, next);
      return next;
    });
  },

  async getIssues(): Promise<QuestionIssueReport[]> {
    return simulateRequest(() => {
      requireAdminSession();
      return getQuestionIssuesList();
    });
  },

  async reportIssue(questionId: string, reason: string) {
    return simulateRequest(() => {
      const session = getActiveSession();
      const cleaned = sanitizeText(reason);
      if (cleaned.length < 4) throw new Error('Describe the issue.');
      const entry: QuestionIssueReport = {
        id: `qiss-${Date.now()}`,
        questionId,
        reportedBy: session?.user.fullName || 'Candidate',
        reason: cleaned,
        status: 'Open',
        createdAt: new Date().toISOString(),
      };
      const next = [entry, ...getQuestionIssuesList()];
      storage.set(STORE_KEYS.questionIssues, next);
      return entry;
    });
  },

  async resolveIssue(issueId: string) {
    return simulateRequest(() => {
      requireAdminPermission('manage_questions');
      const next = getQuestionIssuesList().map((i) =>
        i.id === issueId ? { ...i, status: 'Resolved' as const } : i
      );
      storage.set(STORE_KEYS.questionIssues, next);
      return next;
    });
  },
};
