import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Plus, Search, Trash2 } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AnimatedCounter, EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { ErrorState, SimulationNotice, WorkspaceSkeleton } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { adminService } from '@/services/adminService';
import {
  AptitudeCategory,
  AptitudeQuestion,
  CodingProblem,
  CohortStudentRecord,
  SqlProblem,
  TechnicalQuestion,
} from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

interface AdminData {
  students: CohortStudentRecord[];
  aptitude: AptitudeQuestion[];
  technical: TechnicalQuestion[];
  coding: CodingProblem[];
  sql: SqlProblem[];
}

export function AdminConsolePage() {
  const { showToast } = useToast();
  const [data, setData] = useState<AdminData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('users');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');

  // Create modals
  const [createOpen, setCreateOpen] = useState(false);
  const [formTitle, setFormTitle] = useState('');
  const [formCategory, setFormCategory] = useState('Quantitative Aptitude');
  const [formDifficulty, setFormDifficulty] = useState<'Easy' | 'Medium' | 'Hard'>('Medium');
  const [formDetail, setFormDetail] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setData(await adminService.getDashboardData());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !data) return <ErrorState message={error} onRetry={load} />;

  const filteredStudents = data.students.filter((s) => {
    const matchStatus = statusFilter === 'All' || s.status === statusFilter;
    const term = search.trim().toLowerCase();
    const matchSearch =
      !term ||
      s.fullName.toLowerCase().includes(term) ||
      s.email.toLowerCase().includes(term) ||
      s.department.toLowerCase().includes(term);
    return matchStatus && matchSearch;
  });

  const avgProgress = data.students.length
    ? Math.round(data.students.reduce((sum, s) => sum + s.overallProgress, 0) / data.students.length)
    : 0;

  const handleToggleStatus = async (studentId: string) => {
    const updated = await adminService.toggleStudentStatus(studentId);
    setData((prev) => (prev ? { ...prev, students: updated } : prev));
    showToast({ title: 'User Status Updated (Local Demo)', type: 'success' });
  };

  const handleCreateItem = async () => {
    if (!formTitle.trim()) {
      showToast({ title: 'Enter a title or question prompt', type: 'warning' });
      return;
    }

    if (activeTab === 'aptitude') {
      const next = await adminService.addAptitudeQuestion({
        category: formCategory as AptitudeCategory,
        topic: 'Custom Demo Topic',
        difficulty: formDifficulty,
        question: formTitle.trim(),
        options: ['Option A', 'Option B', 'Option C', 'Option D'],
        correctIndex: 0,
        explanation: formDetail.trim() || 'Added in admin CRUD demonstration.',
      });
      setData((p) => (p ? { ...p, aptitude: next } : p));
    } else if (activeTab === 'technical') {
      const next = await adminService.addTechnicalQuestion({
        topicId: 'data-structures',
        topic: formCategory,
        difficulty: formDifficulty === 'Easy' ? 'Beginner' : formDifficulty === 'Hard' ? 'Advanced' : 'Intermediate',
        question: formTitle.trim(),
        options: ['Choice A', 'Choice B', 'Choice C', 'Choice D'],
        correctIndex: 0,
        explanation: formDetail.trim() || 'Added in admin CRUD demonstration.',
      });
      setData((p) => (p ? { ...p, technical: next } : p));
    } else if (activeTab === 'coding') {
      const next = await adminService.addCodingProblem({
        title: formTitle.trim(),
        difficulty: formDifficulty,
        topic: formCategory,
        description: formDetail.trim() || 'Algorithmic problem added via Admin console.',
      });
      setData((p) => (p ? { ...p, coding: next } : p));
    } else if (activeTab === 'sql') {
      const next = await adminService.addSqlProblem({
        title: formTitle.trim(),
        difficulty: formDifficulty,
        topic: 'SELECT',
        description: formDetail.trim() || 'SQL query challenge added via Admin console.',
        tableName: 'records',
      });
      setData((p) => (p ? { ...p, sql: next } : p));
    }

    setCreateOpen(false);
    setFormTitle('');
    setFormDetail('');
    showToast({ title: 'Item Added to Local Bank', type: 'success' });
  };

  return (
    <div className="space-y-6">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Module 10 / Administration"
          title="Administration & Content Console"
          subtitle="Manage registered candidate records, track cohort activity, and perform local CRUD on question and problem banks."
        />
      </EditorialReveal>

      <SimulationNotice
        label="Local Admin CRUD"
        message="All user status toggles and content additions/deletions persist locally in browser storage."
      />

      {/* Operational KPI Strip */}
      <Panel surface="elevated" className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div>
          <p className="font-mono text-[10px] uppercase text-ash">Registered Users</p>
          <p className="font-mono text-2xl font-bold text-acidtext mt-1">
            <AnimatedCounter value={data.students.length} />
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase text-ash">Cohort Avg Progress</p>
          <p className="font-mono text-2xl font-bold text-copper mt-1">
            <AnimatedCounter value={avgProgress} suffix="%" />
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase text-ash">Aptitude Items</p>
          <p className="font-mono text-2xl font-bold text-chalk mt-1">
            <AnimatedCounter value={data.aptitude.length} />
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase text-ash">Technical Items</p>
          <p className="font-mono text-2xl font-bold text-chalk mt-1">
            <AnimatedCounter value={data.technical.length} />
          </p>
        </div>
        <div>
          <p className="font-mono text-[10px] uppercase text-ash">Coding + SQL</p>
          <p className="font-mono text-2xl font-bold text-chalk mt-1">
            <AnimatedCounter value={data.coding.length + data.sql.length} />
          </p>
        </div>
      </Panel>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          layoutId="admin-tabs"
          tabs={[
            { id: 'users', label: 'Users', count: data.students.length },
            { id: 'aptitude', label: 'Aptitude', count: data.aptitude.length },
            { id: 'technical', label: 'Technical', count: data.technical.length },
            { id: 'coding', label: 'Coding', count: data.coding.length },
            { id: 'sql', label: 'SQL', count: data.sql.length },
          ]}
        />

        {activeTab !== 'users' && (
          <Button
            variant="acid"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setFormCategory(activeTab === 'aptitude' ? 'Quantitative Aptitude' : 'Data Structures');
              setCreateOpen(true);
            }}
          >
            Add Item
          </Button>
        )}
      </div>

      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.18 }}
        >
          {activeTab === 'users' && (
        <Panel className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Search Candidates"
              placeholder="Name, email, or department..."
              leftIcon={<Search className="h-4 w-4" />}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <Select
              label="Status Filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={['All', 'Active', 'Needs Attention']}
            />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-bordergrey font-mono text-[11px] uppercase text-ash">
                  <th className="py-2.5 pr-4">Candidate</th>
                  <th className="py-2.5 pr-4">Department</th>
                  <th className="py-2.5 pr-4">Progress</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 pr-4">Last Active</th>
                  <th className="py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bordergrey">
                {filteredStudents.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-chalk">{s.fullName}</p>
                      <p className="font-mono text-[11px] text-ash">{s.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-ash">{s.department}</td>
                    <td className="py-3 pr-4 font-mono text-acidtext">{s.overallProgress}%</td>
                    <td className="py-3 pr-4">
                      <Badge tone={s.status === 'Active' ? 'success' : 'warning'}>{s.status}</Badge>
                    </td>
                    <td className="py-3 pr-4 text-ash">{formatDateTime(s.lastActive)}</td>
                    <td className="py-3 text-right">
                      <Button variant="outline" size="sm" onClick={() => handleToggleStatus(s.id)}>
                        Toggle Status
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      )}

      {activeTab === 'aptitude' && (
        <Panel className="space-y-3">
          {data.aptitude.map((q) => (
            <div key={q.id} className="rounded border border-bordergrey bg-carbon p-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex gap-2 mb-1.5">
                  <Badge tone="copper">{q.category}</Badge>
                  <Badge tone="neutral">{q.difficulty}</Badge>
                </div>
                <p className="text-sm text-chalk">{q.question}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${q.id}`}
                onClick={async () => {
                  const next = await adminService.deleteAptitudeQuestion(q.id);
                  setData((p) => (p ? { ...p, aptitude: next } : p));
                  showToast({ title: 'Aptitude Item Deleted', type: 'info' });
                }}
              >
                <Trash2 className="h-4 w-4 text-semantic-error" />
              </Button>
            </div>
          ))}
        </Panel>
      )}

      {activeTab === 'technical' && (
        <Panel className="space-y-3">
          {data.technical.map((q) => (
            <div key={q.id} className="rounded border border-bordergrey bg-carbon p-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex gap-2 mb-1.5">
                  <Badge tone="acid">{q.topic}</Badge>
                  <Badge tone="neutral">{q.difficulty}</Badge>
                </div>
                <p className="text-sm text-chalk">{q.question}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${q.id}`}
                onClick={async () => {
                  const next = await adminService.deleteTechnicalQuestion(q.id);
                  setData((p) => (p ? { ...p, technical: next } : p));
                  showToast({ title: 'Technical Item Deleted', type: 'info' });
                }}
              >
                <Trash2 className="h-4 w-4 text-semantic-error" />
              </Button>
            </div>
          ))}
        </Panel>
      )}

      {activeTab === 'coding' && (
        <Panel className="space-y-3">
          {data.coding.map((p) => (
            <div key={p.id} className="rounded border border-bordergrey bg-carbon p-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex gap-2 mb-1.5">
                  <Badge tone="copper">{p.topic}</Badge>
                  <Badge tone="neutral">{p.difficulty}</Badge>
                </div>
                <p className="text-sm font-semibold text-chalk">{p.title}</p>
                <p className="text-xs text-ash mt-0.5">{p.description}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${p.title}`}
                onClick={async () => {
                  const next = await adminService.deleteCodingProblem(p.id);
                  setData((prev) => (prev ? { ...prev, coding: next } : prev));
                  showToast({ title: 'Coding Problem Deleted', type: 'info' });
                }}
              >
                <Trash2 className="h-4 w-4 text-semantic-error" />
              </Button>
            </div>
          ))}
        </Panel>
      )}

      {activeTab === 'sql' && (
        <Panel className="space-y-3">
          {data.sql.map((p) => (
            <div key={p.id} className="rounded border border-bordergrey bg-carbon p-4 flex items-start justify-between gap-4">
              <div>
                <div className="flex gap-2 mb-1.5">
                  <Badge tone="acid">{p.topic}</Badge>
                  <Badge tone="neutral">{p.difficulty}</Badge>
                </div>
                <p className="text-sm font-semibold text-chalk">{p.title}</p>
                <p className="text-xs text-ash mt-0.5">{p.description}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                aria-label={`Delete ${p.title}`}
                onClick={async () => {
                  const next = await adminService.deleteSqlProblem(p.id);
                  setData((prev) => (prev ? { ...prev, sql: next } : prev));
                  showToast({ title: 'SQL Problem Deleted', type: 'info' });
                }}
              >
                <Trash2 className="h-4 w-4 text-semantic-error" />
              </Button>
            </div>
          ))}
        </Panel>
      )}
        </motion.div>
      </AnimatePresence>

      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title={`Add ${activeTab.toUpperCase()} Item (Local Demo)`}
      >
        <div className="space-y-4">
          <Input
            label={activeTab === 'coding' || activeTab === 'sql' ? 'Problem Title' : 'Question Prompt'}
            value={formTitle}
            onChange={(e) => setFormTitle(e.target.value)}
            placeholder="Enter title or question text..."
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Category / Topic"
              value={formCategory}
              onChange={(e) => setFormCategory(e.target.value)}
            />
            <Select
              label="Difficulty"
              value={formDifficulty}
              onChange={(e) => setFormDifficulty(e.target.value as 'Easy' | 'Medium' | 'Hard')}
              options={['Easy', 'Medium', 'Hard']}
            />
          </div>
          <Input
            label={activeTab === 'coding' || activeTab === 'sql' ? 'Description' : 'Explanation'}
            value={formDetail}
            onChange={(e) => setFormDetail(e.target.value)}
            placeholder="Additional details..."
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button variant="acid" onClick={handleCreateItem}>Save Item</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
