import { useEffect, useState } from 'react';
import { Eye, Search } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { EmptyState } from '@/components/common/EmptyState';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { adminService } from '@/services/adminService';
import { formatDateTime } from '@/utils/formatters';

export function AdminStudentsPage() {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('All');
  const [status, setStatus] = useState('All');
  const [selectedStudent, setSelectedStudent] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    adminService
      .getStudents({ search, department, status })
      .then((list) => {
        if (active) setStudents(list);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [search, department, status]);

  const departments = ['All', 'Computer Science', 'Information Technology', 'Computer Engineering', 'Electronics & Communication'];

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Student Directory (Local Demo)"
        description="Includes pre-seeded demo learners and any new accounts registered locally in this browser."
      />

      <Card padding="p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <Input
            label="Search Students"
            placeholder="Name, email, or college..."
            leftIcon={<Search className="h-4 w-4" />}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <Select
            label="Department"
            value={department}
            onChange={(e) => setDepartment(e.target.value)}
            options={departments}
          />
          <Select
            label="Status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            options={['All', 'Active', 'Needs Attention']}
          />
        </div>
      </Card>

      <Card>
        <CardHeader title="Registered Students" subtitle={`${students.length} matching records`} />
        {loading ? (
          <Skeleton className="h-64 w-full" />
        ) : students.length === 0 ? (
          <EmptyState
            title="No students match your search"
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setDepartment('All');
              setStatus('All');
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-2.5 pr-4 font-medium">Student</th>
                  <th className="py-2.5 pr-4 font-medium">College</th>
                  <th className="py-2.5 pr-4 font-medium">Readiness</th>
                  <th className="py-2.5 pr-4 font-medium">Solved (Code/SQL)</th>
                  <th className="py-2.5 pr-4 font-medium">Status</th>
                  <th className="py-2.5 font-medium text-right">Activity</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {students.map((s) => (
                  <tr key={s.id}>
                    <td className="py-3 pr-4">
                      <p className="font-semibold text-slate-900 dark:text-white">{s.fullName}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="py-3 pr-4 text-slate-600 dark:text-slate-300">
                      <p>{s.collegeName}</p>
                      <p className="text-xs text-slate-400">{s.department} • {s.graduationYear}</p>
                    </td>
                    <td className="py-3 pr-4 font-semibold">{s.readinessScore}%</td>
                    <td className="py-3 pr-4">{s.codingSolved} / {s.sqlSolved}</td>
                    <td className="py-3 pr-4">
                      <Badge tone={s.status === 'Active' ? 'success' : 'warning'}>{s.status}</Badge>
                    </td>
                    <td className="py-3 text-right">
                      <Button
                        variant="outline"
                        size="sm"
                        leftIcon={<Eye className="h-3.5 w-3.5" />}
                        onClick={() => setSelectedStudent(s)}
                      >
                        Inspect
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Modal
        open={Boolean(selectedStudent)}
        onClose={() => setSelectedStudent(null)}
        title={selectedStudent?.fullName || 'Student Activity'}
        subtitle={selectedStudent?.email}
      >
        {selectedStudent && (
          <div className="space-y-4 text-sm">
            <div className="grid grid-cols-2 gap-3">
              <div className="surface-subtle p-3">
                <p className="text-xs text-slate-500">Overall Score</p>
                <p className="text-xl font-bold text-slate-900 dark:text-white">{selectedStudent.overallScore}%</p>
              </div>
              <div className="surface-subtle p-3">
                <p className="text-xs text-slate-500">Readiness Score</p>
                <p className="text-xl font-bold text-brand-600 dark:text-brand-400">{selectedStudent.readinessScore}%</p>
              </div>
              <div className="surface-subtle p-3">
                <p className="text-xs text-slate-500">Aptitude Avg</p>
                <p className="text-lg font-semibold">{selectedStudent.aptitudeAvg}%</p>
              </div>
              <div className="surface-subtle p-3">
                <p className="text-xs text-slate-500">Mock Interviews</p>
                <p className="text-lg font-semibold">{selectedStudent.interviewsCompleted}</p>
              </div>
            </div>
            <p className="text-xs text-slate-500">
              Last Active: {formatDateTime(selectedStudent.lastActive)}
            </p>
          </div>
        )}
      </Modal>
    </div>
  );
}
