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
import { TECHNICAL_TOPICS } from '@/data/technicalQuestions';
import { useToast } from '@/context/ToastContext';
import { adminTechnicalQuestionSchema } from '@/schemas/assessmentSchema';
import { adminService } from '@/services/adminService';

export function AdminTechnicalPage() {
  const { showToast } = useToast();
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(adminTechnicalQuestionSchema),
    defaultValues: {
      topic: TECHNICAL_TOPICS[0].name,
      difficulty: 'Intermediate',
      correctIndex: 0,
    },
  });

  useEffect(() => {
    adminService
      .getTechnicalQuestions()
      .then(setQuestions)
      .finally(() => setLoading(false));
  }, []);

  const onCreate = async (values) => {
    const next = await adminService.addTechnicalQuestion({
      topic: values.topic,
      difficulty: values.difficulty,
      question: values.question,
      options: [values.optionA, values.optionB, values.optionC, values.optionD],
      correctIndex: Number(values.correctIndex),
      explanation: values.explanation,
    });
    setQuestions(next);
    setModalOpen(false);
    reset();
    showToast({ title: 'Technical Question Added (Local Demo)', type: 'success' });
  };

  const handleDelete = async (id) => {
    const next = await adminService.deleteTechnicalQuestion(id);
    setQuestions(next);
    showToast({ title: 'Technical Question Removed', type: 'info' });
  };

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Local CRUD Demonstration"
        description="Manage technical interview questions in browser storage."
      />

      <Card>
        <CardHeader
          title="Technical Question Bank"
          subtitle={`${questions.length} questions across 9 CS subjects`}
          action={
            <Button variant="primary" size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={() => setModalOpen(true)}>
              Add Question
            </Button>
          }
        />

        {loading ? (
          <Skeleton className="h-60 w-full" />
        ) : (
          <div className="space-y-3">
            {questions.map((q) => (
              <div key={q.id} className="surface-subtle p-4 flex items-start justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex flex-wrap gap-2">
                    <Badge tone="brand">{q.topic}</Badge>
                    <Badge tone={q.difficulty === 'Advanced' ? 'error' : q.difficulty === 'Intermediate' ? 'warning' : 'success'}>
                      {q.difficulty}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{q.question}</p>
                </div>
                <Button variant="ghost" size="sm" aria-label={`Delete ${q.id}`} onClick={() => handleDelete(q.id)}>
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Technical Question (Demo)" maxWidth="max-w-xl">
        <form onSubmit={handleSubmit(onCreate)} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Select label="Topic" options={TECHNICAL_TOPICS.map((t) => t.name)} {...register('topic')} />
            <Select label="Difficulty" options={['Beginner', 'Intermediate', 'Advanced']} {...register('difficulty')} />
          </div>
          <Input label="Question" error={errors.question?.message} {...register('question')} />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input label="Option A" error={errors.optionA?.message} {...register('optionA')} />
            <Input label="Option B" error={errors.optionB?.message} {...register('optionB')} />
            <Input label="Option C" error={errors.optionC?.message} {...register('optionC')} />
            <Input label="Option D" error={errors.optionD?.message} {...register('optionD')} />
          </div>
          <Select
            label="Correct Option"
            options={[
              { value: '0', label: 'Option A' },
              { value: '1', label: 'Option B' },
              { value: '2', label: 'Option C' },
              { value: '3', label: 'Option D' },
            ]}
            {...register('correctIndex')}
          />
          <Input label="Explanation" error={errors.explanation?.message} {...register('explanation')} />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" variant="primary">Save Question</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
