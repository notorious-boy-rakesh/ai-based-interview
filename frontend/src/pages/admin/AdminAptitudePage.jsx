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
import { adminAptitudeQuestionSchema } from '@/schemas/assessmentSchema';
import { adminService } from '@/services/adminService';

export function AdminAptitudePage() {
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
    resolver: zodResolver(adminAptitudeQuestionSchema),
    defaultValues: {
      category: 'Quantitative Aptitude',
      topic: 'Percentages',
      difficulty: 'Medium',
      correctIndex: 0,
    },
  });

  useEffect(() => {
    adminService
      .getAptitudeQuestions()
      .then(setQuestions)
      .finally(() => setLoading(false));
  }, []);

  const onCreate = async (values) => {
    const next = await adminService.addAptitudeQuestion({
      category: values.category,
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
    showToast({ title: 'Aptitude Question Added (Local Demo)', type: 'success' });
  };

  const handleDelete = async (id) => {
    const next = await adminService.deleteAptitudeQuestion(id);
    setQuestions(next);
    showToast({ title: 'Question Removed (Local Demo)', type: 'info' });
  };

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Local CRUD Demonstration"
        description="Adding or deleting aptitude questions updates the local browser question bank immediately."
      />

      <Card>
        <CardHeader
          title="Aptitude Question Bank"
          subtitle={`${questions.length} questions available`}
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
                    <Badge tone="brand">{q.category}</Badge>
                    <Badge tone="neutral">{q.topic}</Badge>
                    <Badge tone={q.difficulty === 'Hard' ? 'error' : q.difficulty === 'Medium' ? 'warning' : 'success'}>
                      {q.difficulty}
                    </Badge>
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-white">{q.question}</p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-400">
                    Answer: {q.options?.[q.correctIndex]}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={`Delete question ${q.id}`}
                  onClick={() => handleDelete(q.id)}
                >
                  <Trash2 className="h-4 w-4 text-red-500" />
                </Button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Add Aptitude Question (Demo)" maxWidth="max-w-xl">
        <form onSubmit={handleSubmit(onCreate)} className="space-y-3.5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select
              label="Category"
              options={['Quantitative Aptitude', 'Logical Reasoning', 'Verbal Ability']}
              {...register('category')}
            />
            <Input label="Topic" error={errors.topic?.message} {...register('topic')} />
            <Select label="Difficulty" options={['Easy', 'Medium', 'Hard']} {...register('difficulty')} />
          </div>
          <Input label="Question Text" error={errors.question?.message} {...register('question')} />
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
