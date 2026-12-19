import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, MessageSquare, Search } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge, BadgeTone } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { adminService } from '@/services/adminService';
import { ActivityClassification, StudentActivity } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

const PAGE_SIZE = 10;

function toneForClass(c: ActivityClassification): BadgeTone {
  switch (c) {
    case 'Attention Required':
    case 'Action Required':
      return 'error';
    case 'Review Required':
      return 'warning';
    case 'Feedback Available':
    case 'Completed':
      return 'success';
    default:
      return 'neutral';
  }
}

export function AdminActivitiesPage() {
  const { showToast } = useToast();
  const [activities, setActivities] = useState<StudentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [moduleFilter, setModuleFilter] = useState('All');
  const [classFilter, setClassFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const [selectedActivity, setSelectedActivity] = useState<StudentActivity | null>(null);
  const [respTitle, setRespTitle] = useState('');
  const [respMessage, setRespMessage] = useState('');
  const [respClass, setRespClass] = useState<ActivityClassification>('Feedback Available');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminService.getActivities({
        module: moduleFilter,
        classification: classFilter,
        search,
      });
      setActivities(list);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load activities.');
    } finally {
      setLoading(false);
    }
  }, [classFilter, moduleFilter, search]);

  useEffect(() => {
    load();
  }, [load]);

  const openRespondModal = (act: StudentActivity) => {
    setSelectedActivity(act);
    setRespTitle(`Admin Follow-up: ${act.module}`);
    setRespMessage('');
    setRespClass('Feedback Available');
  };

  const handleSendResponse = async () => {
    if (!selectedActivity || !respTitle.trim() || !respMessage.trim()) {
      showToast({ title: 'Provide response title and message', type: 'warning' });
      return;
    }
    setSending(true);
    try {
      await adminService.respondToStudentActivity({
        studentId: selectedActivity.studentId,
        activityId: selectedActivity.id,
        resourceType: selectedActivity.resourceType,
        resourceId: selectedActivity.resourceId,
        title: respTitle,
        message: respMessage,
        classification: respClass,
      });
      setSelectedActivity(null);
      showToast({ title: 'Response & Notification Dispatched', type: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Failed', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    } finally {
      setSending(false);
    }
  };

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const totalPages = Math.max(1, Math.ceil(activities.length / PAGE_SIZE));
  const paged = activities.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div className="space-y-6">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Activity Monitoring & Follow-Up"
          title="Global Student Activity Feed"
          subtitle="Track authentication events, assessment attempts, resume uploads, coding/SQL submissions, and respond directly."
        />
      </EditorialReveal>

      <Panel className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <Input
          label="Search Activity"
          placeholder="Student name, module, or action..."
          leftIcon={<Search className="h-4 w-4" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Module"
          value={moduleFilter}
          onChange={(e) => setModuleFilter(e.target.value)}
          options={['All', 'Aptitude', 'Technical', 'Coding', 'SQL', 'Resume', 'Mock Interview', 'Communication', 'Profile', 'Authentication']}
        />
        <Select
          label="Classification"
          value={classFilter}
          onChange={(e) => setClassFilter(e.target.value)}
          options={[
            'All',
            'Review Required',
            'Attention Required',
            'Action Required',
            'Feedback Available',
            'Completed',
            'Informational Event',
          ]}
        />
      </Panel>

      <Panel className="space-y-4">
        {paged.length === 0 ? (
          <EmptyState title="No matching student activity entries" />
        ) : (
          <div className="space-y-2.5">
            {paged.map((act) => (
              <div
                key={act.id}
                className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Activity className="h-3.5 w-3.5 text-acidtext" />
                    <Link
                      to={`/admin/students/${act.studentId}`}
                      className="text-sm font-semibold text-chalk hover:text-acidtext"
                    >
                      {act.studentName}
                    </Link>
                    <Badge tone="copper">{act.module}</Badge>
                    <Badge tone={toneForClass(act.classification)}>{act.classification}</Badge>
                  </div>
                  <p className="text-xs sm:text-sm text-ash">{act.description}</p>
                  <p className="font-mono text-[10px] text-ash">
                    Status: {act.status} • {formatDateTime(act.createdAt)}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link to={`/admin/students/${act.studentId}`}>
                    <Button variant="ghost" size="sm">Student 360°</Button>
                  </Link>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<MessageSquare className="h-3.5 w-3.5" />}
                    onClick={() => openRespondModal(act)}
                  >
                    Respond
                  </Button>
                </div>
              </div>
            ))}
          </div>
        )}

        {activities.length > PAGE_SIZE && (
          <div className="flex items-center justify-between pt-3 border-t border-bordergrey text-xs font-mono text-ash">
            <span>Page {page} of {totalPages} ({activities.length} total)</span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </Panel>

      <Modal
        open={Boolean(selectedActivity)}
        onClose={() => setSelectedActivity(null)}
        title="Admin Response & Student Notification"
      >
        {selectedActivity && (
          <div className="space-y-4">
            <div className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1">
              <p className="font-semibold text-chalk">{selectedActivity.studentName} • {selectedActivity.module}</p>
              <p className="text-ash">{selectedActivity.description}</p>
            </div>
            <Input
              label="Notification Title"
              value={respTitle}
              onChange={(e) => setRespTitle(e.target.value)}
            />
            <Select
              label="Response Classification"
              value={respClass}
              onChange={(e) => setRespClass(e.target.value as ActivityClassification)}
              options={['Feedback Available', 'Action Required', 'Completed', 'Attention Required']}
            />
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-ash mb-1.5">
                Message / Guidance to Student
              </label>
              <textarea
                rows={4}
                value={respMessage}
                onChange={(e) => setRespMessage(e.target.value)}
                placeholder="Write constructive guidance or review feedback..."
                className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setSelectedActivity(null)}>Cancel</Button>
              <Button variant="acid" loading={sending} onClick={handleSendResponse}>
                Send & Notify Student
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
