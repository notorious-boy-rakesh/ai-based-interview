import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, History, MessageSquareCode, Play, Sparkles } from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card, CardHeader } from '@/components/common/Card';
import { DemoBanner } from '@/components/common/DemoBanner';
import { Skeleton } from '@/components/common/Skeleton';
import { interviewService } from '@/services/interviewService';
import { formatDateTime } from '@/utils/formatters';

export function InterviewHomePage() {
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    interviewService
      .getReports()
      .then(setReports)
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <DemoBanner
        title="Simulated AI Mock Interview"
        description="Questions are drawn from a curated preparation bank and evaluated deterministically on technical accuracy, relevance, communication, completeness, and confidence — ready for future Gemini API integration."
      />

      <Card className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <Badge tone="violet">
            <Sparkles className="h-3.5 w-3.5" /> 3 Interview Tracks
          </Badge>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            AI Mock Interview Studio
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 max-w-2xl">
            Practice Technical, HR, and Resume-Based interviews under realistic time limits with follow-up prompts and 5-axis scoring.
          </p>
        </div>
        <Link to="/student/interview/setup">
          <Button variant="primary" size="lg" leftIcon={<Play className="h-4 w-4" />}>
            Configure & Start Interview
          </Button>
        </Link>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          {
            title: 'Technical Interview',
            desc: 'DSA, complexity trade-offs, DBMS indexing, caching, and distributed system fundamentals.',
            badge: 'Algorithms & Systems',
          },
          {
            title: 'HR Interview',
            desc: 'Behavioral STAR framing, ownership, conflict resolution, and engineering collaboration.',
            badge: 'Behavioral',
          },
          {
            title: 'Resume-Based Interview',
            desc: 'Deep-dives on your architecture choices, testing strategies, and scaling bottlenecks.',
            badge: 'Projects & Ownership',
          },
        ].map((track) => (
          <Card key={track.title} hover className="flex flex-col justify-between space-y-4">
            <div>
              <Badge tone="brand">{track.badge}</Badge>
              <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-white">{track.title}</h3>
              <p className="mt-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">{track.desc}</p>
            </div>
            <Link to={`/student/interview/setup?type=${encodeURIComponent(track.title.replace(' Interview', ''))}`}>
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Select Track
              </Button>
            </Link>
          </Card>
        ))}
      </div>

      <Card>
        <CardHeader
          title="Completed Mock Interview Reports"
          subtitle="Stored locally in your workspace"
          action={<History className="h-4 w-4 text-slate-400" />}
        />
        {loading ? (
          <Skeleton className="h-40 w-full" />
        ) : reports.length === 0 ? (
          <p className="text-sm text-slate-500">No mock interviews completed yet.</p>
        ) : (
          <div className="space-y-3">
            {reports.map((rep) => (
              <div
                key={rep.id}
                className="surface-subtle p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="h-10 w-10 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 flex items-center justify-center shrink-0">
                    <MessageSquareCode className="h-5 w-5" />
                  </div>
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-slate-900 dark:text-white">
                        {rep.type} — {rep.subject}
                      </p>
                      <Badge tone={rep.overallScore >= 75 ? 'success' : 'warning'}>
                        Score: {rep.overallScore}%
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Difficulty: {rep.difficulty} • {formatDateTime(rep.createdAt)}
                    </p>
                  </div>
                </div>

                <Link to="/student/interview/report" state={{ report: rep }}>
                  <Button variant="outline" size="sm">
                    View Report
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
