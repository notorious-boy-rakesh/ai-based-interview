import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Clock } from 'lucide-react';
import { AnimatedProgressBar, EditorialReveal, StaggerGroup, StaggerItem, TiltSurface } from '@/components/motion/AnimatedPrimitives';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Panel, SectionHeading } from '@/components/ui/Panel';
import { ErrorState, WorkspaceSkeleton } from '@/components/ui/States';
import { technicalService } from '@/services/technicalService';
import { TechnicalTopic } from '@/types/domain';

export function TechnicalPrepPage() {
  const [topics, setTopics] = useState<TechnicalTopic[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setTopics(await technicalService.getTopicsWithProgress());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load technical tracks.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading) return <WorkspaceSkeleton />;
  if (error) return <ErrorState message={error} onRetry={load} />;

  return (
    <div className="space-y-8">
      <EditorialReveal className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <SectionHeading
          eyebrow="Module 03 / Technical CS"
          title="Technical Interview Preparation"
          subtitle="12 foundational computer science and programming domains across Beginner, Intermediate, and Advanced depth."
        />
        <div className="flex flex-wrap gap-2.5">
          <Link to="/technical/assessment?topic=all">
            <Button variant="outline" size="sm" leftIcon={<BookOpen className="h-4 w-4" />}>
              Practice All Topics
            </Button>
          </Link>
          <Link to="/technical/assessment?topic=all&timed=true">
            <Button variant="acid" size="sm" leftIcon={<Clock className="h-4 w-4" />}>
              Timed Technical Assessment
            </Button>
          </Link>
        </div>
      </EditorialReveal>

      <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4" stagger={0.04}>
        {topics.map((t, idx) => (
          <StaggerItem key={t.id}>
            <TiltSurface intensity={5} className="h-full">
              <Panel interactive className="h-full flex flex-col justify-between space-y-4">
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-copper uppercase tracking-wider">
                      {String(idx + 1).padStart(2, '0')} • {t.group}
                    </span>
                    <Badge tone={(t.answeredCount || 0) > 0 ? 'acid' : 'neutral'}>
                      {(t.answeredCount || 0) > 0 ? `${t.accuracy}% Acc` : 'Ready'}
                    </Badge>
                  </div>
                  <h3 className="font-display text-base font-semibold text-chalk">{t.name}</h3>
                  <p className="text-xs text-ash leading-relaxed">{t.summary}</p>
                </div>

                <div className="space-y-3 pt-2 border-t border-bordergrey">
                  <AnimatedProgressBar percent={t.accuracy || 0} tone="acid" />
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono text-ash">
                      {t.answeredCount || 0}/{t.questionCount || 0} Answered
                    </span>
                    <Link to={`/technical/assessment?topic=${t.id}`}>
                      <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                        Open Drill
                      </Button>
                    </Link>
                  </div>
                </div>
              </Panel>
            </TiltSurface>
          </StaggerItem>
        ))}
      </StaggerGroup>
    </div>
  );
}
