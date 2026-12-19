import { useCallback, useEffect, useState } from 'react';
import { Calendar, Megaphone, MessageSquare, Reply, Search, Send, Ticket } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { adminOpsService } from '@/services/adminOpsService';
import { adminService } from '@/services/adminService';
import { communicationService } from '@/services/communicationService';
import {
  AnnouncementItem,
  CohortStudentRecord,
  CommunicationMessage,
  CommunicationType,
  StudentBatch,
  SupportTicket,
  TicketPriority,
  TicketStatus,
} from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

export function AdminCommunicationPage() {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('messages');

  const [messages, setMessages] = useState<CommunicationMessage[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [students, setStudents] = useState<CohortStudentRecord[]>([]);
  const [batches, setBatches] = useState<StudentBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [typeFilter, setTypeFilter] = useState('All');
  const [search, setSearch] = useState('');

  // Quick message / broadcast composer
  const [recipientId, setRecipientId] = useState('all_students');
  const [msgType, setMsgType] = useState<CommunicationType>('announcement');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);

  // Scheduled Announcement fields
  const [annScope, setAnnScope] = useState<'all' | 'batch' | 'student'>('all');
  const [annTargetId, setAnnTargetId] = useState('');
  const [annTitle, setAnnTitle] = useState('');
  const [annBody, setAnnBody] = useState('');
  const [annPublishAt, setAnnPublishAt] = useState('');
  const [annExpiresAt, setAnnExpiresAt] = useState('');

  // Reply to request or ticket modal
  const [replyTarget, setReplyTarget] = useState<CommunicationMessage | null>(null);
  const [replyText, setReplyText] = useState('');
  const [ticketModal, setTicketModal] = useState<SupportTicket | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [ticketNextStatus, setTicketNextStatus] = useState<TicketStatus>('In Progress');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [comm, ov, tkts, anns, bg] = await Promise.all([
        communicationService.getAdminCommunicationCenter(),
        adminService.getOverview('all'),
        adminOpsService.getSupportTicketsForAdmin(),
        adminOpsService.getAnnouncementsForAdmin(),
        adminOpsService.getBatchesAndGroups(),
      ]);
      setMessages(comm.messages);
      setStudents(ov.students);
      setTickets(tkts);
      setAnnouncements(anns);
      setBatches(bg.batches);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load communication center.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const handleDispatch = async () => {
    if (!title.trim() || !body.trim()) {
      showToast({ title: 'Enter title and message body', type: 'warning' });
      return;
    }
    setSending(true);
    try {
      await communicationService.dispatchAdminMessage({
        recipientId,
        type: recipientId === 'all_students' ? 'announcement' : msgType,
        title,
        message: body,
        classification: recipientId === 'all_students' ? 'Informational Event' : 'Feedback Available',
      });
      setTitle('');
      setBody('');
      showToast({
        title: recipientId === 'all_students' ? 'Announcement Broadcast Sent' : 'Direct Message Delivered',
        type: 'success',
      });
      await load();
    } catch (err) {
      showToast({ title: 'Dispatch Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleCreateScheduledAnnouncement = async () => {
    try {
      await adminOpsService.createAnnouncement({
        title: annTitle,
        message: annBody,
        targetScope: annScope,
        targetIds: annScope === 'all' ? [] : annTargetId ? [annTargetId] : [],
        publishAt: annPublishAt ? new Date(annPublishAt).toISOString() : undefined,
        expiresAt: annExpiresAt ? new Date(annExpiresAt).toISOString() : undefined,
      });
      setAnnTitle('');
      setAnnBody('');
      showToast({ title: 'Announcement Saved', type: 'success' });
      await load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const handleReplySubmit = async () => {
    if (!replyTarget || !replyText.trim()) return;
    await communicationService.dispatchAdminMessage({
      recipientId: replyTarget.senderId,
      type: 'direct_message',
      title: `Re: ${replyTarget.title}`,
      message: replyText,
      resourceType: 'support',
      resourceId: replyTarget.id,
      replyToRequestId: replyTarget.id,
      classification: 'Feedback Available',
    });
    setReplyTarget(null);
    setReplyText('');
    showToast({ title: 'Reply Delivered to Student', type: 'success' });
    await load();
  };

  const handleTicketReply = async () => {
    if (!ticketModal || !ticketReplyText.trim()) return;
    await adminOpsService.replyToTicket(ticketModal.id, ticketReplyText, ticketNextStatus);
    setTicketModal(null);
    setTicketReplyText('');
    showToast({ title: `Ticket Updated (${ticketNextStatus})`, type: 'success' });
    await load();
  };

  const filtered = messages.filter((m) => {
    const matchType = typeFilter === 'All' || m.type === typeFilter;
    const term = search.trim().toLowerCase();
    const matchSearch =
      !term ||
      m.title.toLowerCase().includes(term) ||
      m.message.toLowerCase().includes(term) ||
      m.senderName.toLowerCase().includes(term) ||
      (m.recipientName || '').toLowerCase().includes(term);
    return matchType && matchSearch;
  });

  return (
    <div className="space-y-6">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Two-Way Platform Messaging"
          title="Communication, Support Tickets & Scheduled Announcements"
          subtitle="Manage support tickets, schedule targeted batch/student announcements, and audit message delivery."
        />
      </EditorialReveal>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        layoutId="admin-comm-tabs"
        tabs={[
          { id: 'messages', label: 'Messages & Broadcast', count: messages.length },
          { id: 'tickets', label: 'Support Tickets', count: tickets.filter((t) => t.status === 'Open' || t.status === 'Reopened').length },
          { id: 'announcements', label: 'Scheduled Announcements', count: announcements.length },
        ]}
      />

      {activeTab === 'messages' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Panel surface="charcoal" className="lg:col-span-5 space-y-4">
            <p className="font-mono text-xs uppercase tracking-wider text-copper flex items-center gap-2">
              <Megaphone className="h-4 w-4" /> Compose Announcement or Message
            </p>
            <Select
              label="Recipient"
              value={recipientId}
              onChange={(e) => setRecipientId(e.target.value)}
              options={[
                { value: 'all_students', label: 'All Students (Platform Announcement)' },
                ...students.map((s) => ({ value: s.id, label: `${s.fullName} (${s.email})` })),
              ]}
            />
            {recipientId !== 'all_students' && (
              <Select
                label="Notification Type"
                value={msgType}
                onChange={(e) => setMsgType(e.target.value as CommunicationType)}
                options={[
                  { value: 'direct_message', label: 'Direct Message' },
                  { value: 'feedback', label: 'Mentor Feedback' },
                  { value: 'assessment_update', label: 'Assessment Update' },
                ]}
              />
            )}
            <Input label="Subject / Title" value={title} onChange={(e) => setTitle(e.target.value)} />
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-ash mb-1.5">
                Message Content
              </label>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Write announcement or student-specific feedback..."
                className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
              />
            </div>
            <Button variant="acid" className="w-full" loading={sending} leftIcon={<Send className="h-4 w-4" />} onClick={handleDispatch}>
              Dispatch Communication
            </Button>
          </Panel>

          <Panel className="lg:col-span-7 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Input
                label="Search Messages"
                placeholder="Title, student, content..."
                leftIcon={<Search className="h-4 w-4" />}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <Select
                label="Type Filter"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                options={[
                  { value: 'All', label: 'All Types' },
                  { value: 'student_request', label: 'Student Requests' },
                  { value: 'announcement', label: 'Announcements' },
                  { value: 'resume_review', label: 'Resume Reviews' },
                  { value: 'feedback', label: 'Feedback' },
                  { value: 'direct_message', label: 'Direct Messages' },
                ]}
              />
            </div>

            {filtered.length === 0 ? (
              <EmptyState title="No messages match your filters" />
            ) : (
              <div className="space-y-3 max-h-[560px] overflow-y-auto pr-1">
                {filtered.map((m) => (
                  <div key={m.id} className="rounded border border-bordergrey bg-carbon p-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <MessageSquare className="h-3.5 w-3.5 text-acidtext" />
                        <span className="text-sm font-semibold text-chalk">{m.title}</span>
                        <Badge tone={m.type === 'student_request' ? 'warning' : 'moss'}>
                          {m.type.replace('_', ' ')}
                        </Badge>
                        {m.requestStatus && <Badge tone={m.requestStatus === 'Open' ? 'error' : 'success'}>{m.requestStatus}</Badge>}
                      </div>
                      {m.type === 'student_request' && (
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Reply className="h-3.5 w-3.5" />}
                          onClick={() => {
                            setReplyTarget(m);
                            setReplyText('');
                          }}
                        >
                          Reply
                        </Button>
                      )}
                    </div>
                    <p className="text-xs text-ash leading-relaxed">{m.message}</p>
                    <p className="font-mono text-[10px] text-ash">
                      From: {m.senderName} → To: {m.recipientName || m.recipientId} • {formatDateTime(m.createdAt)} • Status: {m.deliveryStatus}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </Panel>
        </div>
      )}

      {activeTab === 'tickets' && (
        <Panel className="space-y-3">
          {tickets.length === 0 ? (
            <EmptyState title="No support tickets opened yet" />
          ) : (
            tickets.map((t) => (
              <div key={t.id} className="rounded border border-bordergrey bg-carbon p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2">
                    <Ticket className="h-4 w-4 text-copper" />
                    <span className="font-mono text-xs text-acidtext font-bold">{t.ticketNumber}</span>
                    <span className="text-sm font-semibold text-chalk">{t.subject}</span>
                    <Badge tone={t.priority === 'Urgent' || t.priority === 'High' ? 'error' : 'warning'}>{t.priority}</Badge>
                    <Badge tone={t.status === 'Resolved' ? 'success' : t.status === 'Reopened' ? 'error' : 'moss'}>{t.status}</Badge>
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Priority for ${t.ticketNumber}`}
                      value={t.priority}
                      onChange={async (e) => {
                        await adminOpsService.updateTicketStatus(t.id, { priority: e.target.value as TicketPriority });
                        load();
                      }}
                      className="rounded border border-bordergrey bg-elevated px-2 py-1 text-xs text-chalk"
                    >
                      <option value="Low">Low</option>
                      <option value="Medium">Medium</option>
                      <option value="High">High</option>
                      <option value="Urgent">Urgent</option>
                    </select>
                    <Button
                      variant="acid"
                      size="sm"
                      onClick={() => {
                        setTicketModal(t);
                        setTicketReplyText('');
                        setTicketNextStatus(t.status === 'Resolved' ? 'Resolved' : 'In Progress');
                      }}
                    >
                      Respond / Manage
                    </Button>
                  </div>
                </div>
                <p className="text-xs text-ash">
                  Student: {t.studentName} • Category: {t.category} • Assigned: {t.assignedTo || 'Unassigned'} • {t.replies.length} message(s)
                </p>
              </div>
            ))
          )}
        </Panel>
      )}

      {activeTab === 'announcements' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <Panel surface="charcoal" className="lg:col-span-5 space-y-3.5">
            <p className="font-mono text-xs uppercase text-copper flex items-center gap-2">
              <Calendar className="h-4 w-4" /> Schedule Targeted Announcement
            </p>
            <Select
              label="Target Scope"
              value={annScope}
              onChange={(e) => {
                setAnnScope(e.target.value as 'all' | 'batch' | 'student');
                setAnnTargetId('');
              }}
              options={[
                { value: 'all', label: 'Global (All Students)' },
                { value: 'batch', label: 'Specific Batch' },
                { value: 'student', label: 'Individual Student' },
              ]}
            />
            {annScope === 'batch' && (
              <Select label="Batch" value={annTargetId} onChange={(e) => setAnnTargetId(e.target.value)} options={batches.map((b) => ({ value: b.id, label: b.name }))} />
            )}
            {annScope === 'student' && (
              <Select label="Student" value={annTargetId} onChange={(e) => setAnnTargetId(e.target.value)} options={students.map((s) => ({ value: s.id, label: s.fullName }))} />
            )}
            <Input label="Announcement Title" value={annTitle} onChange={(e) => setAnnTitle(e.target.value)} />
            <textarea
              rows={3}
              value={annBody}
              onChange={(e) => setAnnBody(e.target.value)}
              placeholder="Announcement details..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
            />
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="block font-mono text-[10px] uppercase text-ash mb-1">Publish At (Optional)</label>
                <input type="datetime-local" value={annPublishAt} onChange={(e) => setAnnPublishAt(e.target.value)} className="w-full rounded border border-bordergrey bg-carbon px-2 py-1.5 text-xs text-chalk" />
              </div>
              <div>
                <label className="block font-mono text-[10px] uppercase text-ash mb-1">Expires At (Optional)</label>
                <input type="datetime-local" value={annExpiresAt} onChange={(e) => setAnnExpiresAt(e.target.value)} className="w-full rounded border border-bordergrey bg-carbon px-2 py-1.5 text-xs text-chalk" />
              </div>
            </div>
            <Button variant="acid" className="w-full" onClick={handleCreateScheduledAnnouncement}>
              Publish / Schedule Announcement
            </Button>
          </Panel>

          <Panel className="lg:col-span-7 space-y-3">
            {announcements.map((a) => (
              <div key={a.id} className="rounded border border-bordergrey bg-carbon p-4 space-y-1.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Badge tone={a.status === 'Published' ? 'success' : a.status === 'Scheduled' ? 'warning' : 'neutral'}>{a.status}</Badge>
                    <Badge tone="copper">{a.targetScope}</Badge>
                    <span className="font-semibold text-chalk text-sm">{a.title}</span>
                  </div>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={async () => {
                      await adminOpsService.setAnnouncementStatus(a.id, a.status === 'Archived' ? 'Published' : 'Archived');
                      load();
                    }}
                  >
                    {a.status === 'Archived' ? 'Republish' : 'Archive'}
                  </Button>
                </div>
                <p className="text-ash">{a.message}</p>
                <p className="font-mono text-[10px] text-ash">
                  Publish: {formatDateTime(a.publishAt)} {a.expiresAt ? `• Expires: ${formatDateTime(a.expiresAt)}` : ''}
                </p>
              </div>
            ))}
          </Panel>
        </div>
      )}

      <Modal open={Boolean(replyTarget)} onClose={() => setReplyTarget(null)} title={`Reply to ${replyTarget?.senderName || 'Student'}`}>
        {replyTarget && (
          <div className="space-y-4">
            <div className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1">
              <p className="font-semibold text-chalk">{replyTarget.title}</p>
              <p className="text-ash">{replyTarget.message}</p>
            </div>
            <textarea
              rows={4}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write your official response..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setReplyTarget(null)}>Cancel</Button>
              <Button variant="acid" onClick={handleReplySubmit}>Send Response</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={Boolean(ticketModal)} onClose={() => setTicketModal(null)} title={ticketModal ? `${ticketModal.ticketNumber} — ${ticketModal.subject}` : 'Ticket'}>
        {ticketModal && (
          <div className="space-y-3.5 max-h-[75vh] overflow-y-auto pr-1">
            <div className="space-y-2">
              {ticketModal.replies.map((r) => (
                <div key={r.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs">
                  <p className="font-mono text-[10px] text-copper uppercase">
                    {r.senderName} ({r.senderRole}) • {formatDateTime(r.createdAt)}
                  </p>
                  <p className="text-chalk mt-1">{r.message}</p>
                </div>
              ))}
            </div>
            <Select
              label="Next Ticket Status"
              value={ticketNextStatus}
              onChange={(e) => setTicketNextStatus(e.target.value as TicketStatus)}
              options={['Open', 'In Progress', 'Resolved', 'Reopened']}
            />
            <textarea
              rows={3}
              value={ticketReplyText}
              onChange={(e) => setTicketReplyText(e.target.value)}
              placeholder="Enter admin response..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setTicketModal(null)}>Close</Button>
              <Button variant="acid" onClick={handleTicketReply}>Post Reply & Update</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
