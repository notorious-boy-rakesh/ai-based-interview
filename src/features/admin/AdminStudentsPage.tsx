import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Download,
  Edit3,
  FileUp,
  KeyRound,
  Plus,
  Search,
  Trash2,
  UserCheck,
} from 'lucide-react';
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
import { adminOpsService } from '@/services/adminOpsService';
import { AccountStatus, CohortStudentRecord, StudentBatch } from '@/types/domain';
import { downloadCsvFile } from '@/utils/exporters';
import { formatDateTime } from '@/utils/formatters';
import { hasAdminPermission } from '@/utils/permissions';

const SAMPLE_STUDENT_CSV = `fullName,email,department,graduationYear,studentCode
Devika Menon,devika.m@university.edu,Computer Science,2026,STU-2026-109
Siddharth Rao,sid.rao@university.edu,Information Technology,2026,STU-2026-110`;

export function AdminStudentsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = hasAdminPermission(user, 'manage_students');

  const [students, setStudents] = useState<CohortStudentRecord[]>([]);
  const [batches, setBatches] = useState<StudentBatch[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [participationFilter, setParticipationFilter] = useState('All');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkBatchId, setBulkBatchId] = useState('');

  // Create / Edit modal
  const [formOpen, setFormOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<CohortStudentRecord | null>(null);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [department, setDepartment] = useState('Computer Science');
  const [graduationYear, setGraduationYear] = useState('2026');
  const [batchId, setBatchId] = useState('');
  const [targetRole, setTargetRole] = useState('Software Development Engineer');
  const [saving, setSaving] = useState(false);

  // Suspend modal
  const [suspendTarget, setSuspendTarget] = useState<CohortStudentRecord | null>(null);
  const [suspendReason, setSuspendReason] = useState('');

  // Controlled Soft Delete modal
  const [deleteTarget, setDeleteTarget] = useState<CohortStudentRecord | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // CSV Import modal
  const [importOpen, setImportOpen] = useState(false);
  const [csvText, setCsvText] = useState(SAMPLE_STUDENT_CSV);
  const [importReport, setImportReport] = useState<{ imported: number; rejected: Array<{ line: number; reason: string }> } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [list, bg] = await Promise.all([
        adminOpsService.getAllStudents(false),
        adminOpsService.getBatchesAndGroups(),
      ]);
      setStudents(list);
      setBatches(bg.batches.filter((b) => !b.archived));
      if (!bulkBatchId && bg.batches[0]) setBulkBatchId(bg.batches[0].id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load students.');
    } finally {
      setLoading(false);
    }
  }, [bulkBatchId]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const filtered = students.filter((s) => {
    const term = search.trim().toLowerCase();
    const matchSearch =
      !term ||
      s.fullName.toLowerCase().includes(term) ||
      s.email.toLowerCase().includes(term) ||
      s.id.toLowerCase().includes(term) ||
      (s.studentCode || '').toLowerCase().includes(term) ||
      s.department.toLowerCase().includes(term);

    const matchStatus = statusFilter === 'All' || s.status === statusFilter;
    const hasAssessment =
      s.aptitudeScore > 0 || s.codingSolved > 0 || s.sqlSolved > 0 || s.interviewsCompleted > 0;
    const matchParticipation =
      participationFilter === 'All' ||
      (participationFilter === 'Active Assessments' ? hasAssessment : !hasAssessment);

    return matchSearch && matchStatus && matchParticipation;
  });

  const openCreate = () => {
    setEditingStudent(null);
    setFullName('');
    setEmail('');
    setStudentCode('');
    setDepartment('Computer Science');
    setGraduationYear('2026');
    setBatchId(batches[0]?.id || '');
    setTargetRole('Software Development Engineer');
    setFormOpen(true);
  };

  const openEdit = (s: CohortStudentRecord) => {
    setEditingStudent(s);
    setFullName(s.fullName);
    setEmail(s.email);
    setStudentCode(s.studentCode || '');
    setDepartment(s.department);
    setGraduationYear(s.graduationYear);
    setBatchId(s.batchId || '');
    setTargetRole(s.targetRole || 'Software Development Engineer');
    setFormOpen(true);
  };

  const handleSaveStudent = async () => {
    setSaving(true);
    try {
      if (editingStudent) {
        await adminOpsService.updateStudentAccount(editingStudent.id, {
          fullName,
          email,
          studentCode,
          department,
          graduationYear,
          batchId,
          targetRole,
        });
        showToast({ title: 'Student Profile Updated', type: 'success' });
      } else {
        await adminOpsService.createStudentAccount({
          fullName,
          email,
          studentCode,
          department,
          graduationYear,
          batchId,
          targetRole,
        });
        showToast({ title: 'Student Account Created', type: 'success' });
      }
      setFormOpen(false);
      await load();
    } catch (err) {
      showToast({ title: 'Save Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    } finally {
      setSaving(false);
    }
  };

  const handleStatusChange = async (s: CohortStudentRecord, status: AccountStatus) => {
    if (status === 'Suspended') {
      setSuspendTarget(s);
      setSuspendReason('');
      return;
    }
    try {
      await adminOpsService.setStudentAccountStatus(s.id, status);
      showToast({ title: `${s.fullName} → ${status}`, type: 'success' });
      await load();
    } catch (err) {
      showToast({ title: 'Permission / Update Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const handleConfirmSuspend = async () => {
    if (!suspendTarget) return;
    try {
      await adminOpsService.setStudentAccountStatus(suspendTarget.id, 'Suspended', suspendReason);
      setSuspendTarget(null);
      showToast({ title: 'Student Account Suspended', type: 'warning' });
      await load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const handlePasswordReset = async (s: CohortStudentRecord) => {
    try {
      const res = await adminOpsService.initiatePasswordResetForStudent(s.id);
      showToast({ title: 'Reset Initiated', description: res.message, type: 'info' });
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    if (deleteConfirmText.trim().toLowerCase() !== deleteTarget.email.toLowerCase()) {
      showToast({ title: 'Type exact student email to confirm', type: 'warning' });
      return;
    }
    try {
      await adminOpsService.softDeleteStudent(deleteTarget.id);
      setDeleteTarget(null);
      setDeleteConfirmText('');
      showToast({ title: 'Student Soft-Deleted (History Preserved)', type: 'info' });
      await load();
    } catch (err) {
      showToast({ title: 'Cannot Delete', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const handleBulk = async (action: 'activate' | 'deactivate' | 'suspend' | 'assign_batch') => {
    try {
      await adminOpsService.bulkStudentAction(selectedIds, action, bulkBatchId);
      setSelectedIds([]);
      showToast({ title: `Bulk ${action} applied`, type: 'success' });
      await load();
    } catch (err) {
      showToast({ title: 'Bulk Operation Failed', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const handleExportStudents = () => {
    downloadCsvFile(
      `students-export-${new Date().toISOString().slice(0, 10)}.csv`,
      ['StudentID', 'Code', 'FullName', 'Email', 'Department', 'Year', 'Batch', 'Overall%', 'Status', 'LastLogin'],
      filtered.map((s) => [
        s.id,
        s.studentCode || '',
        s.fullName,
        s.email,
        s.department,
        s.graduationYear,
        s.batchName || '',
        s.overallProgress,
        s.status,
        s.lastLoginAt || s.lastActive,
      ])
    );
    showToast({ title: 'Students Exported to CSV', type: 'success' });
  };

  const handleCsvImport = async () => {
    try {
      const res = await adminOpsService.importStudentsCsv(csvText);
      setImportReport(res);
      if (res.imported > 0) {
        showToast({ title: `Imported ${res.imported} Student(s)`, type: 'success' });
        await load();
      }
    } catch (err) {
      showToast({ title: 'CSV Import Failed', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Student Account Authority"
          title="Complete Student CRUD & Cohort Operations"
          subtitle="Create, edit, suspend/reactivate, reset credentials, assign batches, bulk import/export CSV, and archive accounts safely."
        />
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" leftIcon={<Download className="h-4 w-4" />} onClick={handleExportStudents}>
            Export CSV
          </Button>
          {canManage && (
            <>
              <Button variant="outline" size="sm" leftIcon={<FileUp className="h-4 w-4" />} onClick={() => { setImportReport(null); setImportOpen(true); }}>
                Import CSV
              </Button>
              <Button variant="acid" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                Create Student
              </Button>
            </>
          )}
        </div>
      </EditorialReveal>

      <Panel className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Input
          label="Search Student"
          placeholder="Name, email, STU code, dept..."
          leftIcon={<Search className="h-4 w-4" />}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Select
          label="Account Status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={['All', 'Active', 'Needs Attention', 'Inactive', 'Suspended']}
        />
        <Select
          label="Assessment Participation"
          value={participationFilter}
          onChange={(e) => setParticipationFilter(e.target.value)}
          options={['All', 'Active Assessments', 'No Assessments Yet']}
        />
      </Panel>

      {canManage && selectedIds.length > 0 && (
        <Panel surface="charcoal" className="flex flex-wrap items-center justify-between gap-3">
          <span className="font-mono text-xs text-acidtext font-semibold">
            {selectedIds.length} student(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={bulkBatchId}
              onChange={(e) => setBulkBatchId(e.target.value)}
              className="rounded border border-bordergrey bg-carbon px-2.5 py-1.5 text-xs text-chalk"
            >
              {batches.map((b) => (
                <option key={b.id} value={b.id}>{b.name}</option>
              ))}
            </select>
            <Button variant="outline" size="sm" onClick={() => handleBulk('assign_batch')}>Assign Batch</Button>
            <Button variant="outline" size="sm" onClick={() => handleBulk('activate')}>Activate</Button>
            <Button variant="outline" size="sm" onClick={() => handleBulk('suspend')}>Suspend</Button>
            <Button variant="ghost" size="sm" onClick={() => handleBulk('deactivate')}>Deactivate</Button>
          </div>
        </Panel>
      )}

      <Panel className="space-y-4">
        <div className="flex items-center justify-between text-xs text-ash font-mono">
          <span>Showing {filtered.length} active-directory student(s)</span>
          <span className="flex items-center gap-1.5">
            <UserCheck className="h-3.5 w-3.5 text-acidtext" /> Passwords never exposed
          </span>
        </div>

        {filtered.length === 0 ? (
          <EmptyState title="No students match your filters" />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-bordergrey font-mono text-[11px] uppercase text-ash">
                  {canManage && (
                    <th className="py-2.5 pr-3">
                      <input
                        type="checkbox"
                        aria-label="Select all students"
                        checked={selectedIds.length === filtered.length && filtered.length > 0}
                        onChange={(e) => setSelectedIds(e.target.checked ? filtered.map((f) => f.id) : [])}
                      />
                    </th>
                  )}
                  <th className="py-2.5 pr-4">Student & Code</th>
                  <th className="py-2.5 pr-4">Batch / Dept</th>
                  <th className="py-2.5 pr-4">Progress</th>
                  <th className="py-2.5 pr-4">Created / Last Login</th>
                  <th className="py-2.5 pr-4">Status</th>
                  <th className="py-2.5 text-right">Controls</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-bordergrey">
                {filtered.map((s) => (
                  <tr key={s.id}>
                    {canManage && (
                      <td className="py-3 pr-3">
                        <input
                          type="checkbox"
                          aria-label={`Select ${s.fullName}`}
                          checked={selectedIds.includes(s.id)}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked ? [...prev, s.id] : prev.filter((x) => x !== s.id)
                            )
                          }
                        />
                      </td>
                    )}
                    <td className="py-3 pr-4">
                      <Link to={`/admin/students/${s.id}`} className="font-semibold text-chalk hover:text-acidtext">
                        {s.fullName}
                      </Link>
                      <p className="font-mono text-[11px] text-ash">{s.email}</p>
                      <p className="font-mono text-[10px] text-copper">{s.studentCode || s.id}</p>
                    </td>
                    <td className="py-3 pr-4 text-xs text-ash">
                      <p className="text-chalk">{s.batchName || 'Unassigned'}</p>
                      <p>{s.department} ({s.graduationYear})</p>
                    </td>
                    <td className="py-3 pr-4 font-mono font-bold text-acidtext">{s.overallProgress}%</td>
                    <td className="py-3 pr-4 text-[11px] text-ash">
                      <p>Joined: {s.joinedAt ? formatDateTime(s.joinedAt) : 'Seed'}</p>
                      <p>Login: {s.lastLoginAt ? formatDateTime(s.lastLoginAt) : formatDateTime(s.lastActive)}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <Badge tone={s.status === 'Active' ? 'success' : s.status === 'Suspended' ? 'error' : s.status === 'Inactive' ? 'neutral' : 'warning'}>
                        {s.status}
                      </Badge>
                    </td>
                    <td className="py-3 text-right">
                      <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                        {canManage && (
                          <>
                            <select
                              aria-label={`Change status for ${s.fullName}`}
                              value={s.status}
                              onChange={(e) => handleStatusChange(s, e.target.value as AccountStatus)}
                              className="rounded border border-bordergrey bg-carbon px-2 py-1 text-xs text-chalk"
                            >
                              <option value="Active">Active</option>
                              <option value="Needs Attention">Needs Attention</option>
                              <option value="Inactive">Deactivate</option>
                              <option value="Suspended">Suspend</option>
                            </select>
                            <Button variant="ghost" size="sm" aria-label={`Edit ${s.fullName}`} onClick={() => openEdit(s)}>
                              <Edit3 className="h-3.5 w-3.5" />
                            </Button>
                            <Button variant="ghost" size="sm" aria-label={`Reset password ${s.fullName}`} onClick={() => handlePasswordReset(s)}>
                              <KeyRound className="h-3.5 w-3.5 text-copper" />
                            </Button>
                            <Button variant="ghost" size="sm" aria-label={`Delete ${s.fullName}`} onClick={() => { setDeleteTarget(s); setDeleteConfirmText(''); }}>
                              <Trash2 className="h-3.5 w-3.5 text-semantic-error" />
                            </Button>
                          </>
                        )}
                        <Link to={`/admin/students/${s.id}`}>
                          <Button variant="outline" size="sm">360°</Button>
                        </Link>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* Create / Edit Student Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingStudent ? `Edit Student: ${editingStudent.fullName}` : 'Create Student Account'}
      >
        <div className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Full Name" value={fullName} onChange={(e) => setFullName(e.target.value)} />
            <Input label="Email Address" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input label="Student Code / ID" placeholder="STU-2026-105" value={studentCode} onChange={(e) => setStudentCode(e.target.value)} />
            <Input label="Department" value={department} onChange={(e) => setDepartment(e.target.value)} />
            <Input label="Graduation Year" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} />
            <Select
              label="Assigned Batch"
              value={batchId}
              onChange={(e) => setBatchId(e.target.value)}
              options={[{ value: '', label: 'Unassigned' }, ...batches.map((b) => ({ value: b.id, label: b.name }))]}
            />
          </div>
          <Input label="Target Role" value={targetRole} onChange={(e) => setTargetRole(e.target.value)} />
          {!editingStudent && (
            <p className="text-[11px] text-ash">
              New demonstration student accounts receive the default onboarding passcode without exposing credentials in tables.
            </p>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setFormOpen(false)}>Cancel</Button>
            <Button variant="acid" loading={saving} onClick={handleSaveStudent}>
              {editingStudent ? 'Save Changes' : 'Create Student'}
            </Button>
          </div>
        </div>
      </Modal>

      {/* Suspend Account Modal */}
      <Modal open={Boolean(suspendTarget)} onClose={() => setSuspendTarget(null)} title={`Suspend ${suspendTarget?.fullName || ''}`}>
        <div className="space-y-4">
          <p className="text-xs text-ash">
            Suspending blocks the candidate from signing in until reactivated by an administrator.
          </p>
          <Input label="Suspension Reason" placeholder="e.g., Assessment conduct hold" value={suspendReason} onChange={(e) => setSuspendReason(e.target.value)} />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setSuspendTarget(null)}>Cancel</Button>
            <Button variant="danger" onClick={handleConfirmSuspend}>Confirm Suspension</Button>
          </div>
        </div>
      </Modal>

      {/* Controlled Soft Delete Modal */}
      <Modal open={Boolean(deleteTarget)} onClose={() => setDeleteTarget(null)} title="Controlled Account Archival (Soft Delete)">
        {deleteTarget && (
          <div className="space-y-4">
            <p className="text-xs text-semantic-error">
              Consequence: {deleteTarget.fullName} will be deactivated and removed from active rosters while historical assessment attempts and audit logs remain preserved.
            </p>
            <Input
              label={`Type "${deleteTarget.email}" to confirm`}
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="ghost" onClick={() => setDeleteTarget(null)}>Cancel</Button>
              <Button variant="danger" onClick={handleConfirmDelete}>Confirm Soft Delete</Button>
            </div>
          </div>
        )}
      </Modal>

      {/* CSV Import Modal */}
      <Modal open={importOpen} onClose={() => setImportOpen(false)} title="Import Students via CSV">
        <div className="space-y-4">
          <p className="text-xs text-ash">Format: fullName,email,department,graduationYear,studentCode</p>
          <textarea
            rows={6}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            className="w-full rounded border border-bordergrey bg-carbon p-3 font-mono text-xs text-chalk"
          />
          {importReport && (
            <div className="rounded border border-bordergrey bg-elevated p-3 text-xs space-y-1">
              <p className="font-semibold text-acidtext">Imported: {importReport.imported} • Rejected: {importReport.rejected.length}</p>
              {importReport.rejected.map((r) => (
                <p key={r.line} className="text-semantic-error">Line {r.line}: {r.reason}</p>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setImportOpen(false)}>Close</Button>
            <Button variant="acid" onClick={handleCsvImport}>Import CSV Rows</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
