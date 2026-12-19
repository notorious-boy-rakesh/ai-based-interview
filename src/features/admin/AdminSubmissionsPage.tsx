import { useCallback, useEffect, useState } from 'react';
import { Code2, Database, MessageSquare } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { Tabs } from '@/components/ui/Tabs';
import { adminService } from '@/services/adminService';
import { formatDateTime } from '@/utils/formatters';

type CohortSubmissions = Awaited<ReturnType<typeof adminService.getCohortSubmissions>>;

export function AdminSubmissionsPage() {
  const { showToast } = useToast();
  const [data, setData] = useState<CohortSubmissions | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('coding');

  const [guidanceTarget, setGuidanceTarget] = useState<{
    studentId: string;
    studentName: string;
    resourceType: 'coding' | 'sql' | 'aptitude' | 'interview';
    resourceId: string;
    title: string;
    snippet?: string;
  } | null>(null);
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await adminService.getCohortSubmissions());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load submissions.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !data) return <ErrorState message={error} onRetry={load} />;

  const handleSendGuidance = async () => {
    if (!guidanceTarget || !message.trim()) {
      showToast({ title: 'Write feedback guidance first', type: 'warning' });
      return;
    }
    setSending(true);
    try {
      await adminService.respondToStudentActivity({
        studentId: guidanceTarget.studentId,
        resourceType: guidanceTarget.resourceType,
        resourceId: guidanceTarget.resourceId,
        title: `Mentor Feedback: ${guidanceTarget.title}`,
        message,
        classification: 'Feedback Available',
      });
      setGuidanceTarget(null);
      setMessage('');
      showToast({ title: 'Feedback Sent to Student', type: 'success' });
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-6">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Assessment Review"
          title="Coding, SQL, Aptitude & Interview Submissions"
          subtitle="Inspect simulated code/SQL evaluations, assessment attempts, and send actionable mentor guidance."
        />
      </EditorialReveal>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        layoutId="admin-submissions-tabs"
        tabs={[
          { id: 'coding', label: 'Coding', count: data.codingSubmissions.length },
          { id: 'sql', label: 'SQL', count: data.sqlSubmissions.length },
          { id: 'aptitude', label: 'Aptitude', count: data.aptitudeAttempts.length },
          { id: 'interview', label: 'Interviews', count: data.interviewReports.length },
        ]}
      />

      {activeTab === 'coding' && (
        <Panel className="space-y-3">
          {data.codingSubmissions.length === 0 ? (
            <EmptyState title="No coding submissions yet" />
          ) : (
            data.codingSubmissions.map((s) => (
              <div key={s.id} className="rounded border border-bordergrey bg-carbon p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-acidtext" />
                    <span className="text-sm font-semibold text-chalk">{s.studentName || 'Student'}</span>
                    <span className="text-xs text-ash">• {s.problemTitle} ({s.language})</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={s.status === 'Accepted' ? 'success' : 'error'}>{s.status}</Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                      onClick={() =>
                        setGuidanceTarget({
                          studentId: s.studentId || 'usr-stu-01',
                          studentName: s.studentName || 'Aarav Sharma',
                          resourceType: 'coding',
                          resourceId: s.id,
                          title: s.problemTitle,
                          snippet: s.codeSnippet,
                        })
                      }
                    >
                      Inspect & Guide
                    </Button>
                  </div>
                </div>
                <p className="font-mono text-[11px] text-ash">
                  {s.passedCases}/{s.totalCases} cases • {s.runtimeMs}ms • {formatDateTime(s.submittedAt)}
                </p>
              </div>
            ))
          )}
        </Panel>
      )}

      {activeTab === 'sql' && (
        <Panel className="space-y-3">
          {data.sqlSubmissions.length === 0 ? (
            <EmptyState title="No SQL submissions yet" />
          ) : (
            data.sqlSubmissions.map((s) => (
              <div key={s.id} className="rounded border border-bordergrey bg-carbon p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Database className="h-4 w-4 text-copper" />
                    <span className="text-sm font-semibold text-chalk">{s.studentName || 'Student'}</span>
                    <span className="text-xs text-ash">• {s.problemTitle}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge tone={s.status === 'Accepted' ? 'success' : 'warning'}>{s.status}</Badge>
                    <Button
                      variant="outline"
                      size="sm"
                      leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                      onClick={() =>
                        setGuidanceTarget({
                          studentId: s.studentId || 'usr-stu-01',
                          studentName: s.studentName || 'Aarav Sharma',
                          resourceType: 'sql',
                          resourceId: s.id,
                          title: s.problemTitle,
                          snippet: s.query,
                        })
                      }
                    >
                      Send SQL Feedback
                    </Button>
                  </div>
                </div>
                <pre className="rounded bg-elevated p-2.5 font-mono text-[11px] text-ash overflow-x-auto">
                  {s.query}
                </pre>
              </div>
            ))
          )}
        </Panel>
      )}

      {activeTab === 'aptitude' && (
        <Panel className="space-y-3">
          {data.aptitudeAttempts.map((a) => (
            <div key={a.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-chalk">
                  {a.studentName || 'Student'} — {a.category}
                </p>
                <p className="font-mono text-xs text-ash">
                  Score: {a.score}% ({a.correctCount}/{a.totalQuestions}) • {formatDateTime(a.submittedAt)}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setGuidanceTarget({
                    studentId: a.studentId || 'usr-stu-01',
                    studentName: a.studentName || 'Aarav Sharma',
                    resourceType: 'aptitude',
                    resourceId: a.id,
                    title: `${a.category} (${a.score}%)`,
                  })
                }
              >
                Send Recommendation
              </Button>
            </div>
          ))}
        </Panel>
      )}

      {activeTab === 'interview' && (
        <Panel className="space-y-3">
          {data.interviewReports.map((r) => (
            <div key={r.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-chalk">
                  {r.studentName || 'Student'} — {r.type}: {r.topic}
                </p>
                <p className="font-mono text-xs text-ash">
                  Overall: {r.overallScore}% • Comm: {r.dimensions.communication}% • Tech: {r.dimensions.technicalKnowledge}%
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setGuidanceTarget({
                    studentId: r.studentId || 'usr-stu-01',
                    studentName: r.studentName || 'Aarav Sharma',
                    resourceType: 'interview',
                    resourceId: r.id,
                    title: `${r.type} Mock Interview`,
                  })
                }
              >
                Add Mentor Feedback
              </Button>
            </div>
          ))}
        </Panel>
      )}

      <Modal
        open={Boolean(guidanceTarget)}
        onClose={() => setGuidanceTarget(null)}
        title={`Mentor Feedback → ${guidanceTarget?.studentName || ''}`}
      >
        {guidanceTarget && (
          <div className="space-y-4">
            <Input label="Subject" value={`Feedback: ${guidanceTarget.title}`} readOnly />
            {guidanceTarget.snippet && (
              <pre className="max-h-40 overflow-auto rounded border border-bordergrey bg-carbon p-3 font-mono text-[11px] text-ash">
                {guidanceTarget.snippet}
              </pre>
            )}
            <textarea
              rows={4}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write targeted suggestions or next practice recommendation..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setGuidanceTarget(null)}>Cancel</Button>
              <Button variant="acid" loading={sending} onClick={handleSendGuidance}>
                Send & Notify Student
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
