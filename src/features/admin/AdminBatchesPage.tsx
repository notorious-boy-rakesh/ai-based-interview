import { useCallback, useEffect, useState } from 'react';
import { Archive, FolderKanban, Plus, Search, Users } from 'lucide-react';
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
import { adminOpsService } from '@/services/adminOpsService';
import { CohortStudentRecord, StudentBatch, StudentGroup } from '@/types/domain';
import { hasAdminPermission } from '@/utils/permissions';

export function AdminBatchesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const canManage = hasAdminPermission(user, 'manage_batches');

  const [batches, setBatches] = useState<StudentBatch[]>([]);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  const [students, setStudents] = useState<CohortStudentRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeTab, setActiveTab] = useState('batches');
  const [search, setSearch] = useState('');

  // Create Batch/Group Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [name, setName] = useState('');
  const [deptOrCat, setDeptOrCat] = useState('Computer Science');
  const [year, setYear] = useState('2026');
  const [desc, setDesc] = useState('');

  // Member assignment modal
  const [assignGroup, setAssignGroup] = useState<StudentGroup | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminOpsService.getBatchesAndGroups();
      setBatches(res.batches);
      setGroups(res.groups);
      setStudents(res.students);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load batches and groups.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  const handleCreate = async () => {
    try {
      if (activeTab === 'batches') {
        await adminOpsService.createBatch({ name, department: deptOrCat, graduationYear: year, description: desc });
        showToast({ title: 'Batch Created', type: 'success' });
      } else {
        await adminOpsService.createGroup({ name, category: deptOrCat, description: desc, batchId: batches[0]?.id });
        showToast({ title: 'Study Group Created', type: 'success' });
      }
      setModalOpen(false);
      setName('');
      setDesc('');
      await load();
    } catch (err) {
      showToast({ title: 'Error', description: err instanceof Error ? err.message : 'Error', type: 'error' });
    }
  };

  const term = search.trim().toLowerCase();
  const filteredBatches = batches.filter(
    (b) => !term || b.name.toLowerCase().includes(term) || b.department.toLowerCase().includes(term)
  );
  const filteredGroups = groups.filter(
    (g) => !term || g.name.toLowerCase().includes(term) || g.category.toLowerCase().includes(term)
  );

  return (
    <div className="space-y-6">
      <EditorialReveal className="flex flex-wrap items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Cohort Segmentation"
          title="Student Batches, Departments & Groups"
          subtitle="Organize placement cohorts, compare batch readiness analytics, and target assessments or announcements by group."
        />
        {canManage && (
          <Button variant="acid" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
            Create {activeTab === 'batches' ? 'Batch' : 'Group'}
          </Button>
        )}
      </EditorialReveal>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <Tabs
          activeTab={activeTab}
          onChange={setActiveTab}
          layoutId="admin-batch-tabs"
          tabs={[
            { id: 'batches', label: 'Batches & Departments', count: batches.length },
            { id: 'groups', label: 'Study Groups', count: groups.length },
          ]}
        />
        <div className="w-64">
          <Input placeholder="Filter batches/groups..." leftIcon={<Search className="h-4 w-4" />} value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {activeTab === 'batches' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredBatches.map((b) => {
            const members = students.filter((s) => s.batchId === b.id);
            const avgProg = members.length
              ? Math.round(members.reduce((sum, m) => sum + m.overallProgress, 0) / members.length)
              : 0;
            return (
              <Panel key={b.id} className="space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={b.archived ? 'neutral' : 'acid'}>{b.archived ? 'Archived' : 'Active Batch'}</Badge>
                    <span className="font-mono text-[11px] text-copper">Class {b.graduationYear}</span>
                  </div>
                  <h3 className="font-display text-lg font-bold text-chalk flex items-center gap-2">
                    <FolderKanban className="h-4 w-4 text-acidtext" /> {b.name}
                  </h3>
                  <p className="text-xs text-ash">{b.department} • {b.description}</p>
                </div>

                <div className="pt-3 border-t border-bordergrey flex items-center justify-between text-xs">
                  <span className="font-mono text-chalk">{members.length} student(s) • Avg {avgProg}%</span>
                  {canManage && (
                    <Button
                      variant="ghost"
                      size="sm"
                      leftIcon={<Archive className="h-3.5 w-3.5" />}
                      onClick={async () => {
                        await adminOpsService.toggleArchiveBatch(b.id);
                        showToast({ title: b.archived ? 'Batch Restored' : 'Batch Archived', type: 'info' });
                        load();
                      }}
                    >
                      {b.archived ? 'Restore' : 'Archive'}
                    </Button>
                  )}
                </div>
              </Panel>
            );
          })}
        </div>
      )}

      {activeTab === 'groups' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {filteredGroups.map((g) => {
            const members = students.filter((s) => g.studentIds.includes(s.id));
            return (
              <Panel key={g.id} className="space-y-3">
                <div className="flex items-center justify-between">
                  <Badge tone="copper">{g.category}</Badge>
                  <span className="font-mono text-xs text-ash">{members.length} members</span>
                </div>
                <h3 className="font-display text-lg font-bold text-chalk">{g.name}</h3>
                <p className="text-xs text-ash">{g.description}</p>
                <div className="flex flex-wrap gap-1.5">
                  {members.map((m) => (
                    <Badge key={m.id} tone="moss">{m.fullName}</Badge>
                  ))}
                </div>
                {canManage && (
                  <Button variant="outline" size="sm" leftIcon={<Users className="h-3.5 w-3.5" />} onClick={() => setAssignGroup(g)}>
                    Manage Members
                  </Button>
                )}
              </Panel>
            );
          })}
        </div>
      )}

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={`Create ${activeTab === 'batches' ? 'Batch' : 'Study Group'}`}>
        <div className="space-y-3.5">
          <Input label="Name" placeholder={activeTab === 'batches' ? '2026 ECE Honours' : 'System Design Prep'} value={name} onChange={(e) => setName(e.target.value)} />
          <Input label={activeTab === 'batches' ? 'Department' : 'Focus Category'} value={deptOrCat} onChange={(e) => setDeptOrCat(e.target.value)} />
          {activeTab === 'batches' && (
            <Select label="Graduation Year" value={year} onChange={(e) => setYear(e.target.value)} options={['2025', '2026', '2027', '2028']} />
          )}
          <textarea
            rows={3}
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Description..."
            className="w-full rounded border border-bordergrey bg-carbon px-3 py-2 text-sm text-chalk"
          />
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button variant="acid" onClick={handleCreate}>Save</Button>
          </div>
        </div>
      </Modal>

      <Modal open={Boolean(assignGroup)} onClose={() => setAssignGroup(null)} title={`Members: ${assignGroup?.name || ''}`}>
        {assignGroup && (
          <div className="space-y-2.5 max-h-80 overflow-y-auto">
            {students.map((s) => {
              const member = assignGroup.studentIds.includes(s.id);
              return (
                <div key={s.id} className="rounded border border-bordergrey bg-carbon p-2.5 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-medium text-chalk">{s.fullName}</p>
                    <p className="text-ash">{s.department}</p>
                  </div>
                  <Button
                    variant={member ? 'danger' : 'outline'}
                    size="sm"
                    onClick={async () => {
                      const updated = await adminOpsService.toggleGroupMembership(assignGroup.id, s.id);
                      const refreshed = updated.find((u) => u.id === assignGroup.id) || null;
                      setAssignGroup(refreshed);
                      load();
                    }}
                  >
                    {member ? 'Remove' : 'Assign'}
                  </Button>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}
