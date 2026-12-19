import { useCallback, useEffect, useState } from 'react';
import {
  Archive,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  FileUp,
  FolderPlus,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { AnimatedCounter, EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { APTITUDE_TOPICS_META } from '@/data/mock/aptitude';
import { TECHNICAL_TOPICS } from '@/data/mock/technical';
import { adminService } from '@/services/adminService';
import { codingService } from '@/services/codingService';
import { questionBankService, UpsertBankQuestionInput } from '@/services/questionBankService';
import { sqlService } from '@/services/sqlService';
import {
  BankQuestion,
  CodingProblem,
  DifficultyLevel,
  QuestionCollection,
  QuestionDomain,
  QuestionIssueReport,
  QuestionPublicationStatus,
  QuestionType,
  QuestionUsageStats,
  SqlProblem,
  TechnicalDifficulty,
} from '@/types/domain';
import { downloadCsvFile } from '@/utils/exporters';

const EMPTY_FORM: UpsertBankQuestionInput = {
  domain: 'aptitude',
  title: '',
  question: '',
  category: 'Quantitative Aptitude',
  topic: 'Percentages',
  difficulty: 'Medium',
  questionType: 'single',
  options: ['', '', '', ''],
  correctIndices: [0],
  explanation: '',
  marks: 1,
  negativeMarks: 0,
  tags: [],
  status: 'Published',
};

const SAMPLE_IMPORT_JSON = JSON.stringify(
  [
    {
      domain: 'aptitude',
      title: 'Ratio & Proportion Check',
      question: 'If A:B = 2:3 and B:C = 4:5, what is A:C?',
      category: 'Quantitative Aptitude',
      topic: 'Ratios',
      difficulty: 'Easy',
      questionType: 'single',
      options: ['8:15', '2:5', '6:10', '8:12'],
      correctIndices: [0],
      explanation: 'Multiply ratios by matching B=12: A:B = 8:12, B:C = 12:15 => A:C = 8:15.',
      marks: 1,
      negativeMarks: 0,
      tags: ['ratio', 'placement'],
      status: 'Published',
    },
  ],
  null,
  2
);

export function AdminQuestionBankPage() {
  useAuth();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('mcq');

  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [collections, setCollections] = useState<QuestionCollection[]>([]);
  const [issues, setIssues] = useState<QuestionIssueReport[]>([]);
  const [usage, setUsage] = useState<Record<string, QuestionUsageStats>>({});
  const [codingProblems, setCodingProblems] = useState<CodingProblem[]>([]);
  const [sqlProblems, setSqlProblems] = useState<SqlProblem[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // MCQ Filters
  const [search, setSearch] = useState('');
  const [domainFilter, setDomainFilter] = useState('All');
  const [statusFilter, setStatusFilter] = useState('All');
  const [difficultyFilter, setDifficultyFilter] = useState('All');

  // Create / Edit MCQ Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<UpsertBankQuestionInput>(EMPTY_FORM);
  const [tagsText, setTagsText] = useState('');
  const [saving, setSaving] = useState(false);

  // Preview, Import (JSON/CSV), Collections, Confirm Delete
  const [previewItem, setPreviewItem] = useState<BankQuestion | null>(null);
  const [importOpen, setImportOpen] = useState(false);
  const [importMode, setImportMode] = useState<'json' | 'csv'>('json');
  const [importJson, setImportJson] = useState(SAMPLE_IMPORT_JSON);
  const [importCsv, setImportCsv] = useState(
    'domain,category,topic,difficulty,question,optionA,optionB,optionC,optionD,correctIndex,explanation,marks,status\naptitude,Quantitative Aptitude,Percentages,Easy,What is 15% of 200?,20,25,30,35,2,0.15 * 200 = 30,1,Published'
  );
  const [importReport, setImportReport] = useState<{ imported: number; rejected: Array<{ index: number; reason: string }> } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ kind: 'mcq' | 'coding' | 'sql'; id: string; title: string } | null>(null);

  const [colOpen, setColOpen] = useState(false);
  const [colName, setColName] = useState('');
  const [colDesc, setColDesc] = useState('');

  // Advanced Coding / SQL modal
  const [problemModalOpen, setProblemModalOpen] = useState(false);
  const [editingProblemId, setEditingProblemId] = useState<string | null>(null);
  const [probTitle, setProbTitle] = useState('');
  const [probDifficulty, setProbDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [probTopic, setProbTopic] = useState('Arrays & Hashing');
  const [probDesc, setProbDesc] = useState('');
  const [probTimeMs, setProbTimeMs] = useState(1500);
  const [probMemoryMb, setProbMemoryMb] = useState(256);
  const [probMarks, setProbMarks] = useState(10);
  const [probLanguages, setProbLanguages] = useState<string[]>(['javascript', 'python', 'java', 'cpp', 'c']);
  const [probHiddenCasesText, setProbHiddenCasesText] = useState('hidden input 1 => expected 1');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [bankRes, cols, iss, codingList, sqlList] = await Promise.all([
        questionBankService.getAllForAdmin(),
        questionBankService.getCollections(),
        questionBankService.getIssues(),
        codingService.getAllForAdmin(),
        sqlService.getAllForAdmin(),
      ]);
      setQuestions(bankRes.questions);
      setUsage(bankRes.usage);
      setCollections(cols);
      setIssues(iss);
      setCodingProblems(codingList);
      setSqlProblems(sqlList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load Question Bank.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const publishedCount = questions.filter((q) => q.status === 'Published').length;
  const draftCount = questions.filter((q) => q.status === 'Draft').length;
  const archivedCount = questions.filter((q) => q.status === 'Archived').length;

  const filteredQuestions = questions.filter((q) => {
    const matchDomain = domainFilter === 'All' || q.domain === domainFilter;
    const matchStatus = statusFilter === 'All' || q.status === statusFilter;
    const matchDiff = difficultyFilter === 'All' || q.difficulty === difficultyFilter;
    const term = search.trim().toLowerCase();
    const matchSearch =
      !term ||
      q.title.toLowerCase().includes(term) ||
      q.question.toLowerCase().includes(term) ||
      q.category.toLowerCase().includes(term) ||
      q.topic.toLowerCase().includes(term);
    return matchDomain && matchStatus && matchDiff && matchSearch;
  });

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setTagsText('');
    setEditorOpen(true);
  };

  const openEditModal = (q: BankQuestion) => {
    setEditingId(q.id);
    setForm({
      domain: q.domain,
      title: q.title,
      question: q.question,
      category: q.category,
      topicId: q.topicId,
      topic: q.topic,
      difficulty: q.difficulty,
      questionType: q.questionType,
      options: [...q.options],
      correctIndices: [...q.correctIndices],
      explanation: q.explanation,
      marks: q.marks,
      negativeMarks: q.negativeMarks,
      tags: q.tags,
      status: q.status,
    });
    setTagsText(q.tags.join(', '));
    setEditorOpen(true);
  };

  const handleDomainSwitch = (domain: QuestionDomain) => {
    setForm((prev) => ({
      ...prev,
      domain,
      category: domain === 'aptitude' ? 'Quantitative Aptitude' : 'Data Structures',
      difficulty: domain === 'aptitude' ? 'Medium' : 'Intermediate',
    }));
  };

  const toggleCorrectIdx = (idx: number) => {
    setForm((prev) => {
      if (prev.questionType === 'single') {
        return { ...prev, correctIndices: [idx] };
      }
      const exists = prev.correctIndices.includes(idx);
      const next = exists
        ? prev.correctIndices.filter((i) => i !== idx)
        : [...prev.correctIndices, idx];
      return { ...prev, correctIndices: next };
    });
  };

  const handleSaveMcq = async (overrideStatus?: QuestionPublicationStatus) => {
    setSaving(true);
    try {
      const payload: UpsertBankQuestionInput = {
        ...form,
        status: overrideStatus ?? form.status,
        tags: tagsText.split(',').map((t) => t.trim()).filter(Boolean),
      };
      if (editingId) {
        await questionBankService.updateQuestion(editingId, payload);
        showToast({
          title: 'Question Updated',
          description: 'Historical assessment attempts retain their original snapshots.',
          type: 'success',
        });
      } else {
        await questionBankService.createQuestion(payload);
        showToast({
          title: `Question Saved (${payload.status})`,
          description:
            payload.status === 'Published'
              ? 'Immediately available in Student assessments.'
              : 'Hidden from Student assessments while Draft/Archived.',
          type: 'success',
        });
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      showToast({
        title: 'Validation Error',
        description: err instanceof Error ? err.message : 'Unable to save question.',
        type: 'error',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      if (deleteTarget.kind === 'mcq') {
        await questionBankService.deleteQuestion(deleteTarget.id);
      } else if (deleteTarget.kind === 'coding') {
        await adminService.deleteCodingProblem(deleteTarget.id);
      } else {
        await adminService.deleteSqlProblem(deleteTarget.id);
      }
      showToast({ title: 'Item Deleted', type: 'info' });
      setDeleteTarget(null);
      await load();
    } catch (err) {
      showToast({ title: 'Delete Failed', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const handleBulkImport = async () => {
    try {
      const res =
        importMode === 'json'
          ? await questionBankService.bulkImportJson(importJson)
          : await questionBankService.bulkImportCsv(importCsv);
      setImportReport(res);
      if (res.imported > 0) {
        showToast({ title: `Imported ${res.imported} Question(s)`, type: 'success' });
        await load();
      } else {
        showToast({ title: 'No Valid Rows Imported', type: 'warning' });
      }
    } catch (err) {
      showToast({ title: 'Import Error', description: err instanceof Error ? err.message : 'Invalid format', type: 'error' });
    }
  };

  const handleExportQuestionsCsv = () => {
    downloadCsvFile(
      `question-bank-${new Date().toISOString().slice(0, 10)}.csv`,
      ['ID', 'Domain', 'Category', 'Topic', 'Difficulty', 'Status', 'Marks', 'Question'],
      filteredQuestions.map((q) => [
        q.id,
        q.domain,
        q.category,
        q.topic,
        q.difficulty,
        q.status,
        q.marks,
        q.question,
      ])
    );
    showToast({ title: 'Question Bank Exported (CSV)', type: 'success' });
  };

  const handleCreateCodingOrSql = async () => {
    if (!probTitle.trim()) {
      showToast({ title: 'Enter challenge title', type: 'warning' });
      return;
    }
    try {
      if (activeTab === 'coding') {
        const hiddenTestCases = probHiddenCasesText
          .split('\n')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((line, i) => {
            const [input = line, expected = 'output'] = line.split('=>').map((s) => s.trim());
            return { id: 100 + i, input, expected };
          });
        await codingService.upsertProblemForAdmin({
          id: editingProblemId || undefined,
          title: probTitle,
          difficulty: probDifficulty,
          topic: probTopic,
          description: probDesc || 'Algorithmic challenge managed via Admin Console.',
          examples: [{ input: 'sample input', output: 'sample output' }],
          constraints: ['1 <= n <= 10^5'],
          testCases: [{ id: 1, input: 'sample', expected: 'output' }],
          hiddenTestCases,
          allowedLanguages: probLanguages,
          timeLimitMs: probTimeMs,
          memoryLimitMb: probMemoryMb,
          marks: probMarks,
          status: 'Published',
          expectedKeywords: ['return'],
        });
      } else {
        await adminService.addSqlProblem({
          title: probTitle,
          difficulty: probDifficulty,
          topic: probTopic,
          description: probDesc || 'SQL challenge added via Question Bank.',
          tableName: 'employees',
        });
      }
      setProblemModalOpen(false);
      setEditingProblemId(null);
      setProbTitle('');
      setProbDesc('');
      showToast({ title: 'Challenge Saved & Published', type: 'success' });
      await load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const categoryOptions =
    form.domain === 'aptitude'
      ? APTITUDE_TOPICS_META.map((c) => c.category)
      : TECHNICAL_TOPICS.map((t) => t.name);

  const difficultyOptions: Array<DifficultyLevel | TechnicalDifficulty> =
    form.domain === 'aptitude' ? ['Easy', 'Medium', 'Hard'] : ['Beginner', 'Intermediate', 'Advanced'];

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Centralized Content Governance"
          title="Question & Problem Bank"
          subtitle="Published MCQs sync directly into Student Aptitude and Technical modules; Draft & Archived items remain hidden from students."
        />
        <div className="flex flex-wrap gap-2">
          {activeTab === 'mcq' ? (
            <>
              <Button variant="outline" size="sm" leftIcon={<Download className="h-4 w-4" />} onClick={handleExportQuestionsCsv}>
                Export CSV
              </Button>
              <Button variant="outline" size="sm" leftIcon={<FolderPlus className="h-4 w-4" />} onClick={() => setColOpen(true)}>
                Save Collection
              </Button>
              <Button variant="outline" size="sm" leftIcon={<FileUp className="h-4 w-4" />} onClick={() => { setImportReport(null); setImportOpen(true); }}>
                Import CSV / JSON
              </Button>
              <Button variant="acid" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
                Create MCQ
              </Button>
            </>
          ) : activeTab === 'coding' || activeTab === 'sql' ? (
            <Button
              variant="acid"
              size="sm"
              leftIcon={<Plus className="h-4 w-4" />}
              onClick={() => {
                setEditingProblemId(null);
                setProbTitle('');
                setProbDesc('');
                setProblemModalOpen(true);
              }}
            >
              Add {activeTab === 'coding' ? 'Coding Problem' : 'SQL Problem'}
            </Button>
          ) : null}
        </div>
      </EditorialReveal>

      {/* Bank Summary Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Total MCQs</p>
          <p className="font-mono text-2xl font-bold text-chalk mt-1"><AnimatedCounter value={questions.length} /></p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Published</p>
          <p className="font-mono text-2xl font-bold text-acidtext mt-1"><AnimatedCounter value={publishedCount} /></p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Drafts</p>
          <p className="font-mono text-2xl font-bold text-semantic-warning mt-1"><AnimatedCounter value={draftCount} /></p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Archived</p>
          <p className="font-mono text-2xl font-bold text-ash mt-1"><AnimatedCounter value={archivedCount} /></p>
        </Panel>
        <Panel surface="elevated" padding="p-4">
          <p className="font-mono text-[10px] uppercase text-ash">Coding + SQL</p>
          <p className="font-mono text-2xl font-bold text-copper mt-1"><AnimatedCounter value={codingProblems.length + sqlProblems.length} /></p>
        </Panel>
      </div>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        layoutId="admin-qbank-tabs"
        tabs={[
          { id: 'mcq', label: 'MCQ Bank', count: questions.length },
          { id: 'collections', label: 'Collections', count: collections.length },
          { id: 'issues', label: 'Issue Reports', count: issues.filter((i) => i.status === 'Open').length },
          { id: 'coding', label: 'Coding Challenges', count: codingProblems.length },
          { id: 'sql', label: 'SQL Challenges', count: sqlProblems.length },
        ]}
      />

      {activeTab === 'mcq' && (
        <>
          <Panel className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <Input
              label="Search Questions"
              placeholder="Title, prompt, category..."
              leftIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label="Module Domain"
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              options={[
                { value: 'All', label: 'All Domains' },
                { value: 'aptitude', label: 'Aptitude' },
                { value: 'technical', label: 'Technical CS' },
              ]}
            />
            <Select
              label="Publication Status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={['All', 'Published', 'Draft', 'Archived']}
            />
            <Select
              label="Difficulty"
              value={difficultyFilter}
              onChange={(e) => setDifficultyFilter(e.target.value)}
              options={['All', 'Easy', 'Medium', 'Hard', 'Beginner', 'Intermediate', 'Advanced']}
            />
          </Panel>

          {filteredQuestions.length === 0 ? (
            <EmptyState title="No questions match filters" />
          ) : (
            <div className="space-y-3">
              {filteredQuestions.map((q) => {
                const stats = usage[q.id];
                return (
                  <Panel key={q.id} padding="p-4" className="space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="space-y-1.5 min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Badge tone={q.status === 'Published' ? 'success' : q.status === 'Draft' ? 'warning' : 'neutral'}>
                            {q.status}
                          </Badge>
                          <Badge tone="copper">{q.domain === 'aptitude' ? 'Aptitude' : 'Technical'}</Badge>
                          <Badge tone="moss">{q.category}</Badge>
                          <Badge tone="neutral">{q.difficulty}</Badge>
                          <span className="font-mono text-[10px] text-ash">
                            v{q.version} • {q.questionType === 'multi' ? 'Multi-Select' : 'Single-Choice'} • {q.marks}m
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-chalk">{q.question}</p>
                        {stats && (
                          <p className="font-mono text-[11px] text-ash">
                            Usage: {stats.attempts} attempts •{' '}
                            <span className={stats.correctRate < 50 ? 'text-semantic-error font-semibold' : 'text-acidtext'}>
                              {stats.correctRate}% correct
                            </span>
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        <Button variant="ghost" size="sm" onClick={() => setPreviewItem(q)} leftIcon={<Eye className="h-3.5 w-3.5" />}>
                          Preview
                        </Button>
                        <Button variant="ghost" size="sm" onClick={() => openEditModal(q)} leftIcon={<Edit3 className="h-3.5 w-3.5" />}>
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={async () => {
                            await questionBankService.duplicateQuestion(q.id);
                            showToast({ title: 'Question Duplicated as Draft', type: 'info' });
                            load();
                          }}
                          leftIcon={<Copy className="h-3.5 w-3.5" />}
                        >
                          Duplicate
                        </Button>
                        {q.status !== 'Published' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<CheckCircle2 className="h-3.5 w-3.5" />}
                            onClick={async () => {
                              await questionBankService.setStatus(q.id, 'Published');
                              showToast({ title: 'Published to Student Bank', type: 'success' });
                              load();
                            }}
                          >
                            Publish
                          </Button>
                        ) : (
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<Archive className="h-3.5 w-3.5" />}
                            onClick={async () => {
                              await questionBankService.setStatus(q.id, 'Archived');
                              showToast({ title: 'Question Archived', type: 'info' });
                              load();
                            }}
                          >
                            Archive
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          aria-label="Delete question"
                          onClick={() => setDeleteTarget({ kind: 'mcq', id: q.id, title: q.title })}
                        >
                          <Trash2 className="h-4 w-4 text-semantic-error" />
                        </Button>
                      </div>
                    </div>
                  </Panel>
                );
              })}
            </div>
          )}
        </>
      )}

      {activeTab === 'collections' && (
        <Panel className="space-y-3">
          {collections.map((c) => (
            <div key={c.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-chalk">{c.name}</p>
                <p className="text-xs text-ash">{c.description} • {c.questionIds.length} question(s)</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={async () => {
                  await questionBankService.deleteCollection(c.id);
                  load();
                }}
              >
                <Trash2 className="h-4 w-4 text-semantic-error" />
              </Button>
            </div>
          ))}
        </Panel>
      )}

      {activeTab === 'issues' && (
        <Panel className="space-y-3">
          {issues.length === 0 ? (
            <EmptyState title="No reported question quality issues" />
          ) : (
            issues.map((iss) => (
              <div key={iss.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <Badge tone={iss.status === 'Open' ? 'warning' : 'success'}>{iss.status}</Badge>
                  <p className="text-sm font-medium text-chalk mt-1">Question ID: {iss.questionId}</p>
                  <p className="text-ash">{iss.reason} • Reported by {iss.reportedBy}</p>
                </div>
                {iss.status === 'Open' && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={async () => {
                      await questionBankService.resolveIssue(iss.id);
                      showToast({ title: 'Issue Resolved', type: 'success' });
                      load();
                    }}
                  >
                    Mark Resolved
                  </Button>
                )}
              </div>
            ))
          )}
        </Panel>
      )}

      {activeTab === 'coding' && (
        <Panel className="space-y-3">
          {codingProblems.map((p) => (
            <div key={p.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-sm font-semibold text-chalk">{p.title}</p>
                  <Badge tone={p.status === 'Archived' ? 'neutral' : 'success'}>{p.status || 'Published'}</Badge>
                  <Badge tone="copper">{p.marks || 10} pts</Badge>
                </div>
                <p className="font-mono text-[11px] text-ash mt-1">
                  {p.topic} • {p.difficulty} • Hidden Cases: {p.hiddenTestCases?.length || 0} • Limits: {p.timeLimitMs || 1500}ms / {p.memoryLimitMb || 256}MB
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await codingService.setProblemStatus(p.id, p.status === 'Archived' ? 'Published' : 'Archived');
                    load();
                  }}
                >
                  {p.status === 'Archived' ? 'Publish' : 'Archive'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${p.title}`}
                  onClick={() => setDeleteTarget({ kind: 'coding', id: p.id, title: p.title })}
                >
                  <Trash2 className="h-4 w-4 text-semantic-error" />
                </Button>
              </div>
            </div>
          ))}
        </Panel>
      )}

      {activeTab === 'sql' && (
        <Panel className="space-y-3">
          {sqlProblems.map((p) => (
            <div key={p.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-semibold text-chalk">{p.title}</p>
                  <Badge tone={p.status === 'Archived' ? 'neutral' : 'success'}>{p.status || 'Published'}</Badge>
                </div>
                <p className="font-mono text-[11px] text-ash mt-1">{p.topic} • {p.difficulty}</p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await sqlService.setProblemStatus(p.id, p.status === 'Archived' ? 'Published' : 'Archived');
                    load();
                  }}
                >
                  {p.status === 'Archived' ? 'Publish' : 'Archive'}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete ${p.title}`}
                  onClick={() => setDeleteTarget({ kind: 'sql', id: p.id, title: p.title })}
                >
                  <Trash2 className="h-4 w-4 text-semantic-error" />
                </Button>
              </div>
            </div>
          ))}
        </Panel>
      )}

      {/* Structured Create/Edit MCQ Modal */}
      <Modal
        open={editorOpen}
        onClose={() => setEditorOpen(false)}
        title={editingId ? 'Edit Question Bank Entry' : 'Create Question Bank Entry'}
      >
        <div className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Assessment Domain"
              value={form.domain}
              onChange={(e) => handleDomainSwitch(e.target.value as QuestionDomain)}
              options={[
                { value: 'aptitude', label: 'Aptitude' },
                { value: 'technical', label: 'Technical CS' },
              ]}
            />
            <Select
              label="Category / Subject"
              value={form.category}
              onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
              options={categoryOptions}
            />
            <Select
              label="Difficulty"
              value={form.difficulty}
              onChange={(e) => setForm((p) => ({ ...p, difficulty: e.target.value as DifficultyLevel }))}
              options={difficultyOptions}
            />
            <Select
              label="Question Type"
              value={form.questionType}
              onChange={(e) =>
                setForm((p) => ({
                  ...p,
                  questionType: e.target.value as QuestionType,
                  correctIndices: e.target.value === 'single' ? [p.correctIndices[0] ?? 0] : p.correctIndices,
                }))
              }
              options={[
                { value: 'single', label: 'Single Correct Option' },
                { value: 'multi', label: 'Multiple Correct Options' },
              ]}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Short Title"
              placeholder="e.g., HashMap Collision Resolution"
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
            />
            <Input
              label="Topic"
              placeholder="e.g., Hashing"
              value={form.topic}
              onChange={(e) => setForm((p) => ({ ...p, topic: e.target.value }))}
            />
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-ash mb-1.5">
              Question Prompt
            </label>
            <textarea
              rows={3}
              value={form.question}
              onChange={(e) => setForm((p) => ({ ...p, question: e.target.value }))}
              placeholder="Enter clear, unambiguous question text..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
            />
          </div>

          <div className="space-y-2">
            <p className="font-mono text-[11px] uppercase text-copper">
              Options (Check {form.questionType === 'single' ? 'the' : 'all'} correct answer{form.questionType === 'multi' ? 's' : ''})
            </p>
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type={form.questionType === 'single' ? 'radio' : 'checkbox'}
                  name="correctOption"
                  checked={form.correctIndices.includes(idx)}
                  onChange={() => toggleCorrectIdx(idx)}
                  aria-label={`Mark Option ${String.fromCharCode(65 + idx)} correct`}
                />
                <span className="font-mono text-xs text-ash w-5">{String.fromCharCode(65 + idx)}.</span>
                <input
                  type="text"
                  value={form.options[idx] || ''}
                  onChange={(e) => {
                    const nextOpts = [...form.options];
                    nextOpts[idx] = e.target.value;
                    setForm((p) => ({ ...p, options: nextOpts }));
                  }}
                  placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                  className="flex-1 rounded border border-bordergrey bg-carbon px-3 py-1.5 text-xs sm:text-sm text-chalk"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="block text-xs font-mono uppercase tracking-wider text-ash mb-1.5">
              Answer Explanation (Shown only after submission)
            </label>
            <textarea
              rows={2}
              value={form.explanation}
              onChange={(e) => setForm((p) => ({ ...p, explanation: e.target.value }))}
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <Input
              label="Marks"
              type="number"
              value={String(form.marks)}
              onChange={(e) => setForm((p) => ({ ...p, marks: Number(e.target.value) }))}
            />
            <Input
              label="Negative Marks"
              type="number"
              value={String(form.negativeMarks)}
              onChange={(e) => setForm((p) => ({ ...p, negativeMarks: Number(e.target.value) }))}
            />
            <Select
              label="Status"
              value={form.status}
              onChange={(e) => setForm((p) => ({ ...p, status: e.target.value as QuestionPublicationStatus }))}
              options={['Published', 'Draft', 'Archived']}
            />
          </div>

          <Input
            label="Tags (Comma-separated)"
            value={tagsText}
            onChange={(e) => setTagsText(e.target.value)}
            placeholder="dsa, algorithms, placement"
          />

          <div className="flex flex-wrap justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button variant="outline" loading={saving} onClick={() => handleSaveMcq('Draft')}>
              Save as Draft
            </Button>
            <Button variant="acid" loading={saving} onClick={() => handleSaveMcq('Published')}>
              {editingId ? 'Save & Update' : 'Publish Question'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Preview Modal */}
      <Modal open={Boolean(previewItem)} onClose={() => setPreviewItem(null)} title="Student Question Preview">
        {previewItem && (
          <div className="space-y-4">
            <div className="flex flex-wrap gap-2">
              <Badge tone="copper">{previewItem.category}</Badge>
              <Badge tone="neutral">{previewItem.difficulty}</Badge>
              <Badge tone="acid">{previewItem.status}</Badge>
            </div>
            <p className="text-sm font-semibold text-chalk">{previewItem.question}</p>
            <div className="space-y-2">
              {previewItem.options.map((opt, idx) => {
                const isCorrect = previewItem.correctIndices.includes(idx);
                return (
                  <div
                    key={opt}
                    className={`rounded border p-2.5 text-xs flex justify-between ${
                      isCorrect ? 'border-semantic-success bg-semantic-success/10 text-chalk' : 'border-bordergrey bg-carbon text-ash'
                    }`}
                  >
                    <span>{String.fromCharCode(65 + idx)}. {opt}</span>
                    {isCorrect && <Badge tone="success">Key</Badge>}
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-ash border-l-2 border-acidtext pl-3">{previewItem.explanation}</p>
          </div>
        )}
      </Modal>

      {/* Bulk Import Modal (CSV / JSON) */}
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Bulk Question Import (CSV / JSON)">
        <div className="space-y-4">
          <div className="flex gap-2">
            <Button variant={importMode === 'json' ? 'acid' : 'outline'} size="sm" onClick={() => setImportMode('json')}>
              JSON Array
            </Button>
            <Button variant={importMode === 'csv' ? 'acid' : 'outline'} size="sm" onClick={() => setImportMode('csv')}>
              CSV / Excel Export
            </Button>
          </div>
          <textarea
            rows={8}
            value={importMode === 'json' ? importJson : importCsv}
            onChange={(e) => (importMode === 'json' ? setImportJson(e.target.value) : setImportCsv(e.target.value))}
            className="w-full rounded border border-bordergrey bg-carbon p-3 font-mono text-xs text-chalk"
          />
          {importReport && (
            <div className="rounded border border-bordergrey bg-elevated p-3 text-xs space-y-1.5">
              <p className="font-semibold text-acidtext">
                Imported: {importReport.imported} • Rejected: {importReport.rejected.length}
              </p>
              {importReport.rejected.map((r) => (
                <p key={r.index} className="text-semantic-error">
                  Row #{r.index}: {r.reason}
                </p>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setImportOpen(false)}>Close</Button>
            <Button variant="acid" onClick={handleBulkImport}>Validate & Import</Button>
          </div>
        </div>
      </Modal>

      {/* Collection Creator Modal */}
      <Modal open={colOpen} onClose={() => setColOpen(false)} title="Save Filtered Questions as Collection">
        <div className="space-y-4">
          <Input label="Collection Name" value={colName} onChange={(e) => setColName(e.target.value)} placeholder="e.g., Campus Hiring Aptitude Set A" />
          <Input label="Description" value={colDesc} onChange={(e) => setColDesc(e.target.value)} placeholder="Includes current filtered bank subset" />
          <p className="text-xs text-ash">Captures the {filteredQuestions.slice(0, 10).length} top matching questions into a reusable collection.</p>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setColOpen(false)}>Cancel</Button>
            <Button
              variant="acid"
              onClick={async () => {
                try {
                  await questionBankService.createCollection({
                    name: colName,
                    description: colDesc,
                    questionIds: filteredQuestions.slice(0, 10).map((q) => q.id),
                  });
                  setColOpen(false);
                  setColName('');
                  showToast({ title: 'Question Collection Created', type: 'success' });
                  load();
                } catch (err) {
                  showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
                }
              }}
            >
              Save Collection
            </Button>
          </div>
        </div>
      </Modal>

      {/* Coding / SQL Problem Create Modal */}
      <Modal
        open={problemModalOpen}
        onClose={() => setProblemModalOpen(false)}
        title={`Configure ${activeTab === 'coding' ? 'Coding Challenge' : 'SQL Challenge'}`}
      >
        <div className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <Input label="Title" value={probTitle} onChange={(e) => setProbTitle(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Topic" value={probTopic} onChange={(e) => setProbTopic(e.target.value)} />
            <Select
              label="Difficulty"
              value={probDifficulty}
              onChange={(e) => setProbDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
              options={['Easy', 'Medium', 'Hard']}
            />
          </div>
          {activeTab === 'coding' && (
            <>
              <div className="grid grid-cols-3 gap-2">
                <Input label="Time (ms)" type="number" value={String(probTimeMs)} onChange={(e) => setProbTimeMs(Number(e.target.value))} />
                <Input label="Memory (MB)" type="number" value={String(probMemoryMb)} onChange={(e) => setProbMemoryMb(Number(e.target.value))} />
                <Input label="Marks" type="number" value={String(probMarks)} onChange={(e) => setProbMarks(Number(e.target.value))} />
              </div>
              <div className="space-y-1.5">
                <p className="font-mono text-[10px] uppercase text-ash">Supported Languages</p>
                <div className="flex flex-wrap gap-2 text-xs">
                  {['javascript', 'python', 'java', 'cpp', 'c'].map((lang) => (
                    <label key={lang} className="inline-flex items-center gap-1.5 rounded border border-bordergrey bg-carbon px-2.5 py-1 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={probLanguages.includes(lang)}
                        onChange={(e) =>
                          setProbLanguages((prev) =>
                            e.target.checked ? [...prev, lang] : prev.filter((x) => x !== lang)
                          )
                        }
                      />
                      <span>{lang}</span>
                    </label>
                  ))}
                </div>
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-copper mb-1">
                  Hidden Test Cases (Protected from Student Client; input =&gt; expected per line)
                </label>
                <textarea
                  rows={2}
                  value={probHiddenCasesText}
                  onChange={(e) => setProbHiddenCasesText(e.target.value)}
                  className="w-full rounded border border-bordergrey bg-carbon p-2 font-mono text-xs text-chalk"
                />
              </div>
            </>
          )}
          <textarea
            rows={3}
            value={probDesc}
            onChange={(e) => setProbDesc(e.target.value)}
            placeholder="Problem description..."
            className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setProblemModalOpen(false)}>Cancel</Button>
            <Button variant="acid" onClick={handleCreateCodingOrSql}>Save Challenge</Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Bank Item?"
        description={`Confirm deleting "${deleteTarget?.title || ''}". Historical student attempt snapshots remain intact.`}
        confirmLabel="Delete Permanently"
        variant="danger"
        onConfirm={handleConfirmDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}
