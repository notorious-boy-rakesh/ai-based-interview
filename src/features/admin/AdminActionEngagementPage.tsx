import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, AlertTriangle, ArrowRight, CheckCircle2, Mail } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge, BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { ActionCenterItem, adminOpsService, EngagementSignal } from '@/services/adminOpsService';
import { communicationService } from '@/services/communicationService';
import { formatDateTime } from '@/utils/formatters';

function urgencyTone(u: ActionCenterItem['urgency']): BadgeTone {
  return u === 'Critical' ? 'error' : u === 'High' ? 'warning' : 'neutral';
}

export function AdminActionCenterPage() {
  const [items, setItems] = useState<ActionCenterItem[]>([]);
  const [filter, setFilter] = useState<'All' | 'Critical' | 'High' | 'Normal'>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await adminOpsService.getActionCenterFeed());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load action center.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const visible = filter === 'All' ? items : items.filter((i) => i.urgency === filter);

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Centralized Operations Queue"
          title="Admin Action Center"
          subtitle="Data-driven operational queue derived directly from open tickets, newly uploaded resumes, low scores, registrations, and deadlines."
        />
        <div className="flex flex-wrap gap-2">
          {(['All', 'Critical', 'High', 'Normal'] as const).map((u) => (
            <Button key={u} variant={filter === u ? 'acid' : 'outline'} size="sm" onClick={() => setFilter(u)}>
              {u}
            </Button>
          ))}
        </div>
      </EditorialReveal>

      {visible.length === 0 ? (
        <EmptyState
          title="No Pending Operational Actions"
          description="All support tickets, resumes, and deadline alerts in this filter are handled."
        />
      ) : (
        <div className="space-y-3">
          {visible.map((item) => (
            <Panel key={item.id} padding="p-4" className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-1 min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={urgencyTone(item.urgency)}>{item.urgency}</Badge>
                  <Badge tone="copper">{item.category}</Badge>
                  <span className="font-mono text-[10px] text-ash">{formatDateTime(item.timestamp)}</span>
                </div>
                <p className="text-sm font-semibold text-chalk">{item.title}</p>
                <p className="text-xs text-ash">{item.detail}</p>
              </div>
              <Link to={item.route}>
                <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Resolve
                </Button>
              </Link>
            </Panel>
          ))}
        </div>
      )}
    </div>
  );
}

export function AdminEngagementPage() {
  const { showToast } = useToast();
  const [rows, setRows] = useState<EngagementSignal[]>([]);
  const [onlyFlagged, setOnlyFlagged] = useState(true);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [assistTarget, setAssistTarget] = useState<EngagementSignal | null>(null);
  const [assistTitle, setAssistTitle] = useState('');
  const [assistBody, setAssistBody] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setRows(await adminOpsService.getEngagementIntelligence());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to compute engagement diagnostics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const visible = onlyFlagged ? rows.filter((r) => r.signals.length > 0) : rows;

  const openAssistance = (row: EngagementSignal) => {
    setAssistTarget(row);
    setAssistTitle('Personalized Readiness Check-In');
    setAssistBody(
      `Based on recent activity (${row.signals.map((s) => s.label).join(', ')}), we recommend completing a focused 15-minute drill or updating your resume.`
    );
  };

  const handleSendGuidance = async () => {
    if (!assistTarget || !assistBody.trim()) return;
    await communicationService.dispatchAdminMessage({
      recipientId: assistTarget.studentId,
      type: 'feedback',
      title: assistTitle,
      message: assistBody,
      classification: 'Action Required',
      actionRequired: true,
    });
    setAssistTarget(null);
    showToast({ title: 'Constructive Guidance Sent', type: 'success' });
  };

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Transparent Activity Rules"
          title="Student Engagement Intelligence"
          subtitle="Objective risk & participation diagnostics computed strictly from inactivity windows, test scores, resume status, and open tickets."
        />
        <Button variant="outline" size="sm" onClick={() => setOnlyFlagged((v) => !v)}>
          {onlyFlagged ? 'Show All Students' : 'Show Flagged Only'}
        </Button>
      </EditorialReveal>

      {visible.length === 0 ? (
        <EmptyState title="No Students Flagged Under Engagement Rules" />
      ) : (
        <div className="space-y-3">
          {visible.map((row) => (
            <Panel key={row.studentId} className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <Link to={`/admin/students/${row.studentId}`} className="text-base font-semibold text-chalk hover:text-acidtext">
                    {row.studentName}
                  </Link>
                  <p className="font-mono text-xs text-ash">{row.email} • {row.department}</p>
                </div>
                <div className="flex items-center gap-2">
                  {row.signals.length === 0 ? (
                    <Badge tone="success"><CheckCircle2 className="h-3.5 w-3.5" /> On Track</Badge>
                  ) : (
                    <Button variant="acid" size="sm" leftIcon={<Mail className="h-3.5 w-3.5" />} onClick={() => openAssistance(row)}>
                      Send Assistance
                    </Button>
                  )}
                </div>
              </div>

              {row.signals.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {row.signals.map((sig, idx) => (
                    <div key={`${sig.code}-${idx}`} className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-chalk flex items-center gap-1.5">
                          {sig.severity === 'High' ? <AlertTriangle className="h-3.5 w-3.5 text-semantic-error" /> : <Activity className="h-3.5 w-3.5 text-semantic-warning" />}
                          {sig.label}
                        </span>
                        <Badge tone={sig.severity === 'High' ? 'error' : 'warning'}>{sig.severity}</Badge>
                      </div>
                      <p className="text-ash">{sig.evidence}</p>
                    </div>
                  ))}
                </div>
              )}
            </Panel>
          ))}
        </div>
      )}

      <Modal open={Boolean(assistTarget)} onClose={() => setAssistTarget(null)} title={`Send Recommendation → ${assistTarget?.studentName || ''}`}>
        <div className="space-y-4">
          <Input label="Subject" value={assistTitle} onChange={(e) => setAssistTitle(e.target.value)} />
          <textarea
            rows={4}
            value={assistBody}
            onChange={(e) => setAssistBody(e.target.value)}
            className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAssistTarget(null)}>Cancel</Button>
            <Button variant="acid" onClick={handleSendGuidance}>Send & Notify</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
