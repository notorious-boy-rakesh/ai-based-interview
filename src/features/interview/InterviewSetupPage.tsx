import { useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Play } from 'lucide-react';
import { EditorialReveal, TiltSurface } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { Select } from '@/components/ui/Select';
import { SimulationNotice } from '@/components/ui/States';
import { interviewSetupSchema } from '@/schemas/forms';
import { interviewService } from '@/services/interviewService';
import { InterviewSetupConfig } from '@/types/domain';

export function InterviewSetupPage() {
  const navigate = useNavigate();
  const options = interviewService.getSetupOptions();

  const {
    register,
    watch,
    setValue,
    handleSubmit,
    formState: { errors },
  } = useForm<InterviewSetupConfig>({
    resolver: zodResolver(interviewSetupSchema),
    defaultValues: {
      type: 'Technical',
      topic: options.topicsByType.Technical[0],
      difficulty: 'Intermediate',
      questionCount: 3,
      durationMinutes: 15,
    },
  });

  const selectedType = watch('type');
  const currentValues = watch();
  const topicChoices = useMemo(
    () => options.topicsByType[selectedType] || [],
    [options.topicsByType, selectedType]
  );

  useEffect(() => {
    if (topicChoices.length > 0) {
      setValue('topic', topicChoices[0]);
    }
  }, [topicChoices, setValue]);

  const onSubmit = (values: InterviewSetupConfig) => {
    navigate('/interview/session', { state: { setup: values } });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <EditorialReveal>
        <SectionHeading
          eyebrow="Module 07 / Mock Interview"
          title="Mock Interview Configuration"
          subtitle="Select interview format, domain topic, difficulty, question count, and time budget."
          action={
            <Link to="/interview/report">
              <Button variant="outline" size="sm">View Latest Report</Button>
            </Link>
          }
        />
      </EditorialReveal>

      <SimulationNotice
        label="Simulated Interviewer"
        message="Questions come from a curated preparation bank and responses are evaluated locally without Gemini API."
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Panel className="lg:col-span-8">
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Select
                label="Interview Format"
                options={options.types}
                error={errors.type?.message}
                {...register('type')}
              />
              <Select
                label="Topic Selection"
                options={topicChoices}
                error={errors.topic?.message}
                {...register('topic')}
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
                label="Question Count"
                options={[
                  { value: '2', label: '2 Questions' },
                  { value: '3', label: '3 Questions' },
                  { value: '4', label: '4 Questions' },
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
              <Button type="submit" variant="acid" size="lg" leftIcon={<Play className="h-4 w-4" />}>
                Start Mock Interview
              </Button>
            </div>
          </form>
        </Panel>

        <div className="lg:col-span-4 h-fit">
          <TiltSurface intensity={6}>
            <Panel surface="elevated" className="space-y-4">
              <p className="font-mono text-[11px] uppercase tracking-wider text-copper">Configuration Summary</p>
              <div className="space-y-2.5 text-xs">
                <div className="flex justify-between border-b border-bordergrey pb-2">
                  <span className="text-ash">Format</span>
                  <Badge tone="acid">{currentValues.type}</Badge>
                </div>
                <div className="flex justify-between border-b border-bordergrey pb-2">
                  <span className="text-ash">Topic</span>
                  <span className="text-chalk font-medium text-right">{currentValues.topic}</span>
                </div>
                <div className="flex justify-between border-b border-bordergrey pb-2">
                  <span className="text-ash">Difficulty</span>
                  <span className="text-chalk font-mono">{currentValues.difficulty}</span>
                </div>
                <div className="flex justify-between border-b border-bordergrey pb-2">
                  <span className="text-ash">Questions</span>
                  <span className="text-chalk font-mono">{currentValues.questionCount}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-ash">Time Budget</span>
                  <span className="text-chalk font-mono">{currentValues.durationMinutes} min</span>
                </div>
              </div>
              <p className="text-[11px] text-ash pt-2">
                Voice and webcam channels are reserved for future integration; text responses are active now.
              </p>
            </Panel>
          </TiltSurface>
        </div>
      </div>
    </div>
  );
}
