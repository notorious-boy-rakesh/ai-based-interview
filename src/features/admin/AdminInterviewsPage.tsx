import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, Plus, Sliders } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';
import { ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { interviewService } from '@/services/interviewService';
import { InterviewReport, InterviewTemplateConfig, InterviewType, TechnicalDifficulty } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';
import { hasAdminPermission } from '@/utils/permissions';

export function AdminInterviewsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = hasAdminPermission(user, 'manage_interviews');

  const [templates, setTemplates] = useState<InterviewTemplateConfig[]>([]);
  const [reports, setReports] = useState<InterviewReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('templates');

  // Template modal
  const [tplOpen, setTplOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [type, setType] = useState<InterviewType>('Technical');
  const [topic, setTopic] = useState('Data Structures & Algorithms');
  const [difficulty, setDifficulty] = useState<TechnicalDifficulty>('Intermediate');
  const [questionCount, setQuestionCount] = useState(3);
  const [durationMinutes, setDurationMinutes] = useState(15);
  const [wTech, setWTech] = useState(40);
  const [wComm, setWComm] = useState(20);
  const [wConf, setWConf] = useState(15);
  const [wRel, setWRel] = useState(25);
  const [status, setStatus] = useState<'Published' | 'Draft'>('Published');

  // Supplementary feedback modal
  const [feedbackReport, setFeedbackReport] = useState<InterviewReport | null>(null);
  const [suppText, setSuppText] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await interviewService.getAdminInterviewConsole();
      setTemplates(res.templates);
      setReports(res.reports);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load interview configuration.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const openEditTemplate = (t: InterviewTemplateConfig) => {
    setEditingId(t.id);
    setTitle(t.title);
    setType(t.type);
    setTopic(t.topic);
    setDifficulty(t.difficulty);
    setQuestionCount(t.questionCount);
    setDurationMinutes(t.durationMinutes);
    setWTech(t.weights.technicalKnowledge);
    setWComm(t.weights.communication);
    setWConf(t.weights.confidence);
    setWRel(t.weights.relevance);
    setStatus(t.status);
    setTplOpen(true);
  };

  const handleSaveTemplate = async () => {
    try {
      await interviewService.upsertTemplate({
        id: editingId,
        title,
        type,
        topic,
        difficulty,
        questionCount,
        durationMinutes,
        weights: {
          technicalKnowledge: wTech,
          communication: wComm,
          confidence: wConf,
          relevance: wRel,
        },
        customPrompts: [],
        status,
      });
      setTplOpen(false);
      showToast({ title: 'Interview Template Saved', type: 'success' });
      await load();
    } catch (err) {
      showToast({ title: 'Validation Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const handleSaveFeedback = async () => {
    if (!feedbackReport) return;
    try {
      await interviewService.addSupplementaryFeedback(feedbackReport.id, suppText);
      setFeedbackReport(null);
      setSuppText('');
      showToast({ title: 'Supplementary Interview Feedback Sent', type: 'success' });
      await load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="AI Interview Administration"
          title="Mock Interview Templates, Rubrics & Session Reports"
          subtitle="Configure evaluation criteria weights across Technical, HR, and Resume-Based panels and add mentor feedback."
        />
        {canManage && (
          <Button
            variant="acid"
            size="sm"
            leftIcon={<Plus className="h-4 w-4" />}
            onClick={() => {
              setEditingId(undefined);
              setTitle('');
              setTplOpen(true);
            }}
          >
            New Interview Template
          </Button>
        )}
      </EditorialReveal>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        layoutId="admin-interview-tabs"
        tabs={[
          { id: 'templates', label: 'Interview Templates & Rubrics', count: templates.length },
          { id: 'sessions', label: 'Student Session Reports', count: reports.length },
        ]}
      />

      {activeTab === 'templates' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {templates.map((t) => (
            <Panel key={t.id} className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <Badge tone={t.status === 'Published' ? 'success' : 'warning'}>{t.status}</Badge>
                <Badge tone="copper">{t.type} • {t.difficulty}</Badge>
              </div>
              <h3 className="font-display text-lg font-bold text-chalk">{t.title}</h3>
              <p className="text-xs text-ash">
                Topic: {t.topic} • {t.questionCount} questions • {t.durationMinutes} min
              </p>
              <div className="rounded border border-bordergrey bg-carbon p-3 grid grid-cols-4 gap-2 text-center font-mono text-[11px]">
                <div><span className="text-ash block">Tech</span><span className="text-acidtext font-bold">{t.weights.technicalKnowledge}%</span></div>
                <div><span className="text-ash block">Comm</span><span className="text-chalk font-bold">{t.weights.communication}%</span></div>
                <div><span className="text-ash block">Relv</span><span className="text-chalk font-bold">{t.weights.relevance}%</span></div>
                <div><span className="text-ash block">Conf</span><span className="text-copper font-bold">{t.weights.confidence}%</span></div>
              </div>
              {canManage && (
                <Button variant="outline" size="sm" leftIcon={<Sliders className="h-3.5 w-3.5" />} onClick={() => openEditTemplate(t)}>
                  Configure Weights & Rules
                </Button>
              )}
            </Panel>
          ))}
        </div>
      )}

      {activeTab === 'sessions' && (
        <Panel className="space-y-3">
          {reports.map((r) => (
            <div key={r.id} className="rounded border border-bordergrey bg-carbon p-4 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold text-chalk">
                    {r.studentName || 'Candidate'} — {r.type}: {r.topic}
                  </p>
                  <p className="font-mono text-xs text-ash">
                    Score {r.overallScore}% (Tech {r.dimensions.technicalKnowledge}% • Comm {r.dimensions.communication}%) • {formatDateTime(r.createdAt)}
                  </p>
                </div>
                {canManage && (
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                    onClick={() => {
                      setFeedbackReport(r);
                      setSuppText(r.adminSupplementaryFeedback || '');
                    }}
                  >
                    {r.adminSupplementaryFeedback ? 'Edit Feedback' : 'Add Supplementary Feedback'}
                  </Button>
                )}
              </div>
              {r.adminSupplementaryFeedback && (
                <p className="text-xs text-acidtext border-l-2 border-acidtext pl-3">
                  Admin Note ({r.evaluatedByAdmin}): {r.adminSupplementaryFeedback}
                </p>
              )}
            </div>
          ))}
        </Panel>
      )}

      <Modal open={tplOpen} onClose={() => setTplOpen(false)} title="Configure Interview Template">
        <div className="space-y-3.5">
          <Input label="Template Title" value={title} onChange={(e) => setTitle(e.target.value)} />
          <div className="grid grid-cols-2 gap-3">
            <Select label="Type" value={type} onChange={(e) => setType(e.target.value as InterviewType)} options={['Technical', 'HR', 'Resume-Based']} />
            <Select label="Difficulty" value={difficulty} onChange={(e) => setDifficulty(e.target.value as TechnicalDifficulty)} options={['Beginner', 'Intermediate', 'Advanced']} />
            <Input label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} />
            <Select label="Status" value={status} onChange={(e) => setStatus(e.target.value as 'Published' | 'Draft')} options={['Published', 'Draft']} />
            <Input label="Questions" type="number" value={String(questionCount)} onChange={(e) => setQuestionCount(Number(e.target.value))} />
            <Input label="Duration (min)" type="number" value={String(durationMinutes)} onChange={(e) => setDurationMinutes(Number(e.target.value))} />
          </div>
          <p className="font-mono text-[10px] uppercase text-copper">
            Evaluation Rubric Weights (Must sum to 100%, current: {wTech + wComm + wConf + wRel}%)
          </p>
          <div className="grid grid-cols-4 gap-2">
            <Input label="Tech %" type="number" value={String(wTech)} onChange={(e) => setWTech(Number(e.target.value))} />
            <Input label="Comm %" type="number" value={String(wComm)} onChange={(e) => setWComm(Number(e.target.value))} />
            <Input label="Relv %" type="number" value={String(wRel)} onChange={(e) => setWRel(Number(e.target.value))} />
            <Input label="Conf %" type="number" value={String(wConf)} onChange={(e) => setWConf(Number(e.target.value))} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setTplOpen(false)}>Cancel</Button>
            <Button variant="acid" onClick={handleSaveTemplate}>Save Template</Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(feedbackReport)} onClose={() => setFeedbackReport(null)} title="Supplementary Admin Interview Feedback">
        {feedbackReport && (
          <div className="space-y-4">
            <p className="text-xs text-ash">
              {feedbackReport.studentName} • {feedbackReport.type}: {feedbackReport.topic} ({feedbackReport.overallScore}%)
            </p>
            <textarea
              rows={4}
              value={suppText}
              onChange={(e) => setSuppText(e.target.value)}
              placeholder="Write supplementary coaching feedback for the candidate..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setFeedbackReport(null)}>Cancel</Button>
              <Button variant="acid" onClick={handleSaveFeedback}>Send & Attach Feedback</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
