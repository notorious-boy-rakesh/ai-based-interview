import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Bookmark, CheckCircle2, Clock } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { ErrorState } from '@/components/common/ErrorState';
import { Skeleton } from '@/components/common/Skeleton';
import { technicalService } from '@/services/technicalService';

export function TechnicalHomePage() {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadTopics = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await technicalService.getTopicsSummary();
      setTopics(list);
    } catch (err) {
      setError(err.message || 'Failed to load technical topics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTopics();
  }, []);

  if (loading) return <Skeleton className="h-96 w-full rounded-xl" />;
  if (error) return <ErrorState message={error} onRetry={loadTopics} />;

  return (
    <div className="space-y-6">
      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">Technical Interview Preparation</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Master 9 core CS subjects across Beginner, Intermediate, and Advanced interview levels.
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <Link to="/student/technical/all">
            <Button variant="primary" size="sm" leftIcon={<BookOpen className="h-4 w-4" />}>
              Browse All Questions
            </Button>
          </Link>
          <Link to="/student/technical/all?mode=timed">
            <Button variant="outline" size="sm" leftIcon={<Clock className="h-4 w-4" />}>
              Timed Tech Quiz
            </Button>
          </Link>
        </div>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {topics.map((topic) => (
          <Card key={topic.id} hover className="flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-3">
                <Badge tone="brand">{topic.category}</Badge>
                {topic.bookmarkedCount > 0 && (
                  <Badge tone="warning">
                    <Bookmark className="h-3 w-3" /> {topic.bookmarkedCount}
                  </Badge>
                )}
              </div>
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">{topic.name}</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">{topic.summary}</p>
            </div>

            <div className="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                <span>{topic.questionCount} Qs</span>
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                  {topic.answeredCount > 0 ? `${topic.accuracy}% acc` : 'Not started'}
                </span>
              </div>
              <Link to={`/student/technical/${topic.id}`}>
                <Button variant="ghost" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                  Practice
                </Button>
              </Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
