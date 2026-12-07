import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Lightbulb, Sparkles } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import { analyticsService } from '@/services/analyticsService';
import { useAppStore } from '@/store/useAppStore';

export function RecommendationsPage() {
  const metricsVersion = useAppStore((s) => s.metricsVersion);
  const [recommendations, setRecommendations] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRecommendations = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getStudentDashboardAndAnalytics();
      setRecommendations(res.recommendations);
      setSummary(res.summary);
    } catch (err) {
      setError(err.message || 'Unable to compute recommendations.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRecommendations();
  }, [metricsVersion]);

  if (loading) return <Skeleton className="h-80 w-full rounded-xl" />;
  if (error) return <ErrorState message={error} onRetry={loadRecommendations} />;

  return (
    <div className="space-y-6">
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <Badge tone="brand">
            <Sparkles className="h-3.5 w-3.5" /> Dynamic Rule-Based Engine
          </Badge>
          <h2 className="mt-2 text-xl font-bold text-slate-900 dark:text-white">
            Personalized Learning Recommendations
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Automatically updates as your aptitude, technical, coding, SQL, resume, and mock interview scores change.
          </p>
        </div>
        {summary && (
          <div className="surface-subtle px-4 py-3 text-center shrink-0">
            <p className="text-xs text-slate-500">Current Readiness</p>
            <p className="text-2xl font-bold text-brand-600 dark:text-brand-400">{summary.readinessScore}%</p>
          </div>
        )}
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {recommendations.map((rec) => (
          <Card key={rec.id} hover className="flex flex-col justify-between space-y-4">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Lightbulb className="h-4 w-4 text-brand-600 dark:text-brand-400" />
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">{rec.module}</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <Badge tone={rec.priority === 'High' ? 'error' : rec.priority === 'Medium' ? 'warning' : 'info'}>
                    {rec.priority} Priority
                  </Badge>
                  <Badge tone="neutral">{rec.status}</Badge>
                </div>
              </div>

              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300">{rec.reason}</p>

              <div className="surface-subtle p-3 text-xs space-y-1">
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Suggested Activity: </span>
                  <span className="text-slate-600 dark:text-slate-300">{rec.suggestedActivity}</span>
                </p>
                <p>
                  <span className="font-semibold text-slate-800 dark:text-slate-200">Recommended Difficulty: </span>
                  <span className="text-brand-600 dark:text-brand-400 font-medium">{rec.suggestedDifficulty}</span>
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <Link to={rec.route}>
                <Button variant="primary" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Go to Module
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
