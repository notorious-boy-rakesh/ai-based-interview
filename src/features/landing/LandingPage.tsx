import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import { ArrowRight, ArrowUpRight, Check, Layers, Orbit, Sparkles, Terminal } from 'lucide-react';
import { AnimatedCounter, KineticTicker, TiltSurface } from '@/components/motion/AnimatedPrimitives';
import { OrganicAura } from '@/components/motion/OrganicAura';
import type { HeroSculptureMode } from '@/components/three/HeroSculptureCanvas';
import { ThreeSceneBoundary } from '@/components/three/ThreeSceneBoundary';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Skeleton } from '@/components/ui/States';
import { useReducedMotion } from '@/hooks/useReducedMotion';

gsap.registerPlugin(ScrollTrigger);

const HeroSculptureCanvas = lazy(() => import('@/components/three/HeroSculptureCanvas'));
const KnowledgeLatticeCanvas = lazy(() => import('@/components/three/KnowledgeLatticeCanvas'));

const PREPARATION_MODULES = [
  {
    code: 'M—01',
    title: 'Aptitude & Data Interpretation',
    summary: 'Timed quantitative, logical reasoning, verbal, and tabular DI assessments with question review palettes.',
    metric: '13 Curated Drills',
    highlights: ['Countdown auto-submit', 'Mark-for-review navigator', 'Step-by-step explanations'],
    sampleStatLabel: 'Sample Target Benchmark',
    sampleStatValue: '80%',
  },
  {
    code: 'M—02',
    title: 'Technical CS Foundations',
    summary: '12 core engineering domains from Data Structures and OS to DBMS, Networks, Java, Python, and C++.',
    metric: '12 Domains',
    highlights: ['Beginner to Advanced tiers', 'Instant or timed assessment', 'Per-topic accuracy tracking'],
    sampleStatLabel: 'Core CS Subjects',
    sampleStatValue: '12',
  },
  {
    code: 'M—03',
    title: 'Algorithmic Coding Workspace',
    summary: 'Monaco-powered multi-language IDE with test cases and clearly labelled simulated judge verdicts.',
    metric: '5 Languages',
    highlights: ['C, C++, Java, Python, JS', 'Fullscreen developer layout', 'Judge0-ready abstraction'],
    sampleStatLabel: 'Supported Runtimes',
    sampleStatValue: '5',
  },
  {
    code: 'M—04',
    title: 'Relational SQL Sandbox',
    summary: 'Inspect normalized schemas and sample rows while verifying SELECT, JOIN, GROUP BY, and subquery outputs.',
    metric: 'Read-Only Sandbox',
    highlights: ['Schema & sample tables', 'Formatted output grid', 'Query history log'],
    sampleStatLabel: 'SQL Clause Topics',
    sampleStatValue: '8',
  },
  {
    code: 'M—05',
    title: 'Resume Diagnostics',
    summary: 'Client-side PDF/DOCX validation paired with an editorial ATS compatibility & section-scoring report.',
    metric: 'Sample ATS Report',
    highlights: ['PDF & DOCX <= 5 MB check', 'Missing keyword flags', 'Exportable diagnostic summary'],
    sampleStatLabel: 'Section Dimensions',
    sampleStatValue: '6',
  },
  {
    code: 'M—06',
    title: 'Conversational Mock Interview',
    summary: 'Technical, HR, and Resume-based conversation sessions producing 4-dimension simulated feedback.',
    metric: '3 Interview Tracks',
    highlights: ['Live conversation thread', 'Follow-up prompt guidance', '4-axis rubric scoring'],
    sampleStatLabel: 'Evaluation Axes',
    sampleStatValue: '4',
  },
];

const WORKFLOW_BANDS = [
  {
    step: '01',
    phase: 'Diagnose Baseline',
    detail: 'Establish your preparation profile, upload a draft resume, and surface immediate focus areas.',
  },
  {
    step: '02',
    phase: 'Drill Core Tracks',
    detail: 'Move freely between timed aptitude, technical MCQs, algorithmic coding, and SQL schemas.',
  },
  {
    step: '03',
    phase: 'Simulate Interviews',
    detail: 'Respond to curated Technical, HR, and Resume prompts with structured rubric feedback.',
  },
  {
    step: '04',
    phase: 'Measure Readiness',
    detail: 'Inspect Recharts competency trends and follow data-driven next steps.',
  },
];

const LATTICE_LAYERS = [
  {
    index: 0,
    tag: 'Layer 01 • Foundation',
    title: 'Competency Radar & Trends',
    description:
      'Longitudinal Recharts tracking across Aptitude, CS Core, Algorithms, SQL, Communication, and ATS Readiness.',
  },
  {
    index: 1,
    tag: 'Layer 02 • Conversation',
    title: 'Mock Interview Rubric',
    description:
      'Turn-by-turn simulated feedback scoring Communication, Technical Knowledge, Confidence, and Relevance.',
  },
  {
    index: 2,
    tag: 'Layer 03 • Publication',
    title: 'Editorial Resume Diagnostics',
    description:
      'Structured PDF/DOCX validation with section scores, missing keywords, and concrete bullet improvements.',
  },
];

export function LandingPage() {
  const containerRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  const [sculptureMode, setSculptureMode] = useState<HeroSculptureMode>('architecture');
  const [activeModIdx, setActiveModIdx] = useState(0);
  const [activeLayer, setActiveLayer] = useState(2);

  useEffect(() => {
    if (reducedMotion || !containerRef.current) return undefined;

    const ctx = gsap.context(() => {
      gsap.from('.hero-reveal', {
        y: 28,
        opacity: 0,
        duration: 0.72,
        stagger: 0.08,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      gsap.to('.orbital-stamp', {
        rotation: 360,
        duration: 24,
        repeat: -1,
        ease: 'none',
      });

      gsap.utils.toArray<HTMLElement>('.story-band').forEach((el) => {
        gsap.from(el, {
          y: 30,
          opacity: 0,
          duration: 0.65,
          ease: 'power2.out',
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: el,
            start: 'top 85%',
            once: true,
          },
        });
      });

      gsap.from('.workflow-beam', {
        scaleX: 0,
        transformOrigin: 'left center',
        ease: 'none',
        scrollTrigger: {
          trigger: '#workflow',
          start: 'top 75%',
          end: 'bottom 65%',
          scrub: 0.6,
        },
      });
    }, containerRef);

    return () => ctx.revert();
  }, [reducedMotion]);

  const activeModule = PREPARATION_MODULES[activeModIdx];

  return (
    <div ref={containerRef} className="bg-carbon text-chalk">
      {/* 1. BESPOKE 3D ARCHITECTURAL HERO */}
      <section className="relative border-b border-bordergrey editorial-grid-bg overflow-hidden">
        <OrganicAura variant="hero" />
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 lg:py-20 relative z-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-6 relative z-10">
              <div className="hero-reveal flex flex-wrap items-center gap-3">
                <Badge tone="acid">Academic Release • 3D Interactive</Badge>
                <span className="font-mono text-[11px] uppercase tracking-[0.16em] text-copper">
                  Carbon × Acid × Copper
                </span>
              </div>

              <h1 className="hero-reveal font-display text-4xl sm:text-5xl lg:text-[3.65rem] font-bold tracking-[-0.035em] leading-[1.02] text-chalk">
                Structured readiness for{' '}
                <span className="relative inline-block text-acidtext">
                  technical interviews
                  <span className="absolute -bottom-1 left-0 right-0 h-[4px] bg-acid dark:bg-copper/80" aria-hidden="true" />
                </span>
                , engineered as one system.
              </h1>

              <p className="hero-reveal text-base sm:text-lg text-ash max-w-xl leading-relaxed">
                An editorial, interactive preparation studio uniting timed aptitude, 12 CS domains,
                Monaco coding & SQL sandboxes, resume diagnostics, and mock interviews.
              </p>

              <div className="hero-reveal flex flex-wrap items-center gap-3.5 pt-1">
                <Link to="/register">
                  <Button variant="acid" size="lg" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Begin Preparation
                  </Button>
                </Link>
                <Link to="/login">
                  <Button variant="outline" size="lg">
                    Sign In with Demo Account
                  </Button>
                </Link>
              </div>

              <div className="hero-reveal pt-6 border-t border-bordergrey grid grid-cols-3 gap-6 max-w-md">
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-chalk">
                    0<AnimatedCounter value={6} />
                  </p>
                  <p className="text-xs text-ash mt-0.5">Preparation Tracks</p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-copper">
                    <AnimatedCounter value={12} />
                  </p>
                  <p className="text-xs text-ash mt-0.5">CS Core Subjects</p>
                </div>
                <div>
                  <p className="font-mono text-2xl sm:text-3xl font-bold text-acidtext">
                    <AnimatedCounter value={100} suffix="%" />
                  </p>
                  <p className="text-xs text-ash mt-0.5">Interactive Local Demo</p>
                </div>
              </div>
            </div>

            {/* Interactive 3D Stage + Overlapping LEARNme-style Floating Micro-Cards */}
            <div className="lg:col-span-6 relative">
              {/* Rotating Editorial Seal */}
              <div
                aria-hidden="true"
                className="orbital-stamp hidden sm:flex absolute -top-5 -right-2 z-20 h-20 w-20 rounded-full border border-acidtext/40 bg-acid dark:bg-carbon/90 items-center justify-center p-2 shadow-xl"
              >
                <span className="font-mono text-[9px] uppercase tracking-widest text-onaccent dark:text-acid text-center leading-tight font-semibold">
                  DRAG • ORBIT • 3D
                </span>
              </div>

              <div className="relative h-[340px] sm:h-[430px] lg:h-[490px] rounded-md border border-bordergrey bg-charcoal/55 overflow-hidden">
                <ThreeSceneBoundary fallbackLabel="3D Neural Brain and Concept Orbits">
                  <Suspense fallback={<Skeleton className="h-full w-full" />}>
                    <HeroSculptureCanvas mode={sculptureMode} />
                  </Suspense>
                </ThreeSceneBoundary>

                {/* Overlapping 3D-Tilted Floating Micro-Card (Top Left) */}
                <div className="hidden sm:block absolute top-4 left-4 z-10 w-52">
                  <TiltSurface intensity={10} className="rounded border border-bordergrey bg-elevated/95 dark:bg-carbon/90 backdrop-blur-sm p-3 shadow-sm">
                    <p className="font-mono text-[10px] uppercase tracking-wider text-copper">
                      Neural Orbit Stage
                    </p>
                    <p className="font-display text-sm font-semibold text-chalk mt-0.5">
                      Drag brain to orbit
                    </p>
                    <p className="font-mono text-[10px] text-ash mt-1">
                      Mode: <span className="text-acidtext uppercase font-semibold">{sculptureMode}</span>
                    </p>
                  </TiltSurface>
                </div>

                {/* Overlapping 3D-Tilted Floating Micro-Card (Bottom Right) */}
                <div className="hidden sm:block absolute bottom-14 right-4 z-10 w-48">
                  <TiltSurface intensity={10} className="rounded border border-acidtext/30 dark:border-acid/40 bg-elevated/95 p-3 shadow-sm">
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] uppercase text-ash">Readiness Target</span>
                      <Sparkles className="h-3.5 w-3.5 text-acidtext" />
                    </div>
                    <p className="font-mono text-2xl font-bold text-acidtext mt-1">85%+</p>
                    <p className="text-[11px] text-ash">6-Axis Competency</p>
                  </TiltSurface>
                </div>

                {/* Live 3D Mode Switcher Strip */}
                <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 z-10">
                  <div className="inline-flex rounded border border-bordergrey bg-elevated/95 dark:bg-carbon/90 p-1 gap-1">
                    {(['architecture', 'algorithms', 'diagnostics'] as HeroSculptureMode[]).map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setSculptureMode(m)}
                        className={`px-2.5 py-1 rounded-sm font-mono text-[10px] uppercase tracking-wider transition-colors ${
                          sculptureMode === m
                            ? 'bg-acid text-onaccent font-semibold'
                            : 'text-ash hover:text-chalk'
                        }`}
                      >
                        {m}
                      </button>
                    ))}
                  </div>
                  <span className="hidden md:inline-flex items-center gap-1.5 bg-elevated/90 dark:bg-carbon/85 border border-bordergrey px-2.5 py-1 rounded-sm font-mono text-[10px] uppercase tracking-widest text-ash">
                    <Orbit className="h-3 w-3 text-copper" /> Pointer-Reactive WebGL
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* KINETIC EDITORIAL TICKER */}
      <div className="border-b border-bordergrey bg-charcoal">
        <KineticTicker
          items={[
            'Quantitative Aptitude',
            'Data Structures & Algorithms',
            'Monaco Multi-Language IDE',
            'Relational SQL Sandbox',
            'Editorial Resume Diagnostics',
            'Conversational Mock Interviews',
            'Competency Radar Analytics',
          ]}
        />
      </div>

      {/* 2. SYSTEM PREMISE */}
      <section className="story-band border-b border-bordergrey">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5">
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-copper">01 / System Premise</p>
            <h2 className="mt-3 font-display text-2xl sm:text-4xl font-semibold tracking-tight text-chalk leading-tight">
              Built for deliberate practice, not fragmented tabs.
            </h2>
          </div>
          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
            <TiltSurface className="rounded border border-bordergrey bg-charcoal p-6 space-y-2.5">
              <p className="font-mono text-xs text-acidtext uppercase tracking-wider">Honest Simulation Layer</p>
              <p className="text-sm text-ash leading-relaxed">
                Code runners, SQL tables, resume checks, and interview evaluations are deterministic frontend simulations ready for backend integration.
              </p>
            </TiltSurface>
            <TiltSurface className="rounded border border-bordergrey bg-charcoal p-6 space-y-2.5">
              <p className="font-mono text-xs text-copper uppercase tracking-wider">Zero-Lock Navigation</p>
              <p className="text-sm text-ash leading-relaxed">
                Move freely across timed aptitude tests, technical MCQs, Monaco workspaces, and mock interviews in any sequence.
              </p>
            </TiltSurface>
          </div>
        </div>
      </section>

      {/* 3. INTERACTIVE MODULE STAGE (Hover/Click Selector + Tilted Live Preview) */}
      <section id="architecture" className="story-band border-b border-bordergrey bg-charcoal/50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-copper">02 / Interactive Stage</p>
              <h2 className="mt-2 font-display text-2xl sm:text-4xl font-semibold tracking-tight text-chalk">
                Six Specialized Preparation Environments
              </h2>
            </div>
            <Link to="/login" className="inline-flex items-center gap-1.5 font-mono text-xs text-acidtext hover:underline">
              Launch Workspace <ArrowUpRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Interactive Selector List */}
            <div className="lg:col-span-6 border-t border-bordergrey divide-y divide-bordergrey">
              {PREPARATION_MODULES.map((mod, idx) => {
                const active = idx === activeModIdx;
                return (
                  <button
                    key={mod.code}
                    type="button"
                    onMouseEnter={() => setActiveModIdx(idx)}
                    onClick={() => setActiveModIdx(idx)}
                    className={`w-full text-left py-4 px-3 transition-colors flex items-center justify-between gap-4 ${
                      active ? 'bg-elevated border-l-2 border-l-acidtext' : 'hover:bg-charcoal/70'
                    }`}
                  >
                    <div className="flex items-center gap-4 min-w-0">
                      <span className={`font-mono text-xs shrink-0 ${active ? 'text-acidtext font-semibold' : 'text-copper'}`}>
                        {mod.code}
                      </span>
                      <span className="font-display text-base sm:text-lg font-semibold text-chalk truncate">
                        {mod.title}
                      </span>
                    </div>
                    <Badge tone={active ? 'acid' : 'neutral'}>{mod.metric}</Badge>
                  </button>
                );
              })}
            </div>

            {/* Right 3D-Tilted Live Module Preview Stage */}
            <div className="lg:col-span-6">
              <TiltSurface intensity={6} className="rounded-md border border-bordergrey bg-elevated dark:bg-carbon p-6 sm:p-8 min-h-[320px] flex flex-col justify-between shadow-sm">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeModule.code}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.22 }}
                    className="space-y-6"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs uppercase tracking-widest text-copper">
                        {activeModule.code} • Module Preview
                      </span>
                      <Badge tone="acid">{activeModule.metric}</Badge>
                    </div>

                    <div>
                      <h3 className="font-display text-2xl sm:text-3xl font-bold text-chalk">
                        {activeModule.title}
                      </h3>
                      <p className="mt-2.5 text-sm text-ash leading-relaxed">{activeModule.summary}</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-bordergrey">
                      <div className="space-y-2">
                        <p className="font-mono text-[10px] uppercase tracking-wider text-ash">Key Capabilities</p>
                        {activeModule.highlights.map((h) => (
                          <p key={h} className="flex items-center gap-2 text-xs text-chalk">
                            <Check className="h-3.5 w-3.5 text-acidtext shrink-0" /> {h}
                          </p>
                        ))}
                      </div>
                      <div className="rounded border border-bordergrey bg-charcoal p-4 flex flex-col justify-center">
                        <p className="font-mono text-[10px] uppercase text-ash">{activeModule.sampleStatLabel}</p>
                        <p className="font-mono text-3xl font-bold text-acidtext mt-1">{activeModule.sampleStatValue}</p>
                      </div>
                    </div>
                  </motion.div>
                </AnimatePresence>

                <div className="pt-6 mt-6 border-t border-bordergrey flex items-center justify-between">
                  <span className="font-mono text-[11px] text-ash">Hover or select any module on the left</span>
                  <Link to="/login">
                    <Button variant="acid" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                      Try Module
                    </Button>
                  </Link>
                </div>
              </TiltSurface>
            </div>
          </div>
        </div>
      </section>

      {/* 4. SCROLL-SCRUBBED LEARNING WORKFLOW */}
      <section id="workflow" className="story-band border-b border-bordergrey bg-charcoal">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 space-y-8">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-copper">03 / Preparation Sequence</p>
            <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-chalk">
              Four-Stage Continuous Feedback Loop
            </h2>
          </div>

          <div className="h-[2px] w-full bg-bordergrey overflow-hidden">
            <div className="workflow-beam h-full w-full bg-gradient-to-r from-copper via-acid to-moss" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {WORKFLOW_BANDS.map((w) => (
              <TiltSurface
                key={w.step}
                intensity={6}
                className="rounded border border-bordergrey bg-elevated dark:bg-carbon p-6 space-y-3"
              >
                <span className="font-mono text-3xl font-bold text-acidtext block">{w.step}</span>
                <h3 className="font-display text-base font-semibold text-chalk">{w.phase}</h3>
                <p className="text-xs sm:text-sm text-ash leading-relaxed">{w.detail}</p>
              </TiltSurface>
            ))}
          </div>
        </div>
      </section>

      {/* 5. INTERACTIVE 3D DIAGNOSTICS SHOWCASE */}
      <section id="diagnostics" className="story-band border-b border-bordergrey">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-5 h-[300px] sm:h-[380px] rounded-md border border-bordergrey bg-charcoal/50 relative overflow-hidden">
            <ThreeSceneBoundary fallbackLabel="3D Layered Knowledge Lattice">
              <Suspense fallback={<Skeleton className="h-full w-full" />}>
                <KnowledgeLatticeCanvas activeLayer={activeLayer} />
              </Suspense>
            </ThreeSceneBoundary>
            <div className="absolute bottom-3 left-3 bg-elevated/90 dark:bg-carbon/85 border border-bordergrey px-2.5 py-1 rounded-sm font-mono text-[10px] uppercase text-ash flex items-center gap-1.5">
              <Layers className="h-3 w-3 text-acidtext" /> Click layers to expand 3D stack
            </div>
          </div>

          <div className="lg:col-span-7 space-y-6">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-copper">
                04 / Interactive 3D Diagnostics
              </p>
              <h2 className="mt-2 font-display text-2xl sm:text-3xl font-semibold text-chalk">
                Resume Analysis, Mock Interviews & Competency Radar
              </h2>
            </div>

            <div className="space-y-3">
              {LATTICE_LAYERS.map((layer) => {
                const selected = activeLayer === layer.index;
                return (
                  <button
                    key={layer.index}
                    type="button"
                    onClick={() => setActiveLayer(layer.index)}
                    className={`w-full text-left rounded border p-4 transition-colors ${
                      selected
                        ? 'border-acidtext bg-elevated'
                        : 'border-bordergrey bg-charcoal/70 hover:border-moss'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[11px] uppercase tracking-wider text-copper">
                        {layer.tag}
                      </span>
                      {selected && <Badge tone="acid">Active 3D Layer</Badge>}
                    </div>
                    <h3 className="font-display text-base font-semibold text-chalk mt-1">{layer.title}</h3>
                    <p className="text-xs sm:text-sm text-ash mt-1">{layer.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* 6. FINAL CTA & FOOTER */}
      <section className="story-band bg-charcoal">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 font-mono text-xs text-acidtext uppercase tracking-widest">
              <Terminal className="h-3.5 w-3.5" /> Ready for Local Exploration
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-chalk">
              Enter the interactive preparation environment.
            </h2>
            <p className="text-sm text-ash">
              Register a local student profile or sign in immediately with the pre-seeded Student and Admin demo credentials.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link to="/register">
              <Button variant="acid" size="lg">Register Account</Button>
            </Link>
            <Link to="/login">
              <Button variant="copper" size="lg">Demo Sign In</Button>
            </Link>
          </div>
        </div>
      </section>

      <footer className="border-t border-bordergrey bg-carbon py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-ash">
          <p className="font-mono">
            AI-Based Interview Preparation System • Academic Frontend Phase
          </p>
          <div className="flex gap-6 font-mono uppercase tracking-wider">
            <Link to="/login" className="hover:text-acidtext">Login</Link>
            <Link to="/register" className="hover:text-acidtext">Register</Link>
            <a href="#architecture" className="hover:text-acidtext">Modules</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
