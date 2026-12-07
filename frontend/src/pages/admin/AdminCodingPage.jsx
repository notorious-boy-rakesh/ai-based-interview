import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Plus, Trash2 } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { Input } from '@/components/common/Input';
import { Modal } from '@/components/common/Modal';
import { Select } from '@/components/common/Select';
import { Skeleton } from '@/components/common/Skeleton';
import { useToast } from '@/context/ToastContext';
import { adminCodingProblemSchema } from '@/schemas/assessmentSchema';
import { adminService } from '@/services/adminService';

export function AdminCodingPage() {
  const { showToast } = useToast();
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminCodingProblemSchema),
    defaultValues: {
      difficulty: 'Easy',
      topic: 'Arrays & Hashing',
    },
  });

  useEffect(() => {
    adminService
      .getCodingProblems()
      .then(setProblems)
      .finally(() => setLoading(false));
  }, []);

  const onCreate = async (values) => {
    const next = await adminService.addCodingProblem(values);
    setProblems(next);
    setModalOpen(false);
    reset();
    showToast({ title: 'Coding Problem Added (Local Demo)', type: 'success' });
  };

  const handleDelete = async (id) => {
    const next = await adminService.deleteCodingProblem(id);
    setProblems(next);
    showToast({ title: 'Coding Problem Removed', type: 'info' });
  };

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Coding Bank (Local Demo)"
        description="Add or remove coding problems stored in local browser storage."
      />

      <Card>
        <CardHeader
          title="Coding Problems"
          subtitle={`${problems.length} problems configured`}
          action={
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
              Add Problem
            </Button>
          }
        />
        {loading ? (
          <Skeleton className="h-56 w-full" />
        ) : (
          <div className="space-y-3">
            {problems.map((p) => (
              <div key={p.id} className="surface-subtle p-4 flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-semibold text-slate-900 dark:text-white">{p.title}</span>
                    <Badge tone={p.difficulty === 'Hard' ? 'error' : p.difficulty === 'Medium' ? 'warning' : 'success'}>
                      {p.difficulty}
                    </Badge>
                    <Badge tone="neutral">{p.topic}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 dark:text-slate-300 line-clamp-2">{p.description}</p>
                </div>
                <Button variant="ghost" size="sm" aria-label={`Delete ${p.title}`} onClick={() => handleDelete(p.id)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Coding Problem (Demo)" maxWidth="max-w-xl">
        <form onSubmit={handleSubmit(onCreate)} className="space-y-3.5">
          <Input label="Problem Title" error={errors.title?.message} {...register('title')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Difficulty" options={['Easy', 'Medium', 'Hard']} {...register('difficulty')} />
            <Input label="Topic" error={errors.topic?.message} {...register('topic')} />
          </div>
          <Input label="Description" error={errors.description?.message} {...register('description')} />
          <Input label="Constraints" placeholder="1 <= n <= 10^5" error={errors.constraints?.message} {...register('constraints')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Sample Input" error={errors.sampleInput?.message} {...register('sampleInput')} />
            <Input label="Sample Output" error={errors.sampleOutput?.message} {...register('sampleOutput')} />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Problem</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
