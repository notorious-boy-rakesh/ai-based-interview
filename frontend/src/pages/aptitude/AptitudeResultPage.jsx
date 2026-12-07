import { useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { EmptyState } from '@/components/common/EmptyState';
import { aptitudeService } from '@/services/aptitudeService';
import { formatTimer } from '@/utils/formatters';

export function AptitudeResultPage() {
  const location = useLocation();
  const [result, setResult] = useState(location.state?.result || null);

  useEffect(() => {
    if (!result) {
      aptitudeService.getAttempts().then((attempts) => {
        if (attempts.length > 0) setResult(attempts[0]);
      });
    }
  }, [result]);

  if (!result) {
    return (
      <EmptyState
        title="No recent aptitude result found"
        description="Complete an aptitude practice or timed assessment to view your score breakdown."
        actionLabel="Go to Aptitude Prep"
      />
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <Badge tone={result.score >= 75 ? 'success' : result.score >= 50 ? 'warning' : 'error'}>
              {result.mode} {result.autoSubmitted ? '• Auto-Submitted' : ''}
            </Badge>
            <h2 className="mt-2 text-2xl font-bold text-slate-900 dark:text-white">
              Score: {result.score}% ({result.correctCount} / {result.totalQuestions} Correct)
            </h2>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
              Category: {result.category} • Time Taken: {formatTimer(result.timeTakenSeconds)}
            </p>
          </div>
          <div className="flex gap-3">
            <Link to="/student/aptitude">
              <Button variant="primary" leftIcon={<RotateCcw className="h-4 w-4" />}>
                New Assessment
              </Button>
            </Link>
            <Link to="/student/analytics">
              <Button variant="outline">View Analytics</Button>
            </Link>
          </div>
        </div>
      </Card>

      {result.review && result.review.length > 0 && (
        <Card>
          <CardHeader title="Answer Review & Explanations" subtitle="Review every question to strengthen weak concepts." />
          <div className="space-y-4">
            {result.review.map((item) => (
              <div key={item.questionId} className="surface-subtle p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <p className="text-sm font-semibold text-slate-900 dark:text-white">
                    Q{item.number}. {item.question}
                  </p>
                  {item.isCorrect ? (
                    <Badge tone="success">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Correct
                    </Badge>
                  ) : (
                    <Badge tone="error">
                      <XCircle className="h-3.5 w-3.5" /> Incorrect
                    </Badge>
                  )}
                </div>
                <div className="text-xs sm:text-sm space-y-1">
                  <p className="text-slate-600 dark:text-slate-300">
                    <span className="font-medium">Your Answer:</span>{' '}
                    {item.selectedIndex !== null ? item.options[item.selectedIndex] : 'Not answered'}
                  </p>
                  <p className="text-emerald-700 dark:text-emerald-400">
                    <span className="font-medium">Correct Answer:</span> {item.options[item.correctIndex]}
                  </p>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 rounded-md p-2.5 border border-slate-200 dark:border-slate-800">
                  <span className="font-semibold">Explanation: </span>
                  {item.explanation}
                </p>
              </div>
            ))}
          </div>
        </Card>
      )}
    </div>
  );
}
