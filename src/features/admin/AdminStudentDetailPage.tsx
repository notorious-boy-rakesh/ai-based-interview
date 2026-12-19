import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, FileText, Mail, StickyNote } from 'lucide-react';
import { useToast } from '@/app/providers/ToastContext';
import { AnimatedProgressBar, EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { EmptyState, ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { adminService } from '@/services/adminService';
import { communicationService } from '@/services/communicationService';
import { AccountStatus } from '@/types/domain';
import { formatDateTime } from '@/utils/formatters';

type DetailData = Awaited<ReturnType<typeof adminService.getStudentDetail>>;

export function AdminStudentDetailPage() {
  const { studentId = '' } = useParams();
  const { showToast } = useToast();

  const [detail, setDetail] = useState<DetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [msgTitle, setMsgTitle] = useState('');
  const [msgBody, setMsgBody] = useState('');
  const [noteInput, setNoteInput] = useState('');
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setDetail(await adminService.getStudentDetail(studentId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student detail.');
    } finally {
      setLoading(false);
    }
  }, [studentId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !detail) return <ErrorState message={error} onRetry={load} />;

  const {
    student,
    activities,
    aptitudeAttempts,
    technicalProgress,
    codingSubmissions,
    sqlSubmissions,
    interviewReports,
    resumeVersions,
    resumeFeedback,
    adminResponses,
    communications,
    notes,
  } = detail;

  const techList = Object.values(technicalProgress);
  const techCorrect = techList.filter((t) => t.isCorrect).length;
  const techAccuracy = techList.length ? Math.round((techCorrect / techList.length) * 100) : 0;

  const handleStatusUpdate = async (status: AccountStatus) => {
    await adminService.updateStudentStatus(student.id, status);
    showToast({ title: `Account status updated to ${status}`, type: 'success' });
    load();
  };

  const handleSendMessage = async () => {
    if (!msgTitle.trim() || !msgBody.trim()) {
      showToast({ title: 'Enter subject and message content', type: 'warning' });
      return;
    }
    setSending(true);
    try {
      await communicationService.dispatchAdminMessage({
        recipientId: student.id,
        type: 'feedback',
        title: msgTitle,
        message: msgBody,
        classification: 'Feedback Available',
        actionRequired: false,
      });
      setMsgTitle('');
      setMsgBody('');
      showToast({ title: 'Feedback Sent to Student', type: 'success' });
      load();
    } catch (err) {
      showToast({ title: 'Failed', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    } finally {
      setSending(false);
    }
  };

  const handleAddNote = async () => {
    if (!noteInput.trim()) return;
    await adminService.addStudentNote(student.id, noteInput);
    setNoteInput('');
    showToast({ title: 'Administrative Note Saved', type: 'success' });
    load();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link to="/admin/students">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            All Students
          </Button>
        </Link>
        <div className="flex items-center gap-2">
          <Badge tone={student.status === 'Active' ? 'success' : 'warning'}>{student.status}</Badge>
          <select
            aria-label="Update student account status"
            value={student.status}
            onChange={(e) => handleStatusUpdate(e.target.value as AccountStatus)}
            className="rounded border border-bordergrey bg-elevated px-2.5 py-1.5 text-xs text-chalk"
          >
            <option value="Active">Set Active</option>
            <option value="Needs Attention">Set Needs Attention</option>
            <option value="Inactive">Set Inactive</option>
          </select>
        </div>
      </div>

      {/* 1 & 2. Student Profile & Registration Overview */}
      <EditorialReveal>
        <Panel surface="charcoal" className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-7 space-y-2">
            <p className="font-mono text-[11px] uppercase tracking-[0.16em] text-copper">
              Candidate 360° Record • {student.id}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-chalk">{student.fullName}</h1>
            <p className="text-xs sm:text-sm text-ash">
              {student.email} • {student.department} • Class of {student.graduationYear}
            </p>
            <p className="text-xs text-ash">
              Target Role: <span className="text-chalk">{student.targetRole || 'Software Development Engineer'}</span> •
              Joined: {student.joinedAt ? formatDateTime(student.joinedAt) : 'Cohort Seed'}
            </p>
            {student.skills && student.skills.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-2">
                {student.skills.map((s) => (
                  <Badge key={s} tone="moss">{s}</Badge>
                ))}
              </div>
            )}
          </div>

          {/* 4, 5, 6, 7. Quantitative Performance Summary */}
          <div className="lg:col-span-5 grid grid-cols-2 gap-3">
            <div className="rounded border border-bordergrey bg-carbon p-3">
              <p className="font-mono text-[10px] uppercase text-ash">Overall Readiness</p>
              <p className="font-mono text-2xl font-bold text-acidtext mt-1">{student.overallProgress}%</p>
              <div className="mt-2">
                <AnimatedProgressBar percent={student.overallProgress} />
              </div>
            </div>
            <div className="rounded border border-bordergrey bg-carbon p-3">
              <p className="font-mono text-[10px] uppercase text-ash">Aptitude Avg</p>
              <p className="font-mono text-2xl font-bold text-chalk mt-1">{student.aptitudeScore}%</p>
              <p className="text-[11px] text-ash mt-1">{aptitudeAttempts.length} attempt(s)</p>
            </div>
            <div className="rounded border border-bordergrey bg-carbon p-3">
              <p className="font-mono text-[10px] uppercase text-ash">Technical MCQ</p>
              <p className="font-mono text-2xl font-bold text-copper mt-1">{techAccuracy}%</p>
              <p className="text-[11px] text-ash mt-1">{techList.length} answered</p>
            </div>
            <div className="rounded border border-bordergrey bg-carbon p-3">
              <p className="font-mono text-[10px] uppercase text-ash">Coding / SQL</p>
              <p className="font-mono text-2xl font-bold text-chalk mt-1">{student.codingSolved} / {student.sqlSolved}</p>
              <p className="text-[11px] text-ash mt-1">{interviewReports.length} mock interviews</p>
            </div>
          </div>
        </Panel>
      </EditorialReveal>

      {/* 3 & 9. Recent Activities & Resume Versions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-6 space-y-4">
          <SectionHeading eyebrow="Activity Timeline" title="Recent Student Activities" />
          {activities.length === 0 ? (
            <EmptyState title="No recorded activities for this candidate yet" />
          ) : (
            <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
              {activities.map((a) => (
                <div key={a.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase text-copper">{a.module}</span>
                    <Badge tone="neutral">{a.classification}</Badge>
                  </div>
                  <p className="text-chalk">{a.description}</p>
                  <p className="font-mono text-[10px] text-ash">{formatDateTime(a.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel className="lg:col-span-6 space-y-4">
          <div className="flex items-center justify-between">
            <SectionHeading eyebrow="Resume Repository" title="Resume Versions & Reviews" />
            <Link to="/admin/resumes" className="font-mono text-xs text-acidtext hover:underline">
              Review Center →
            </Link>
          </div>
          {resumeVersions.length === 0 ? (
            <EmptyState title="Candidate has not uploaded a resume yet" />
          ) : (
            <div className="space-y-2.5">
              {resumeVersions.map((rv) => (
                <div key={rv.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <FileText className="h-3.5 w-3.5 text-acidtext shrink-0" />
                      <span className="font-medium text-chalk truncate">{rv.fileName}</span>
                      <Badge tone={rv.isActive ? 'acid' : 'neutral'}>v{rv.version}</Badge>
                    </div>
                    <p className="text-ash mt-1">
                      ATS Score: {rv.report.overallScore}/100 • Status: {rv.reviewStatus}
                    </p>
                  </div>
                  <span className="font-mono text-[10px] text-ash shrink-0">
                    {formatDateTime(rv.uploadedAt)}
                  </span>
                </div>
              ))}
              {resumeFeedback.length > 0 && (
                <div className="pt-2 border-t border-bordergrey space-y-2">
                  <p className="font-mono text-[10px] uppercase text-copper">Sent Resume Feedback</p>
                  {resumeFeedback.map((fb) => (
                    <div key={fb.id} className="rounded border border-bordergrey bg-elevated p-2.5 text-xs">
                      <p className="text-chalk">{fb.overallFeedback}</p>
                      <p className="font-mono text-[10px] text-ash mt-1">
                        v{fb.resumeVersion} • {fb.status} • {formatDateTime(fb.createdAt)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </Panel>
      </div>

      {/* 4, 6, 7, 8. Assessments, Coding, SQL, AI Interview History */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Panel className="space-y-3">
          <SectionHeading eyebrow="Aptitude" title="Assessment Attempts" />
          {aptitudeAttempts.length === 0 ? (
            <p className="text-xs text-ash">No aptitude attempts yet.</p>
          ) : (
            aptitudeAttempts.map((a) => (
              <div key={a.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs">
                <div className="flex justify-between">
                  <span className="font-medium text-chalk">{a.category}</span>
                  <span className="font-mono font-bold text-acidtext">{a.score}%</span>
                </div>
                <p className="text-ash mt-0.5">{a.correctCount}/{a.totalQuestions} • {formatDateTime(a.submittedAt)}</p>
              </div>
            ))
          )}
        </Panel>

        <Panel className="space-y-3">
          <SectionHeading eyebrow="Code & SQL" title="Practice Submissions" />
          {codingSubmissions.length + sqlSubmissions.length === 0 ? (
            <p className="text-xs text-ash">No coding or SQL submissions yet.</p>
          ) : (
            <div className="space-y-2">
              {codingSubmissions.slice(0, 4).map((c) => (
                <div key={c.id} className="rounded border border-bordergrey bg-carbon p-2.5 text-xs flex justify-between gap-2">
                  <span className="text-chalk truncate">{c.problemTitle} ({c.language})</span>
                  <Badge tone={c.status === 'Accepted' ? 'success' : 'warning'}>{c.status}</Badge>
                </div>
              ))}
              {sqlSubmissions.slice(0, 4).map((sq) => (
                <div key={sq.id} className="rounded border border-bordergrey bg-carbon p-2.5 text-xs flex justify-between gap-2">
                  <span className="text-chalk truncate">SQL: {sq.problemTitle}</span>
                  <Badge tone={sq.status === 'Accepted' ? 'success' : 'warning'}>{sq.status}</Badge>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel className="space-y-3">
          <SectionHeading eyebrow="AI Interviews" title="Mock Interview History" />
          {interviewReports.length === 0 ? (
            <p className="text-xs text-ash">No mock interviews completed yet.</p>
          ) : (
            interviewReports.map((iv) => (
              <div key={iv.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-chalk">{iv.type} — {iv.topic}</span>
                  <span className="font-mono font-bold text-copper">{iv.overallScore}%</span>
                </div>
                <p className="text-ash">{formatDateTime(iv.createdAt)}</p>
              </div>
            ))
          )}
        </Panel>
      </div>

      {/* 10 & 11. Admin Communication, Feedback History & Internal Notes */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-7 space-y-4">
          <SectionHeading eyebrow="Two-Way Feedback" title="Send Direct Message or Feedback" />
          <div className="space-y-3">
            <Input
              label="Subject"
              placeholder="e.g., Next steps after Logical Reasoning test"
              value={msgTitle}
              onChange={(e) => setMsgTitle(e.target.value)}
            />
            <textarea
              rows={3}
              value={msgBody}
              onChange={(e) => setMsgBody(e.target.value)}
              placeholder="Write actionable feedback for this candidate..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-xs sm:text-sm text-chalk"
            />
            <Button variant="acid" size="sm" loading={sending} leftIcon={<Mail className="h-3.5 w-3.5" />} onClick={handleSendMessage}>
              Send Feedback to {student.fullName}
            </Button>
          </div>

          <div className="pt-3 border-t border-bordergrey space-y-2">
            <p className="font-mono text-[10px] uppercase text-copper">
              Communication & Response History ({communications.length + adminResponses.length})
            </p>
            {communications.slice(0, 5).map((m) => (
              <div key={m.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold text-chalk">{m.title}</span>
                  <Badge tone="neutral">{m.type}</Badge>
                </div>
                <p className="text-ash">{m.message}</p>
                <p className="font-mono text-[10px] text-ash">{m.senderName} • {formatDateTime(m.createdAt)}</p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel className="lg:col-span-5 space-y-4">
          <SectionHeading eyebrow="Internal Log" title="Administrative Notes" />
          <div className="space-y-2.5">
            <textarea
              rows={3}
              value={noteInput}
              onChange={(e) => setNoteInput(e.target.value)}
              placeholder="Private coordinator note (visible only to Admins)..."
              className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-xs sm:text-sm text-chalk"
            />
            <Button variant="outline" size="sm" leftIcon={<StickyNote className="h-3.5 w-3.5" />} onClick={handleAddNote}>
              Record Admin Note
            </Button>
          </div>

          <div className="space-y-2 pt-2 border-t border-bordergrey">
            {notes.length === 0 ? (
              <p className="text-xs text-ash">No administrative notes recorded yet.</p>
            ) : (
              notes.map((n) => (
                <div key={n.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1">
                  <p className="text-chalk">{n.note}</p>
                  <p className="font-mono text-[10px] text-ash">
                    {n.adminName} • {formatDateTime(n.createdAt)}
                  </p>
                </div>
              ))
            )}
          </div>
        </Panel>
      </div>
    </div>
  );
}
