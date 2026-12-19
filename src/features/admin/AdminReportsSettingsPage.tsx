import { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileSpreadsheet,
  Plus,
  Printer,
  Save,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { useAuth } from '@/app/providers/AuthContext';
import { useToast } from '@/app/providers/ToastContext';
import { ModuleComparisonBarChart } from '@/components/charts/CarbonCharts';
import { EditorialReveal } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { Tabs } from '@/components/ui/Tabs';
import { ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { adminOpsService } from '@/services/adminOpsService';
import { AdminOverviewData, adminService } from '@/services/adminService';
import { questionBankService } from '@/services/questionBankService';
import { resumeService } from '@/services/resumeService';
import {
  AdminAuditEntry,
  BankQuestion,
  PlatformSettings,
  QuestionUsageStats,
  UserProfile,
} from '@/types/domain';
import { downloadCsvFile, downloadJsonFile, exportPrintableReport } from '@/utils/exporters';
import { formatDateTime } from '@/utils/formatters';
import { AdminSubRole, hasAdminPermission } from '@/utils/permissions';

export function AdminReportsPage() {
  const { showToast } = useToast();
  const [overview, setOverview] = useState<AdminOverviewData | null>(null);
  const [questions, setQuestions] = useState<BankQuestion[]>([]);
  const [usage, setUsage] = useState<Record<string, QuestionUsageStats>>({});
  const [reportKey, setReportKey] = useState('student_performance');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [ov, bank] = await Promise.all([
        adminService.getOverview('all'),
        questionBankService.getAllForAdmin(),
      ]);
      setOverview(ov);
      setQuestions(bank.questions);
      setUsage(bank.usage);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate reports.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error || !overview) return <ErrorState message={error} onRetry={load} />;

  const flaggedQuestions = questions.filter((q) => {
    const st = usage[q.id];
    return st && st.attempts >= 3 && st.correctRate < 50;
  });

  const buildSelectedDataset = async () => {
    const [subs, resData, bg, acts] = await Promise.all([
      adminService.getCohortSubmissions(),
      resumeService.getAdminResumeOverview(),
      adminOpsService.getBatchesAndGroups(),
      adminService.getActivities({}),
    ]);

    switch (reportKey) {
      case 'assessment_results':
        return {
          title: 'Assessment Results Report',
          headers: ['Student', 'Category', 'Difficulty', 'Correct', 'Score%', 'Submitted'],
          rows: subs.aptitudeAttempts.map((a) => [a.studentName || 'Student', a.category, a.difficulty, `${a.correctCount}/${a.totalQuestions}`, a.score, a.submittedAt]),
        };
      case 'batch_performance':
        return {
          title: 'Batch Performance Report',
          headers: ['Batch', 'Department', 'Year', 'Students', 'Avg Readiness%'],
          rows: bg.batches.map((b) => {
            const members = overview.students.filter((s) => s.batchId === b.id);
            const avg = members.length ? Math.round(members.reduce((x, m) => x + m.overallProgress, 0) / members.length) : 0;
            return [b.name, b.department, b.graduationYear, members.length, avg];
          }),
        };
      case 'coding_performance':
        return {
          title: 'Coding Performance Report',
          headers: ['Student', 'Problem', 'Language', 'Status', 'Cases', 'RuntimeMs'],
          rows: subs.codingSubmissions.map((c) => [c.studentName || 'Student', c.problemTitle, c.language, c.status, `${c.passedCases}/${c.totalCases}`, c.runtimeMs]),
        };
      case 'sql_performance':
        return {
          title: 'SQL Performance Report',
          headers: ['Student', 'Problem', 'Status', 'RowsMatched', 'Submitted'],
          rows: subs.sqlSubmissions.map((s) => [s.studentName || 'Student', s.problemTitle, s.status, s.rowsMatched, s.submittedAt]),
        };
      case 'interview_performance':
        return {
          title: 'Interview Performance Report',
          headers: ['Student', 'Type', 'Topic', 'Overall%', 'Tech%', 'Comm%', 'Created'],
          rows: subs.interviewReports.map((r) => [r.studentName || 'Student', r.type, r.topic, r.overallScore, r.dimensions.technicalKnowledge, r.dimensions.communication, r.createdAt]),
        };
      case 'resume_reviews':
        return {
          title: 'Resume Reviews Report',
          headers: ['Student', 'Version', 'FileName', 'ATS Score', 'Status', 'Uploaded'],
          rows: resData.versions.map((v) => [v.studentName, `v${v.version}`, v.fileName, v.report.overallScore, v.reviewStatus, v.uploadedAt]),
        };
      case 'student_activity':
        return {
          title: 'Student Activity Report',
          headers: ['Student', 'Module', 'Description', 'Classification', 'Status', 'Timestamp'],
          rows: acts.map((a) => [a.studentName, a.module, a.description, a.classification, a.status, a.createdAt]),
        };
      case 'platform_engagement':
        return {
          title: 'Platform Engagement Summary',
          headers: ['Metric', 'Value'],
          rows: Object.entries(overview.kpis).map(([k, v]) => [k, v]),
        };
      default:
        return {
          title: 'Student Performance Report',
          headers: ['Code', 'Name', 'Email', 'Department', 'Overall%', 'Aptitude%', 'CodingSolved', 'SQLSolved', 'Interviews', 'Status'],
          rows: overview.students.map((s) => [s.studentCode || s.id, s.fullName, s.email, s.department, s.overallProgress, s.aptitudeScore, s.codingSolved, s.sqlSolved, s.interviewsCompleted, s.status]),
        };
    }
  };

  const handleExportCsv = async () => {
    const ds = await buildSelectedDataset();
    downloadCsvFile(`${reportKey}-${new Date().toISOString().slice(0, 10)}.csv`, ds.headers, ds.rows);
    showToast({ title: `${ds.title} Exported (CSV)`, type: 'success' });
  };

  const handlePrintPdf = async () => {
    const ds = await buildSelectedDataset();
    exportPrintableReport(ds.title, 'AI-Based Interview Preparation System • Administrative Report', ds.headers, ds.rows);
    showToast({ title: 'Printable PDF Report Opened', type: 'info' });
  };

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="System Analytics & Multi-Format Exports"
          title="Platform Reports & Question Quality Diagnostics"
          subtitle="Generate CSV or Printable PDF exports across all 9 operational categories using live synchronized data."
        />
      </EditorialReveal>

      <Panel surface="charcoal" className="flex flex-wrap items-end gap-4">
        <div className="w-72">
          <Select
            label="Report Category (9 Datasets)"
            value={reportKey}
            onChange={(e) => setReportKey(e.target.value)}
            options={[
              { value: 'student_performance', label: '1. Student Performance' },
              { value: 'assessment_results', label: '2. Assessment Results' },
              { value: 'batch_performance', label: '3. Batch Performance' },
              { value: 'coding_performance', label: '4. Coding Performance' },
              { value: 'sql_performance', label: '5. SQL Performance' },
              { value: 'interview_performance', label: '6. Interview Performance' },
              { value: 'resume_reviews', label: '7. Resume Reviews' },
              { value: 'student_activity', label: '8. Student Activity' },
              { value: 'platform_engagement', label: '9. Platform Engagement' },
            ]}
          />
        </div>
        <Button variant="acid" size="sm" leftIcon={<FileSpreadsheet className="h-4 w-4" />} onClick={handleExportCsv}>
          Download CSV / Excel
        </Button>
        <Button variant="outline" size="sm" leftIcon={<Printer className="h-4 w-4" />} onClick={handlePrintPdf}>
          Export Printable PDF
        </Button>
      </Panel>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-6 space-y-4">
          <SectionHeading eyebrow="Benchmarks" title="Module Averages vs Target (80%)" />
          <ModuleComparisonBarChart data={overview.moduleAverages} />
        </Panel>

        <Panel className="lg:col-span-6 space-y-4">
          <SectionHeading
            eyebrow="Question Quality Alerts"
            title="Questions Below 50% Correctness"
          />
          {flaggedQuestions.length === 0 ? (
            <p className="text-xs text-ash">All tracked questions currently achieve ≥ 50% accuracy.</p>
          ) : (
            <div className="space-y-2.5">
              {flaggedQuestions.map((q) => {
                const st = usage[q.id];
                return (
                  <div key={q.id} className="rounded border border-semantic-warning/40 bg-semantic-warning/10 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-chalk flex items-center gap-1.5">
                        <AlertTriangle className="h-3.5 w-3.5 text-semantic-warning" /> {q.title}
                      </span>
                      <Badge tone="warning">{st.correctRate}% correct ({st.attempts} attempts)</Badge>
                    </div>
                    <p className="text-ash">{q.category} • {q.difficulty}</p>
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}

export function AdminSettingsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canConfigure = hasAdminPermission(user, 'manage_admins_settings');

  const [activeTab, setActiveTab] = useState('settings');
  const [settings, setSettings] = useState<PlatformSettings | null>(null);
  const [audit, setAudit] = useState<AdminAuditEntry[]>([]);
  const [admins, setAdmins] = useState<UserProfile[]>([]);
  const [auditFilter, setAuditFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Create Admin Modal
  const [newAdminOpen, setNewAdminOpen] = useState(false);
  const [admName, setAdmName] = useState('');
  const [admEmail, setAdmEmail] = useState('');
  const [admRole, setAdmRole] = useState<AdminSubRole>('Student Manager');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [s, a] = await Promise.all([adminService.getSettings(), adminService.getAuditTrail()]);
      setSettings(s);
      setAudit(a);
      if (canConfigure) {
        setAdmins(await adminOpsService.getAdminAccounts());
      }
    } finally {
      setLoading(false);
    }
  }, [canConfigure]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading || !settings) return <WorkspaceSkeleton />;

  const handleSave = async () => {
    setSaving(true);
    try {
      const next = await adminService.updateSettings(settings);
      setSettings(next);
      showToast({ title: 'Platform Configuration Updated', type: 'success' });
      setAudit(await adminService.getAuditTrail());
    } catch (err) {
      showToast({ title: 'Permission Error', description: err instanceof Error ? err.message : 'Blocked', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleCreateAdmin = async () => {
    try {
      await adminOpsService.createAdminAccount({
        fullName: admName,
        email: admEmail,
        adminRole: admRole,
      });
      setNewAdminOpen(false);
      setAdmName('');
      setAdmEmail('');
      showToast({ title: `Admin Account Provisioned (${admRole})`, type: 'success' });
      await load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const filteredAudit =
    auditFilter === 'All' ? audit : audit.filter((entry) => entry.targetType === auditFilter);

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="System Governance & RBAC"
          title="Platform Settings, Admin Permissions & Audit Trail"
          subtitle="Manage platform defaults, resume upload policies, maintenance mode, multi-role admin accounts, and audit history."
        />
        {canConfigure && (
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Download className="h-4 w-4" />}
            onClick={() => {
              downloadJsonFile(`platform-backup-${new Date().toISOString().slice(0, 10)}.json`, adminOpsService.exportWorkspaceSnapshot());
              showToast({ title: 'Workspace JSON Snapshot Exported', type: 'success' });
            }}
          >
            Export Backup Snapshot
          </Button>
        )}
      </EditorialReveal>

      <Tabs
        activeTab={activeTab}
        onChange={setActiveTab}
        layoutId="admin-settings-tabs"
        tabs={[
          { id: 'settings', label: 'Platform Controls' },
          ...(canConfigure ? [{ id: 'admins', label: 'Admin Roles & Users', count: admins.length }] : []),
          { id: 'audit', label: 'Audit Trail', count: audit.length },
        ]}
      />

      {activeTab === 'settings' && (
        <Panel surface="charcoal" className="max-w-2xl space-y-4">
          <p className="font-mono text-xs uppercase tracking-wider text-copper flex items-center gap-2">
            <ShieldCheck className="h-4 w-4" /> Platform Configuration & Upload Policies
          </p>
          <Input label="Platform Title" value={settings.platformTitle} onChange={(e) => setSettings({ ...settings, platformTitle: e.target.value })} />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Input label="Pass Threshold (%)" type="number" value={String(settings.defaultPassThreshold)} onChange={(e) => setSettings({ ...settings, defaultPassThreshold: Number(e.target.value) })} />
            <Input label="Auto-Flag Below (%)" type="number" value={String(settings.autoFlagScoreBelow)} onChange={(e) => setSettings({ ...settings, autoFlagScoreBelow: Number(e.target.value) })} />
            <Input label="Max Resume Size (MB)" type="number" value={String(settings.maxResumeSizeMb ?? 5)} onChange={(e) => setSettings({ ...settings, maxResumeSizeMb: Number(e.target.value) })} />
          </div>
          <label className="flex items-center justify-between rounded border border-bordergrey bg-carbon p-3 text-xs text-chalk cursor-pointer">
            <span>Allow Self-Registration in Public Portal</span>
            <input type="checkbox" checked={settings.allowSelfRegistration} onChange={(e) => setSettings({ ...settings, allowSelfRegistration: e.target.checked })} />
          </label>
          <label className="flex items-center justify-between rounded border border-semantic-warning/40 bg-semantic-warning/10 p-3 text-xs text-chalk cursor-pointer">
            <span>Enable Maintenance Mode (Pauses Student Logins)</span>
            <input type="checkbox" checked={Boolean(settings.maintenanceMode)} onChange={(e) => setSettings({ ...settings, maintenanceMode: e.target.checked })} />
          </label>
          {settings.maintenanceMode && (
            <Input
              label="Maintenance Notice Banner"
              value={settings.maintenanceBanner}
              onChange={(e) => setSettings({ ...settings, maintenanceBanner: e.target.value })}
              placeholder="Platform maintenance in progress..."
            />
          )}
          <Button variant="acid" disabled={!canConfigure} loading={saving} leftIcon={<Save className="h-4 w-4" />} onClick={handleSave}>
            Save Configuration
          </Button>
        </Panel>
      )}

      {activeTab === 'admins' && canConfigure && (
        <Panel className="space-y-4">
          <div className="flex items-center justify-between">
            <SectionHeading eyebrow="Role-Based Access Control" title="Administrator Accounts" />
            <Button variant="acid" size="sm" leftIcon={<UserPlus className="h-4 w-4" />} onClick={() => setNewAdminOpen(true)}>
              Provision Admin
            </Button>
          </div>
          <div className="space-y-2.5">
            {admins.map((adm) => (
              <div key={adm.id} className="rounded border border-bordergrey bg-carbon p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-chalk">{adm.fullName}</span>
                    <Badge tone="acid">{adm.adminRole || 'Super Admin'}</Badge>
                    <Badge tone={adm.status === 'Active' ? 'success' : 'neutral'}>{adm.status}</Badge>
                  </div>
                  <p className="font-mono text-[11px] text-ash mt-1">{adm.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={`Assign role for ${adm.fullName}`}
                    value={adm.adminRole || 'Super Admin'}
                    onChange={async (e) => {
                      await adminOpsService.updateAdminRoleAndStatus(adm.id, {
                        adminRole: e.target.value as AdminSubRole,
                      });
                      showToast({ title: 'Admin Role & Permissions Updated', type: 'success' });
                      load();
                    }}
                    className="rounded border border-bordergrey bg-elevated px-2.5 py-1.5 text-xs text-chalk"
                  >
                    <option value="Super Admin">Super Admin</option>
                    <option value="Student Manager">Student Manager</option>
                    <option value="Assessment Admin">Assessment Admin</option>
                    <option value="Resume Reviewer">Resume Reviewer</option>
                    <option value="Analytics Admin">Analytics Admin</option>
                  </select>
                  {adm.id !== 'usr-adm-01' && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={async () => {
                        await adminOpsService.updateAdminRoleAndStatus(adm.id, { revoke: true });
                        showToast({ title: 'Admin Access Revoked', type: 'info' });
                        load();
                      }}
                    >
                      Revoke
                    </Button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      {activeTab === 'audit' && (
        <Panel className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <SectionHeading eyebrow="Security & Traceability" title="Centralized Admin Audit Log" />
            <div className="w-48">
              <Select
                value={auditFilter}
                onChange={(e) => setAuditFilter(e.target.value)}
                options={['All', 'student', 'batch', 'assessment', 'question', 'resume', 'interview', 'communication', 'admin_user', 'settings']}
              />
            </div>
          </div>
          <div className="space-y-2 max-h-[480px] overflow-y-auto pr-1">
            {filteredAudit.map((entry) => (
              <div key={entry.id} className="rounded border border-bordergrey bg-carbon p-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-chalk">{entry.action}</span>
                  <div className="flex items-center gap-1.5">
                    <Badge tone={entry.outcome === 'Blocked' ? 'error' : 'moss'}>{entry.targetType}</Badge>
                    {entry.outcome && <Badge tone={entry.outcome === 'Blocked' ? 'error' : 'success'}>{entry.outcome}</Badge>}
                  </div>
                </div>
                <p className="text-ash">{entry.details}</p>
                {(entry.previousValue || entry.updatedValue) && (
                  <p className="font-mono text-[10px] text-copper">
                    {entry.previousValue ? `Before: ${entry.previousValue}` : ''} {entry.updatedValue ? `→ After: ${entry.updatedValue}` : ''}
                  </p>
                )}
                <p className="font-mono text-[10px] text-ash">
                  {entry.adminName} • {formatDateTime(entry.createdAt)}
                </p>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <Modal open={newAdminOpen} onClose={() => setNewAdminOpen(false)} title="Create Scoped Admin Account">
        <div className="space-y-3.5">
          <Input label="Full Name" value={admName} onChange={(e) => setAdmName(e.target.value)} />
          <Input label="Email Address" value={admEmail} onChange={(e) => setAdmEmail(e.target.value)} />
          <Select
            label="Admin Sub-Role"
            value={admRole}
            onChange={(e) => setAdmRole(e.target.value as AdminSubRole)}
            options={['Student Manager', 'Assessment Admin', 'Resume Reviewer', 'Analytics Admin', 'Super Admin']}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setNewAdminOpen(false)}>Cancel</Button>
            <Button variant="acid" leftIcon={<Plus className="h-4 w-4" />} onClick={handleCreateAdmin}>Provision Admin</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
