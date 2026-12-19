import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, Copy, Eye, Plus, RotateCcw, Trash2 } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { APTITUDE_TOPICS_META } from '@/data/mock/aptitude';
import { TECHNICAL_TOPICS } from '@/data/mock/technical';
import { adminOpsService } from '@/services/adminOpsService';
import { assessmentService, CreateAssessmentInput } from '@/services/assessmentService';
import { AptitudeAttempt, AssessmentBlueprint, CohortStudentRecord, StudentBatch, StudentGroup } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';
import { hasAdminPermission } from '@/utils/permissions';

export function AdminAssessmentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = hasAdminPermission(user, 'manage_assessments');

  const [assessments, setAssessments] = useState<AssessmentBlueprint[]>([]);
  const [batches, setBatches] = useState<StudentBatch[]>([]);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [students, setStudents] = useState<CohortStudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [moduleType, setModuleType] = useState<AssessmentBlueprint['moduleType']>('aptitude');
  const [category, setCategory] = useState('Quantitative Aptitude');
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [questionCount, setQuestionCount] = useState(5);
  const [maxMarks, setMaxMarks] = useState(10);
  const [negativeMarkingPerWrong, setNegativeMarkingPerWrong] = useState(0);
  const [assignedScope, setAssignedScope] = useState<AssessmentBlueprint['assignedScope']>('all');
  const [assignedId, setAssignedId] = useState('');
  const [deadline, setDeadline] = useState('2027-06-30T23:59');
  const [status, setStatus] = useState<AssessmentBlueprint['status']>('Published');
  const [saving, setSaving] = useState(false);

  const [participationData, setParticipationData] = useState<{
    assessment?: AssessmentBlueprint;
    attempts: AptitudeAttempt[];
  } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [asms, bg] = await Promise.all([
        assessmentService.getAllForAdmin(),
        adminOpsService.getBatchesAndGroups(),
      ]);
      setAssessments(asms);
      setBatches(bg.batches);
      setGroups(bg.groups);
      setStudents(bg.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load assessments.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const openCreate = () => {
    setEditingId(null);
    setTitle('');
    setDescription('');
    setModuleType('aptitude');
    setCategory('Quantitative Aptitude');
    setDurationMinutes(15);
    setQuestionCount(5);
    setMaxMarks(10);
    setNegativeMarkingPerWrong(0);
    setAssignedScope('all');
    setAssignedId('');
    setDeadline('2027-06-30T23:59');
    setStatus('Published');
    setEditorOpen(true);
  };

  const openEdit = (a: AssessmentBlueprint) => {
    setEditingId(a.id);
    setTitle(a.title);
    setDescription(a.description);
    setModuleType(a.moduleType);
    setCategory(a.category);
    setDurationMinutes(a.durationMinutes);
    setQuestionCount(a.questionCount);
    setMaxMarks(a.maxMarks);
    setNegativeMarkingPerWrong(a.negativeMarkingPerWrong);
    setAssignedScope(a.assignedScope);
    setAssignedId(a.assignedIds[0] || '');
    setDeadline(a.deadline.slice(0, 16));
    setStatus(a.status);
    setEditorOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload: CreateAssessmentInput = {
        title,
        description,
        moduleType,
        category,
        durationMinutes,
        questionCount,
        maxMarks,
        negativeMarkingPerWrong,
        difficultyMix: { easy: 2, medium: Math.max(1, questionCount - 3), hard: 1 },
        assignedScope,
        assignedIds: assignedScope === 'all' ? [] : assignedId ? [assignedId] : [],
        availableFrom: new Date(Date.now() - 3600000).toISOString(),
        deadline: new Date(deadline).toISOString(),
        status,
      };
      if (editingId) {
        await assessmentService.updateAssessment(editingId, payload);
        showToast({ title: 'Assessment Blueprint Updated', type: 'success' });
      } else {
        await assessmentService.createAssessment(payload);
        showToast({ title: `Assessment ${status}`, type: 'success' });
      }
      setEditorOpen(false);
      await load();
    } catch (err) {
      showToast({ title: 'Validation Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const categoryOptions =
    moduleType === 'aptitude'
      ? APTITUDE_TOPICS_META.map((c) => c.category)
      : TECHNICAL_TOPICS.map((t) => t.name);

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Assessment Lifecycle Authority"
          title="Assessment Builder, Assignment & Deadlines"
          subtitle="Create timed blueprints, configure negative marking, target specific batches/groups/students, and inspect participation."
        />
        {canManage && (
          <Button variant="acid" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Build Assessment
          </Button>
        )}
      </EditorialReveal>

      {assessments.length === 0 ? (
        <EmptyState title="No assessment blueprints created yet" />
      ) : (
        <div className="space-y-3">
          {assessments.map((asm) => (
            <Panel key={asm.id} className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={asm.status === 'Published' ? 'success' : asm.status === 'Disabled' ? 'error' : 'warning'}>
                    {asm.status}
                  </Badge>
                  <Badge tone="copper">{asm.moduleType.toUpperCase()} • {asm.category}</Badge>
                  <Badge tone="moss">
                    Target: {asm.assignedScope === 'all' ? 'All Students' : `${asm.assignedScope} (${asm.assignedIds.join(', ') || 'None'})`}
                  </Badge>
                  <span className="font-mono text-[10px] text-ash">v{asm.version}</span>
                </div>
                <h3 className="font-display text-base sm:text-lg font-semibold text-chalk">{asm.title}</h3>
                <p className="text-xs text-ash">{asm.description}</p>
                <p className="font-mono text-[11px] text-ash flex items-center gap-2">
                  <CalendarClock className="h-3.5 w-3.5 text-copper" />
                  {asm.durationMinutes} min • {asm.questionCount} Qs • Max {asm.maxMarks} pts (-{asm.negativeMarkingPerWrong}/wrong) • Due {formatDateTime(asm.deadline)}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                  onClick={async () => setParticipationData(await assessmentService.getParticipationForAssessment(asm.id))}
                >
                  Participation
                </Button>
                {canManage && (
                  <>
                    <Button variant="ghost" size="sm" onClick={() => openEdit(asm)}>Edit</Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={async () => {
                        await assessmentService.duplicateAssessment(asm.id);
                        showToast({ title: 'Duplicated as Draft', type: 'info' });
                        load();
                      }}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                      onClick={async () => {
                        await assessmentService.reopenAssessment(asm.id, 7);
                        showToast({ title: 'Assessment Reopened (+7 days)', type: 'success' });
                        load();
                      }}
                    >
                      Reopen
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={async () => {
                        await assessmentService.setStatus(asm.id, asm.status === 'Published' ? 'Disabled' : 'Published');
                        load();
                      }}
                    >
                      {asm.status === 'Published' ? 'Disable' : 'Publish'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-label={`Delete ${asm.title}`}
                      onClick={async () => {
                        await assessmentService.deleteAssessment(asm.id);
                        showToast({ title: 'Assessment Deleted', type: 'info' });
                        load();
                      }}
                    >
                      <Trash2 className="h-3.5 w-3.5 text-semantic-error" />
                    </Button>
                  </>
                )}
              </div>
            </Panel>
          ))}
        </div>
      )}

      {/* Builder Modal */}
      <Modal open={editorOpen} onClose={() => setEditorOpen(false)} title={editingId ? 'Edit Assessment Blueprint' : 'Create Timed Assessment'}>
        <div className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
          <Input label="Assessment Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Instructions & objectives..."
            className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
          />
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Module Type"
              value={moduleType}
              onChange={(e) => setModuleType(e.target.value as AssessmentBlueprint['moduleType'])}
              options={[
                { value: 'aptitude', label: 'Aptitude' },
                { value: 'technical', label: 'Technical CS' },
                { value: 'mixed', label: 'Mixed Readiness' },
              ]}
            />
            <Select label="Primary Category" value={category} onChange={(e) => setCategory(e.target.value)} options={categoryOptions} />
            <Input label="Duration (Minutes)" type="number" value={String(durationMinutes)} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
            <Input label="Question Count" type="number" value={String(questionCount)} onChange={(e) => setQuestionCount(Number(e.target.value))} />
            <Input label="Max Marks" type="number" value={String(maxMarks)} onChange={(e) => setMaxMarks(Number(e.target.value))} />
            <Input label="Negative Marking" type="number" value={String(negativeMarkingPerWrong)} onChange={(e) => setNegativeMarkingPerWrong(Number(e.target.value))} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select
              label="Assignment Scope"
              value={assignedScope}
              onChange={(e) => {
                setAssignedScope(e.target.value as AssessmentBlueprint['assignedScope']);
                setAssignedId('');
              }}
              options={[
                { value: 'all', label: 'All Students' },
                { value: 'batch', label: 'Specific Batch' },
                { value: 'group', label: 'Specific Group' },
                { value: 'students', label: 'Individual Student' },
              ]}
            />
            {assignedScope === 'batch' && (
              <Select label="Select Batch" value={assignedId} onChange={(e) => setAssignedId(e.target.value)} options={batches.map((b) => ({ value: b.id, label: b.name }))} />
            )}
            {assignedScope === 'group' && (
              <Select label="Select Group" value={assignedId} onChange={(e) => setAssignedId(e.target.value)} options={groups.map((g) => ({ value: g.id, label: g.name }))} />
            )}
            {assignedScope === 'students' && (
              <Select label="Select Student" value={assignedId} onChange={(e) => setAssignedId(e.target.value)} options={students.map((s) => ({ value: s.id, label: s.fullName }))} />
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-mono uppercase text-ash mb-1">Deadline</label>
              <input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-xs text-chalk"
              />
            </div>
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as AssessmentBlueprint['status'])} options={['Published', 'Draft', 'Disabled', 'Archived']} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setEditorOpen(false)}>Cancel</Button>
            <Button variant="acid" loading={saving} onClick={handleSave}>Save Assessment</Button>
          </div>
        </div>
      </Modal>

      {/* Participation & Results Modal */}
      <Modal open={Boolean(participationData)} onClose={() => setParticipationData(null)} title={`Participation: ${participationData?.assessment?.title || ''}`}>
        {participationData && (
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {participationData.attempts.length === 0 ? (
              <p className="text-xs text-ash">No student submissions logged for this blueprint category yet.</p>
            ) : (
              participationData.attempts.map((att) => (
                <div key={att.id} className="rounded border border-bordergrey bg-carbon p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold text-chalk">{att.studentName || 'Student'}</p>
                    <p className="text-ash">{att.correctCount}/{att.totalQuestions} • {formatDateTime(att.submittedAt)}</p>
                  </div>
                  <Badge tone={att.score >= 70 ? 'success' : 'warning'}>{att.score}%</Badge>
                </div>
              ))
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
