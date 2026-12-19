import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCheck, FileCheck2, Megaphone, MessageSquare, RotateCcw, Send, Ticket } from 'lucide-react';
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
import { Tabs } from '@/components/ui/Tabs';
import { adminOpsService } from '@/services/adminOpsService';
import { communicationService } from '@/services/communicationService';
import { resumeService } from '@/services/resumeService';
import {
  AdminResponse,
  AnnouncementItem,
  CommunicationMessage,
  ResumeFeedback,
  SupportTicket,
  TicketPriority,
} from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

export function StudentInboxPage() {
  const { user, bumpMetrics } = useAuth();
  const { showToast } = useToast();

  const [messages, setMessages] = useState<CommunicationMessage[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [announcements, setAnnouncements] = useState<AnnouncementItem[]>([]);
  const [responses, setResponses] = useState<AdminResponse[]>([]);
  const [resumeFeedback, setResumeFeedback] = useState<ResumeFeedback[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState('all');
  const [reqTitle, setReqTitle] = useState('');
  const [reqCategory, setReqCategory] = useState<SupportTicket['category']>('General');
  const [reqPriority, setReqPriority] = useState<TicketPriority>('Medium');
  const [reqBody, setReqBody] = useState('');
  const [sending, setSending] = useState(false);

  const [activeTicket, setActiveTicket] = useState<SupportTicket | null>(null);
  const [ticketReply, setTicketReply] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [inbox, tkts, anns] = await Promise.all([
        communicationService.getStudentInbox(),
        adminOpsService.getSupportTicketsForStudent(),
        adminOpsService.getPublishedAnnouncementsForStudent(),
      ]);
      setMessages(inbox.messages);
      setResponses(inbox.responses);
      setUnreadCount(inbox.unreadCount);
      setTickets(tkts);
      setAnnouncements(anns);
      setResumeFeedback(resumeService.getStudentFeedback(user?.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load notifications & inbox.');
    } finally {
      setLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const handleMarkRead = async (id: string) => {
    await communicationService.markAsRead(id);
    bumpMetrics();
    await load();
  };

  const handleMarkAllRead = async () => {
    await communicationService.markAllReadForStudent();
    bumpMetrics();
    showToast({ title: 'All Notifications Marked Read', type: 'success' });
    await load();
  };

  const handleSendRequest = async () => {
    if (!reqTitle.trim() || !reqBody.trim()) {
      showToast({ title: 'Enter subject and question', type: 'warning' });
      return;
    }
    setSending(true);
    try {
      await Promise.all([
        communicationService.sendStudentRequest({ title: reqTitle, message: reqBody }),
        adminOpsService.createSupportTicket({
          subject: reqTitle,
          category: reqCategory,
          priority: reqPriority,
          message: reqBody,
        }),
      ]);
      setReqTitle('');
      setReqBody('');
      bumpMetrics();
      showToast({ title: 'Request & Support Ticket Submitted', type: 'success' });
      await load();
    } catch (err) {
      showToast({
        title: 'Unable to Send Request',
        description: err instanceof Error ? err.message : 'Check input.',
        type: 'error',
      });
    } finally {
      setSending(false);
    }
  };

  const handleReplyTicket = async (reopen = false) => {
    if (!activeTicket) return;
    const text = reopen && !ticketReply.trim() ? 'Requesting follow-up and reopening ticket.' : ticketReply;
    const updated = await adminOpsService.replyToTicket(
      activeTicket.id,
      text,
      reopen ? 'Reopened' : undefined
    );
    setActiveTicket(updated);
    setTicketReply('');
    showToast({ title: reopen ? 'Ticket Reopened' : 'Reply Sent', type: 'success' });
    await load();
  };

  const filteredMessages = messages.filter((m) => {
    if (activeTab === 'announcements') return m.type === 'announcement';
    if (activeTab === 'feedback')
      return m.type === 'feedback' || m.type === 'resume_review' || m.type === 'assessment_update' || m.type === 'direct_message';
    if (activeTab === 'requests') return m.senderId === user?.id || m.type === 'student_request';
    return true;
  });

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Student Communication & Ticketing"
          title="Notifications, Admin Feedback & Support Tickets"
          subtitle="Track administrator feedback, batch/global announcements, and support ticket conversations."
        />
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" leftIcon={<CheckCheck className="h-4 w-4" />} onClick={handleMarkAllRead}>
            Mark All Read ({unreadCount})
          </Button>
        )}
      </EditorialReveal>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 space-y-4">
          <Tabs
            activeTab={activeTab}
            onChange={setActiveTab}
            layoutId="student-inbox-tabs"
            tabs={[
              { id: 'all', label: 'All Updates', count: messages.length },
              { id: 'tickets', label: 'Support Tickets', count: tickets.length },
              { id: 'feedback', label: 'Admin Feedback', count: messages.filter((m) => m.type === 'feedback' || m.type === 'resume_review' || m.type === 'direct_message').length },
              { id: 'announcements', label: 'Announcements', count: announcements.length },
              { id: 'requests', label: 'My Requests', count: messages.filter((m) => m.senderId === user?.id).length },
            ]}
          />

          {activeTab === 'tickets' ? (
            <Panel className="space-y-3">
              {tickets.length === 0 ? (
                <EmptyState title="No support tickets submitted yet" />
              ) : (
                tickets.map((t) => (
                  <div key={t.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Ticket className="h-4 w-4 text-copper" />
                        <span className="font-mono text-xs text-acidtext font-bold">{t.ticketNumber}</span>
                        <span className="text-sm font-semibold text-chalk">{t.subject}</span>
                        <Badge tone={t.status === 'Resolved' ? 'success' : t.status === 'Reopened' ? 'error' : 'moss'}>{t.status}</Badge>
                        <Badge tone="neutral">{t.priority}</Badge>
                      </div>
                      <p className="text-xs text-ash">
                        Category: {t.category} • {t.replies.length} message(s) • Updated {formatDateTime(t.updatedAt)}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => setActiveTicket(t)}>
                      View Thread
                    </Button>
                  </div>
                ))
              )}
            </Panel>
          ) : (
            <Panel className="space-y-3">
              {filteredMessages.length === 0 ? (
                <EmptyState title="No messages in this view yet" />
              ) : (
                filteredMessages.map((m) => {
                  const isRead = m.senderId === user?.id || (user ? m.readBy.includes(user.id) : true);
                  return (
                    <div
                      key={m.id}
                      className={`rounded border p-4 space-y-2 transition-colors ${
                        isRead ? 'border-bordergrey bg-carbon' : 'border-acidtext/50 bg-acid/15 dark:bg-acid/5'
                      }`}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex flex-wrap items-center gap-2">
                          {m.type === 'announcement' ? (
                            <Megaphone className="h-4 w-4 text-copper" />
                          ) : m.type === 'resume_review' ? (
                            <FileCheck2 className="h-4 w-4 text-acidtext" />
                          ) : (
                            <Bell className="h-4 w-4 text-acidtext" />
                          )}
                          <span className="text-sm font-semibold text-chalk">{m.title}</span>
                          {!isRead && <Badge tone="acid">Unread</Badge>}
                          {m.actionRequired && <Badge tone="warning">Action Required</Badge>}
                          <Badge tone="neutral">{m.type.replace('_', ' ')}</Badge>
                        </div>
                        {!isRead && (
                          <Button variant="ghost" size="sm" onClick={() => handleMarkRead(m.id)}>
                            Mark Read
                          </Button>
                        )}
                      </div>
                      <p className="text-xs sm:text-sm text-ash leading-relaxed">{m.message}</p>
                      <p className="font-mono text-[10px] text-ash">
                        From: {m.senderName} • {formatDateTime(m.createdAt)}
                        {m.requestStatus ? ` • Request Status: ${m.requestStatus}` : ''}
                      </p>
                    </div>
                  );
                })
              )}
            </Panel>
          )}

          {resumeFeedback.length > 0 && (
            <Panel className="space-y-3">
              <SectionHeading eyebrow="Mentor Critique" title="Detailed Resume Review Feedback" />
              {resumeFeedback.map((fb) => (
                <div key={fb.id} className="rounded border border-bordergrey bg-carbon p-4 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-chalk">Resume v{fb.resumeVersion} Review</span>
                    <Badge tone="success">{fb.status}</Badge>
                  </div>
                  <p className="text-ash leading-relaxed">{fb.overallFeedback}</p>
                  {fb.strengths.length > 0 && (
                    <p className="text-chalk">
                      <span className="font-mono text-[10px] uppercase text-semantic-success mr-1.5">Strengths:</span>
                      {fb.strengths.join(' • ')}
                    </p>
                  )}
                  {fb.improvements.length > 0 && (
                    <p className="text-ash">
                      <span className="font-mono text-[10px] uppercase text-copper mr-1.5">Improvements:</span>
                      {fb.improvements.join(' • ')}
                    </p>
                  )}
                </div>
              ))}
            </Panel>
          )}
        </div>

        <div className="lg:col-span-4 space-y-4">
          <Panel surface="charcoal" className="space-y-3.5">
            <p className="font-mono text-xs uppercase tracking-wider text-copper flex items-center gap-2">
              <MessageSquare className="h-4 w-4" /> Ask Administration / Open Support Ticket
            </p>
            <Input
              label="Subject"
              placeholder="e.g., Requesting review on SQL pacing"
              value={reqTitle}
              onChange={(e) => setReqTitle(e.target.value)}
            />
            <div className="grid grid-cols-2 gap-2">
              <Select
                label="Category"
                value={reqCategory}
                onChange={(e) => setReqCategory(e.target.value as SupportTicket['category'])}
                options={['General', 'Assessment', 'Resume Review', 'Coding / SQL', 'Account']}
              />
              <Select
                label="Priority"
                value={reqPriority}
                onChange={(e) => setReqPriority(e.target.value as TicketPriority)}
                options={['Low', 'Medium', 'High', 'Urgent']}
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase tracking-wider text-ash mb-1.5">
                Message
              </label>
              <textarea
                rows={4}
                value={reqBody}
                onChange={(e) => setReqBody(e.target.value)}
                placeholder="Describe your question, assessment concern, or feedback request..."
                className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
              />
            </div>
            <Button variant="acid" className="w-full" loading={sending} leftIcon={<Send className="h-4 w-4" />} onClick={handleSendRequest}>
              Send Request to Admin
            </Button>
          </Panel>

          <Panel surface="elevated" className="space-y-2.5">
            <p className="font-mono text-[10px] uppercase text-ash">Admin Response History ({responses.length})</p>
            {responses.length === 0 ? (
              <p className="text-xs text-ash">No direct administrative responses logged yet.</p>
            ) : (
              responses.slice(0, 4).map((r) => (
                <div key={r.id} className="rounded border border-bordergrey bg-carbon p-2.5 text-xs space-y-1">
                  <Badge tone="moss">{r.responseType}</Badge>
                  <p className="text-chalk">{r.message}</p>
                  <p className="font-mono text-[10px] text-ash">{r.adminName} • {formatDateTime(r.createdAt)}</p>
                </div>
              ))
            )}
          </Panel>
        </div>
      </div>

      <Modal open={Boolean(activeTicket)} onClose={() => setActiveTicket(null)} title={activeTicket ? `${activeTicket.ticketNumber} — ${activeTicket.subject}` : 'Ticket'}>
        {activeTicket && (
          <div className="space-y-4">
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {activeTicket.replies.map((r) => (
                <div key={r.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs">
                  <p className="font-mono text-[10px] text-copper uppercase">
                    {r.senderName} ({r.senderRole}) • {formatDateTime(r.createdAt)}
                  </p>
                  <p className="text-chalk mt-1">{r.message}</p>
                </div>
              ))}
            </div>
            <textarea
              rows={3}
              value={ticketReply}
              onChange={(e) => setTicketReply(e.target.value)}
              placeholder="Add follow-up message..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
            />
            <div className="flex flex-wrap justify-end gap-2">
              {activeTicket.status === 'Resolved' && (
                <Button variant="outline" size="sm" leftIcon={<RotateCcw className="h-3.5 w-3.5" />} onClick={() => handleReplyTicket(true)}>
                  Reopen Ticket
                </Button>
              )}
              <Button variant="acid" size="sm" onClick={() => handleReplyTicket(false)}>Send Reply</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
