import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BrainCircuit,
  CheckCircle2,
  Code2,
  Database,
  FileSearch,
  Lightbulb,
  MessageSquareCode,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { Badge } from '@/components/common/Badge';
import { Button } from '@/components/common/Button';
import { Card } from '@/components/common/Card';
import { Logo } from '@/components/common/Logo';

const MODULES = [
  {
    title: 'Aptitude Preparation',
    description: 'Quantitative, logical reasoning, and verbal ability drills with timed assessments and question palettes.',
    icon: BrainCircuit,
    tag: 'Timed & Practice',
  },
  {
    title: 'Technical Interview Prep',
    description: 'Beginner-to-advanced Q&A across C, Java, Python, DSA, DBMS, OS, Networks, OOP, and Software Engineering.',
    icon: BookOpen,
    tag: '9 Core Topics',
  },
  {
    title: 'Coding Practice Workspace',
    description: 'Monaco-powered multi-language editor with constraints, sample test cases, and simulated execution results.',
    icon: Code2,
    tag: '5 Languages',
  },
  {
    title: 'SQL Practice Sandbox',
    description: 'Inspect relational schemas and practice SELECT, JOINS, GROUP BY, HAVING, and Subqueries safely.',
    icon: Database,
    tag: 'Schema + Results',
  },
  {
    title: 'AI Resume Analyzer',
    description: 'Upload PDF or DOCX resumes for ATS readability checks, section scoring, and actionable project tips.',
    icon: FileSearch,
    tag: 'Simulated ATS',
  },
  {
    title: 'AI Mock Interview',
    description: 'Configurable Technical, HR, and Resume-based sessions with dimension scoring and structured reports.',
    icon: MessageSquareCode,
    tag: '5-Axis Rubric',
  },
];

const WORKFLOW_STEPS = [
  { step: '01', title: 'Create Profile & Baseline', desc: 'Set your target role, skills, and graduation timeline in seconds.' },
  { step: '02', title: 'Practice Across 6 Modules', desc: 'Move freely between aptitude, core CS, coding, SQL, resume, and mock interviews.' },
  { step: '03', title: 'Track Live Readiness', desc: 'Every completed session updates your charts, strengths, and focus areas.' },
  { step: '04', title: 'Follow Tailored Next Steps', desc: 'Act on rule-based recommendations to close skill gaps before placement day.' },
];

const DEMO_STATS = [
  { label: 'Demo Practice Questions', value: '120+', note: 'Sample Bank' },
  { label: 'Preparation Modules', value: '6', note: 'Unified Workspace' },
  { label: 'Sample Readiness Lift', value: '+24%', note: 'Demo Cohort Avg' },
  { label: 'Supported Languages', value: '5 + SQL', note: 'Monaco Editor' },
];

const SAMPLE_TESTIMONIALS = [
  {
    name: 'Ananya R. (Sample Profile)',
    role: 'B.Tech CSE • Placed at CloudScale (Demo)',
    quote: 'Having aptitude timers, SQL schemas, and mock interview feedback in one calm dashboard kept my placement prep structured.',
  },
  {
    name: 'Vikram M. (Sample Profile)',
    role: 'Final Year IT • Backend Track (Demo)',
    quote: 'The analytics radar made it obvious that my DBMS and SQL scores lagged behind coding, so I knew exactly what to drill next.',
  },
  {
    name: 'Sneha K. (Sample Profile)',
    role: 'Graduate Applicant • SDE-1 (Demo)',
    quote: 'The resume section breakdown helped me turn vague project bullets into measurable engineering outcomes.',
  },
];

export function LandingPage() {
  return (
    <div>
      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-950">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35 }}
            className="max-w-3xl mx-auto text-center"
          >
            <Badge tone="brand" className="mb-5">
              <Sparkles className="h-3.5 w-3.5" /> Interactive Frontend SaaS Demonstration
            </Badge>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-[1.15]">
              Master Technical Interviews with{' '}
              <span className="text-brand-600 dark:text-brand-400">Structured AI Readiness</span>
            </h1>
            <p className="mt-5 text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              SkillNex unifies aptitude tests, core computer science Q&A, coding & SQL sandboxes, resume diagnostics,
              and simulated mock interviews into one measurable placement preparation platform.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
              <Link to="/register">
                <Button size="lg" variant="primary" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Get Started Free
                </Button>
              </Link>
              <Link to="/login">
                <Button size="lg" variant="outline">
                  Login with Demo Account
                </Button>
              </Link>
            </div>
            <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">
              Instant local demo access for Student & Admin roles • No backend setup required
            </p>
          </motion.div>

          {/* Demo Metrics Strip */}
          <div className="mt-14 grid grid-cols-2 lg:grid-cols-4 gap-4 max-w-5xl mx-auto">
            {DEMO_STATS.map((stat) => (
              <Card key={stat.label} padding="p-4 sm:p-5" className="text-center">
                <p className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">{stat.value}</p>
                <p className="text-xs sm:text-sm font-medium text-slate-600 dark:text-slate-300 mt-1">{stat.label}</p>
                <p className="text-[11px] text-brand-600 dark:text-brand-400 mt-0.5">{stat.note}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Platform Features */}
      <section id="features" className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <Badge tone="violet">Why SkillNex</Badge>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            Built for serious placement candidates, not scattered bookmarks
          </h2>
          <p className="mt-3 text-slate-600 dark:text-slate-300 text-sm sm:text-base">
            Every activity feeds into a unified readiness model so you always know your strongest subjects and highest-ROI next drill.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center mb-4">
              <BarChart3 className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Live Readiness Scoring</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Scores from aptitude, technical Q&A, coding, SQL, resume, and mock interviews automatically update your analytics charts.
            </p>
          </Card>
          <Card>
            <div className="h-10 w-10 rounded-lg bg-violet-50 dark:bg-violet-950/60 text-violet-600 dark:text-violet-400 flex items-center justify-center mb-4">
              <Lightbulb className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Targeted Recommendations</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Dynamic rule-based guidance pinpoints weak domains and prioritizes concrete practice sessions.
            </p>
          </Card>
          <Card>
            <div className="h-10 w-10 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-4">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">Honest Simulated Environment</h3>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              All code runners, SQL evaluations, and AI feedback in this phase are cleanly isolated, labeled simulations ready for backend integration.
            </p>
          </Card>
        </div>
      </section>

      {/* Preparation Modules Overview */}
      <section id="modules" className="py-16 sm:py-20 bg-white dark:bg-slate-900/50 border-y border-slate-200/80 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <Badge tone="brand">6 Integrated Modules</Badge>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Complete Interview Preparation Suite
              </h2>
            </div>
            <Link to="/login">
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Explore Inside Workspace
              </Button>
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {MODULES.map((mod) => {
              const Icon = mod.icon;
              return (
                <Card key={mod.title} hover className="flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-3 mb-4">
                      <div className="h-10 w-10 rounded-lg bg-brand-50 dark:bg-brand-950/60 text-brand-600 dark:text-brand-400 flex items-center justify-center">
                        <Icon className="h-5 w-5" />
                      </div>
                      <Badge tone="neutral">{mod.tag}</Badge>
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white">{mod.title}</h3>
                    <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                      {mod.description}
                    </p>
                  </div>
                </Card>
              );
            })}
          </div>
        </div>
      </section>

      {/* How SkillNex Works */}
      <section id="how-it-works" className="py-16 sm:py-20 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <Badge tone="info">Workflow</Badge>
          <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
            From Onboarding to Final Interview Readiness
          </h2>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {WORKFLOW_STEPS.map((item) => (
            <Card key={item.step} className="relative">
              <span className="text-xs font-bold tracking-wider text-brand-600 dark:text-brand-400">
                STEP {item.step}
              </span>
              <h3 className="mt-2 text-base font-semibold text-slate-900 dark:text-white">{item.title}</h3>
              <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.desc}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Benefits & Sample Testimonials */}
      <section id="testimonials" className="py-16 sm:py-20 bg-white dark:bg-slate-900/50 border-t border-slate-200/80 dark:border-slate-800">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start mb-14">
            <div className="lg:col-span-1">
              <Badge tone="success">Student Outcomes (Sample)</Badge>
              <h2 className="mt-3 text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white">
                Designed for clarity under placement pressure
              </h2>
              <ul className="mt-5 space-y-3 text-sm text-slate-600 dark:text-slate-300">
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                  <span>Jump freely between modules with zero forced lock-ins.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                  <span>Auto-submitting timers and question review palettes.</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-emerald-500 mt-0.5 shrink-0" />
                  <span>Full light & dark theme support across desktop and mobile.</span>
                </li>
              </ul>
            </div>

            <div className="lg:col-span-2 grid grid-cols-1 md:grid-cols-3 gap-4">
              {SAMPLE_TESTIMONIALS.map((t) => (
                <Card key={t.name} className="flex flex-col justify-between">
                  <p className="text-sm text-slate-600 dark:text-slate-300 italic leading-relaxed">
                    "{t.quote}"
                  </p>
                  <div className="mt-5 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-xs font-semibold text-slate-900 dark:text-white">{t.name}</p>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.role}</p>
                  </div>
                </Card>
              ))}
            </div>
          </div>

          {/* CTA Banner */}
          <Card className="bg-slate-900 dark:bg-slate-900 border-slate-800 text-white p-8 sm:p-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-brand-300">
                <Zap className="h-4 w-4" /> Ready to explore SkillNex?
              </div>
              <h3 className="mt-2 text-2xl font-bold text-white">
                Start your interactive interview readiness check today
              </h3>
              <p className="mt-1 text-sm text-slate-300">
                Sign in with the pre-configured Student or Admin demo accounts, or register a new local learner profile.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/register">
                <Button variant="primary" size="lg">
                  Create Demo Account
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg" className="bg-slate-800 border-slate-700 text-white hover:bg-slate-700">
                  Demo Login
                </Button>
              </Link>
            </div>
          </Card>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <Logo size="sm" showTag />
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              AI-Based Interview Preparation & Performance Assessment Platform • Frontend Demonstration Build
            </p>
          </div>
          <div className="flex flex-wrap gap-5 text-xs font-medium text-slate-600 dark:text-slate-400">
            <a href="/#features" className="hover:text-brand-600">Features</a>
            <a href="/#modules" className="hover:text-brand-600">Modules</a>
            <Link to="/login" className="hover:text-brand-600">Login</Link>
            <Link to="/register" className="hover:text-brand-600">Register</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
