import { useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Play } from 'lucide-react';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { Select } from '@/components/common/Select';
import { interviewSetupSchema } from '@/schemas/assessmentSchema';
import { interviewService } from '@/services/interviewService';

export function InterviewSetupPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialType = searchParams.get('type');
  const config = interviewService.getConfigOptions();

  const validInitialType = config.types.includes(initialType) ? initialType : 'Technical';

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(interviewSetupSchema),
    defaultValues: {
      type: validInitialType,
      subject: config.subjectsByType[validInitialType][0],
      difficulty: 'Intermediate',
      questionCount: 4,
      durationMinutes: 15,
    },
  });

  const selectedType = watch('type');
  const subjects = useMemo(
    () => config.subjectsByType[selectedType] || [],
    [config.subjectsByType, selectedType]
  );

  useEffect(() => {
    if (subjects.length > 0) {
      setValue('subject', subjects[0]);
    }
  }, [selectedType, setValue, subjects]);

  const onSubmit = (values) => {
    navigate('/student/interview/session', { state: { setup: values } });
  };

  return (
    <div className="max-w-2xl space-y-6">
      <Button
        variant="outline"
        size="sm"
        leftIcon={<ArrowLeft className="h-4 w-4" />}
        onClick={() => navigate('/student/interview')}
      >
        Back to Mock Interview Home
      </Button>

      <Card>
        <CardHeader
          title="Configure Mock Interview Session"
          subtitle="Select track, focus subject, difficulty, question count, and time budget."
        />
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Select
              label="Interview Type"
              options={config.types}
              error={errors.type?.message}
              {...register('type')}
            />
            <Select
              label="Subject / Focus Area"
              options={subjects}
              error={errors.subject?.message}
              {...register('subject')}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <Select
              label="Difficulty"
              options={['Beginner', 'Intermediate', 'Advanced']}
              error={errors.difficulty?.message}
              {...register('difficulty')}
            />
            <Select
              label="Questions"
              options={[
                { value: '3', label: '3 Questions' },
                { value: '4', label: '4 Questions' },
                { value: '5', label: '5 Questions' },
              ]}
              error={errors.questionCount?.message}
              {...register('questionCount')}
            />
            <Select
              label="Duration"
              options={[
                { value: '10', label: '10 Minutes' },
                { value: '15', label: '15 Minutes' },
                { value: '25', label: '25 Minutes' },
              ]}
              error={errors.durationMinutes?.message}
              {...register('durationMinutes')}
            />
          </div>

          <div className="pt-2 flex justify-end">
            <Button type="submit" variant="primary" leftIcon={<Play className="h-4 w-4" />}>
              Launch Interview Session
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
