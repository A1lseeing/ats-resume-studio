import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Calendar,
  CheckCircle2,
  Compass,
  FileCheck2,
  FileSpreadsheet,
  Filter,
  Globe2,
  Layers,
  LogIn,
  MapPin,
  Palette,
  Pause,
  Play,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import { RESUME_PRESETS } from '../data/presets';
import { TEMPLATE_CATALOG } from '../data/templates';
import { useAppStore, type AppLayer } from '../store/useAppStore';
import type { TemplateId } from '../types/resume';
import { MagneticButton, MagneticGlassCard } from './Magnetic';

interface ShowcasePreset {
  theme: TemplateId;
  label: string;
  accent: string;
  fontClass: string;
  twoColumn: boolean;
  bordered: boolean;
  sampleName: string;
  sampleRole: string;
  sampleCity: string;
  sampleCompany: string;
  sampleSchool: string;
  sampleBullet: string;
  sampleSkills: string[];
}

type WorkflowDemoTab = 'tailor' | 'jobs' | 'guide' | 'account';
type DemoJobRegionFilter = 'All' | 'India' | 'Global / Remote' | 'Government';

// Varied illustrative personas across the interactive Studio showcase (never repeating one name)
const MORPH_PRESETS: ShowcasePreset[] = [
  {
    theme: 'rendercv-academic',
    label: 'Academic Classic',
    accent: '#0f766e',
    fontClass: 'font-serif',
    twoColumn: false,
    bordered: false,
    sampleName: 'Dr. Kavita Iyer',
    sampleRole: 'Computational Research Scientist',
    sampleCity: 'Bengaluru, India',
    sampleCompany: 'Center for Applied AI',
    sampleSchool: 'IISc Research Lab',
    sampleBullet: 'Published 6 peer-reviewed benchmarks and reduced model latency by 34%.',
    sampleSkills: ['PyTorch', 'Statistical Modeling', 'LaTeX', 'Python'],
  },
  {
    theme: 'swiss-precision',
    label: 'Swiss Precision',
    accent: '#0369a1',
    fontClass: 'font-sans',
    twoColumn: false,
    bordered: false,
    sampleName: 'Daniel Kim',
    sampleRole: 'Distributed Systems Engineer',
    sampleCity: 'Toronto, Canada',
    sampleCompany: 'Vortex Infrastructure',
    sampleSchool: 'University of Waterloo',
    sampleBullet: 'Scaled multi-region event pipelines handling 180k req/sec at 99.99% SLA.',
    sampleSkills: ['Go', 'Kubernetes', 'PostgreSQL', 'gRPC'],
  },
  {
    theme: 'modern-executive',
    label: 'Modern Executive',
    accent: '#0d9488',
    fontClass: 'font-sans',
    twoColumn: true,
    bordered: false,
    sampleName: 'Amira Hassan',
    sampleRole: 'Product & Growth Consultant',
    sampleCity: 'Dubai, UAE (Remote)',
    sampleCompany: 'Horizon Advisory',
    sampleSchool: 'London Business School',
    sampleBullet: 'Launched B2B onboarding revamp lifting enterprise activation by 41%.',
    sampleSkills: ['Product Strategy', 'SQL Analytics', 'GTM', 'P&L'],
  },
  {
    theme: 'classic-bordered',
    label: 'Classic Bordered',
    accent: '#1e293b',
    fontClass: 'font-serif',
    twoColumn: false,
    bordered: true,
    sampleName: 'Siddharth Verma',
    sampleRole: 'Public Policy & Operations Analyst',
    sampleCity: 'New Delhi, India',
    sampleCompany: 'Civic Operations Directorate',
    sampleSchool: 'Delhi School of Economics',
    sampleBullet: 'Audited district service SLAs and shortened citizen turnaround by 28%.',
    sampleSkills: ['Policy Research', 'Excel / BI', 'Program Ops', 'Auditing'],
  },
];

const DEMO_JOB_FEED = [
  {
    id: 'demo-in-1',
    title: 'Backend Platform Engineer',
    company: 'FinStack Technologies',
    location: 'Bengaluru / Hybrid, India',
    regionTag: 'India' as const,
    category: 'Full-Time',
    experience: 'Mid-Level (2-5 yrs)',
    posted: '2 days ago',
    match: 92,
  },
  {
    id: 'demo-gl-1',
    title: 'Remote Analytics Engineer',
    company: 'Northstar Cloud Systems',
    location: 'Remote (Europe / Global)',
    regionTag: 'Global / Remote' as const,
    category: 'Contract / Remote',
    experience: 'Mid-Level (2+ yrs)',
    posted: '1 day ago',
    match: 88,
  },
  {
    id: 'demo-gov-1',
    title: 'Young Professional — Digital Governance',
    company: 'National E-Governance Division',
    location: 'New Delhi, India',
    regionTag: 'Government' as const,
    category: 'Government / PSU',
    experience: '0-3 yrs',
    posted: '4 days ago',
    match: 85,
  },
];

export const CoverPage: React.FC = () => {
  const { setActiveLayer, loadPreset, updateResume, currentUser } = useAppStore();
  const [morphIdx, setMorphIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [stepTick, setStepTick] = useState(0);

  // Interactive workflow walkthrough state
  const [activeWorkflow, setActiveWorkflow] = useState<WorkflowDemoTab>('tailor');
  const [tailorApplied, setTailorApplied] = useState(false);
  const [demoRegion, setDemoRegion] = useState<DemoJobRegionFilter>('All');
  const [savedDemoIds, setSavedDemoIds] = useState<string[]>(['demo-in-1']);

  // Rotate Studio preset + simulate fields filling progressively on the Studio Editor side
  useEffect(() => {
    if (!autoPlay) return;
    const tickTimer = setInterval(() => {
      setStepTick((prev) => {
        if (prev >= 18) {
          setMorphIdx((idx) => (idx + 1) % MORPH_PRESETS.length);
          return 0;
        }
        return prev + 1;
      });
    }, 320);
    return () => clearInterval(tickTimer);
  }, [autoPlay]);

  const activePreset = MORPH_PRESETS[morphIdx];

  const activeField =
    stepTick < 4 ? 'name' : stepTick < 8 ? 'role' : stepTick < 11 ? 'city' : stepTick < 15 ? 'bullet' : 'skills';

  const typedName =
    stepTick >= 4
      ? activePreset.sampleName
      : activePreset.sampleName.slice(0, Math.max(3, Math.ceil(((stepTick + 1) / 4) * activePreset.sampleName.length)));
  const typedRole =
    stepTick >= 8
      ? activePreset.sampleRole
      : stepTick < 4
        ? ''
        : activePreset.sampleRole.slice(0, Math.max(4, Math.ceil(((stepTick - 3) / 4) * activePreset.sampleRole.length)));
  const typedCity =
    stepTick >= 11
      ? activePreset.sampleCity
      : stepTick < 8
        ? ''
        : activePreset.sampleCity.slice(0, Math.max(4, Math.ceil(((stepTick - 7) / 3) * activePreset.sampleCity.length)));
  const typedBullet =
    stepTick >= 15
      ? activePreset.sampleBullet
      : stepTick < 11
        ? ''
        : activePreset.sampleBullet.slice(0, Math.max(8, Math.ceil(((stepTick - 10) / 4) * activePreset.sampleBullet.length)));
  const visibleSkillsCount =
    stepTick < 15 ? 0 : Math.min(activePreset.sampleSkills.length, stepTick - 14);

  const openProtectedLayer = (layer: AppLayer, afterAuthAction?: () => void) => {
    if (!currentUser) {
      setActiveLayer('auth');
      return;
    }
    afterAuthAction?.();
    setActiveLayer(layer);
  };

  const filteredDemoJobs = DEMO_JOB_FEED.filter(
    (j) => demoRegion === 'All' || j.regionTag === demoRegion
  );

  const featureCards = [
    {
      layer: 'builder' as const,
      badge: 'Layer 01',
      title: 'Universal Resume & Cover Studio',
      desc: 'Build CVs with full control over layout, sections, visuals, and export.',
      bullets: [
        '8 ATS-safe layouts with live accent color, font & 1-page auto-fit',
        'Toggle, reorder, and customize every section + optional cover letter page',
        'Built-in photo cropper, handwritten signature pad & PDF / JSON export',
      ],
      icon: <FileSpreadsheet className="h-5 w-5 text-teal-600" />,
      cta: currentUser ? 'Open Studio' : 'Sign In for Studio',
      accent: 'from-teal-500/10 to-emerald-500/5',
    },
    {
      layer: 'tailor' as const,
      badge: 'Layer 02',
      title: 'JD Matcher & Gap Advisor',
      desc: 'Customize any resume specifically for a target Job Description.',
      bullets: [
        'Paste any JD to view a 5-axis ATS readiness breakdown & missing keywords',
        'One-click insertion of relevant skills & section visibility hints',
        'Side-by-side bullet rewrite proposals you can review & accept individually',
      ],
      icon: <Target className="h-5 w-5 text-sky-600" />,
      cta: currentUser ? 'Match a JD' : 'Sign In to Match JD',
      accent: 'from-sky-500/10 to-cyan-500/5',
    },
    {
      layer: 'jobs' as const,
      badge: 'Layer 03',
      title: 'India & Global Job Discovery',
      desc: 'Discover and track relevant job openings without leaving folioAI.',
      bullets: [
        'Filter by India, Remote & International locations, category & experience',
        'Browse full-time, contract, freelance & government job postings with dates',
        'Save promising roles & track progress (Saved, Applied, Interviewing)',
      ],
      icon: <Radar className="h-5 w-5 text-emerald-600" />,
      cta: currentUser ? 'Explore Jobs' : 'Sign In for Jobs',
      accent: 'from-emerald-500/10 to-teal-500/5',
    },
    {
      layer: 'guide' as const,
      badge: 'Layer 04',
      title: 'Personalized Career Guide',
      desc: 'Plan your next move based on where you are and where you want to go.',
      bullets: [
        'Enter your current skills, years of experience, and long-term career goals',
        'Receive matching role recommendations, priority skills to learn & next steps',
        'Automatically surfaces matching open positions with description & post date',
      ],
      icon: <Compass className="h-5 w-5 text-amber-600" />,
      cta: currentUser ? 'Open Career Guide' : 'Sign In for Guide',
      accent: 'from-amber-500/10 to-orange-500/5',
    },
  ];

  return (
    <div className="relative space-y-10 pb-8 animate-layer-enter">
      {/* Editorial Glass Hero + Interactive Live Studio-to-Sheet Showcase */}
      <section className="studio-card relative overflow-hidden rounded-3xl px-6 py-9 sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="animate-ambient-1 pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-teal-500/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-ambient-2 pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-500/18 blur-3xl"
        />

        <div className="relative mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/70 bg-white/60 px-3.5 py-1 text-xs font-semibold text-slate-700 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            folioAI — Calm, eye-friendly career workspace for India &amp; Global opportunities
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
            Fill Once in Studio.{' '}
            <span className="animate-gradient-text bg-gradient-to-r from-[#0f766e] via-[#0369a1] to-emerald-600 bg-clip-text text-transparent">
              Watch Your CV Shape Live
            </span>{' '}
            &amp; Guide Your Career.
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Build ATS-ready CVs &amp; cover pages across 8 templates, tailor every bullet to a Job Description, discover verified India &amp; global jobs, and map your next role with Career Guide—all saved in your account.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {currentUser ? (
              <>
                <MagneticButton
                  type="button"
                  strength={0.22}
                  onClick={() => setActiveLayer('builder')}
                  className="studio-btn btn-sheen btn-arrow-slide bg-gradient-to-r from-[#0f766e] to-[#0369a1] px-6 py-3 text-sm font-bold text-white shadow-md"
                >
                  <Sparkles className="h-4 w-4" />
                  <span>Open Resume Studio</span>
                  <ArrowRight className="arrow-icon h-4 w-4" />
                </MagneticButton>
                <MagneticButton
                  type="button"
                  strength={0.22}
                  onClick={() => setActiveLayer('guide')}
                  className="studio-btn btn-arrow-slide border border-slate-200 bg-white/75 px-5 py-3 text-sm font-semibold text-slate-800 backdrop-blur-md"
                >
                  <Compass className="h-4 w-4 text-teal-600" />
                  <span>Career Guide</span>
                </MagneticButton>
              </>
            ) : (
              <MagneticButton
                type="button"
                strength={0.22}
                onClick={() => setActiveLayer('auth')}
                className="studio-btn btn-sheen btn-arrow-slide bg-gradient-to-r from-[#0f766e] to-[#0369a1] px-7 py-3 text-sm font-bold text-white shadow-md"
              >
                <LogIn className="h-4 w-4" />
                <span>Sign In or Create Account to Start</span>
                <ArrowRight className="arrow-icon h-4 w-4" />
              </MagneticButton>
            )}
          </div>
        </div>

        {/* Studio-Like Live Interactive Showcase: LEFT = Studio Editor Fields Filling Live, RIGHT = Live Rendered Resume Output */}
        <div className="relative mt-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/55 px-4 py-2 backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono-tech text-[11px] font-bold uppercase text-slate-500">
                Studio Live Preview:
              </span>
              {MORPH_PRESETS.map((p, idx) => (
                <button
                  key={p.theme}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setMorphIdx(idx);
                    setStepTick(18);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition-all duration-200 ${
                    morphIdx === idx ? 'bg-teal-700 text-white shadow-xs' : 'bg-white text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setAutoPlay((v) => !v)}
                className="studio-btn border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
              >
                {autoPlay ? <Pause className="h-3 w-3" /> : <Play className="h-3 w-3" />}
                {autoPlay ? 'Pause' : 'Play'}
              </button>
              <button
                type="button"
                onClick={() =>
                  openProtectedLayer('builder', () => {
                    updateResume((d) => {
                      d.design.templateId = activePreset.theme;
                      d.design.accentColor = activePreset.accent;
                    });
                  })
                }
                className="studio-btn btn-arrow-slide bg-teal-700 px-3 py-1 text-xs text-white"
              >
                {currentUser ? 'Use Theme in Studio' : 'Sign In to Build'}{' '}
                <ArrowRight className="arrow-icon h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[0.94fr_auto_1.06fr]">
            {/* Left: Studio-Like Form Fields Filling Progressively */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-200/85 bg-white/75 p-4 shadow-sm backdrop-blur-md">
              <div>
                <div className="mb-3 flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                    <Palette className="h-3.5 w-3.5 text-teal-600" />
                    Resume Studio Editor
                  </div>
                  <div className="flex gap-1 text-[10px] font-semibold">
                    <span className="rounded-md bg-teal-700 px-2 py-0.5 text-white">Identity</span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">Experience</span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-slate-600">Skills</span>
                  </div>
                </div>

                <div className="space-y-2.5 text-left">
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    <div
                      className={`rounded-xl border p-2 transition-all duration-300 ${
                        activeField === 'name'
                          ? 'border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/20'
                          : 'border-slate-200/80 bg-white/80'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Full Name</div>
                      <div className="mt-0.5 truncate text-xs font-semibold text-slate-900">
                        {typedName}
                        {activeField === 'name' && <span className="ml-0.5 animate-pulse text-teal-600">|</span>}
                      </div>
                    </div>

                    <div
                      className={`rounded-xl border p-2 transition-all duration-300 ${
                        activeField === 'city'
                          ? 'border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/20'
                          : 'border-slate-200/80 bg-white/80'
                      }`}
                    >
                      <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Location</div>
                      <div className="mt-0.5 truncate text-xs font-semibold text-slate-900">
                        {typedCity || 'City, Country'}
                        {activeField === 'city' && <span className="ml-0.5 animate-pulse text-teal-600">|</span>}
                      </div>
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-2 transition-all duration-300 ${
                      activeField === 'role'
                        ? 'border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/20'
                        : 'border-slate-200/80 bg-white/80'
                    }`}
                  >
                    <div className="text-[10px] font-bold uppercase tracking-wide text-slate-500">Target Role / Headline</div>
                    <div className="mt-0.5 truncate text-xs font-semibold text-slate-900">
                      {typedRole || 'Role title'}
                      {activeField === 'role' && <span className="ml-0.5 animate-pulse text-teal-600">|</span>}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-2 transition-all duration-300 ${
                      activeField === 'bullet'
                        ? 'border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/20'
                        : 'border-slate-200/80 bg-white/80'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      <span>Experience Bullet</span>
                      <span className="text-teal-700">{activePreset.sampleCompany}</span>
                    </div>
                    <div className="mt-0.5 min-h-[32px] text-[11px] leading-snug text-slate-800">
                      {typedBullet || 'Quantified bullet point...'}
                      {activeField === 'bullet' && <span className="ml-0.5 animate-pulse text-teal-600">|</span>}
                    </div>
                  </div>

                  <div
                    className={`rounded-xl border p-2 transition-all duration-300 ${
                      activeField === 'skills'
                        ? 'border-teal-500 bg-teal-50/50 ring-2 ring-teal-500/20'
                        : 'border-slate-200/80 bg-white/80'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wide text-slate-500">
                      <span>Skills &amp; Active Template</span>
                      <span className="flex items-center gap-1 font-mono-tech text-[10px] text-slate-700">
                        <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: activePreset.accent }} />
                        {activePreset.label}
                      </span>
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {activePreset.sampleSkills.slice(0, Math.max(1, visibleSkillsCount)).map((skill) => (
                        <span
                          key={skill}
                          className="rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800"
                        >
                          + {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-slate-200/80 pt-2.5 text-[11px] text-slate-500">
                <span>1-Click Cover Letter &amp; Photo Cropper Included</span>
                <span className="font-semibold text-teal-700">Auto-Fits 1 Page</span>
              </div>
            </div>

            {/* Center Connector */}
            <div className="flex items-center justify-center">
              <div className="animate-float-slow flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-[11px] font-bold text-teal-800 shadow-xs">
                <span>renders</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Right: Live Rendered Resume Output (Updated in Real Time) */}
            <div className="relative rounded-2xl border border-slate-200/80 bg-white/45 p-4 backdrop-blur-md">
              <div className="mb-2 flex items-center justify-between text-[11px] font-semibold text-slate-500">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  Live Resume Output (Updated in Real Time)
                </span>
                <span className="font-mono-tech text-[10px] uppercase">{activePreset.label}</span>
              </div>

              <div
                key={activePreset.theme}
                className={`animate-modal-enter rounded-xl bg-white p-5 text-slate-900 shadow-md transition-all duration-500 ${activePreset.fontClass} ${
                  activePreset.bordered ? 'border-2 border-slate-900' : 'border border-slate-200'
                }`}
              >
                <div className="border-b-2 pb-2.5 transition-colors duration-500" style={{ borderColor: activePreset.accent }}>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-extrabold transition-colors duration-300" style={{ color: activePreset.accent }}>
                      {typedName || 'Your Name'}
                    </h3>
                    <span className="font-mono-tech text-[10px] font-semibold uppercase text-slate-400">
                      {activePreset.label}
                    </span>
                  </div>
                  <div className="min-h-[16px] text-xs font-semibold text-slate-700">
                    {typedRole || <span className="text-slate-300">Target Role...</span>}
                  </div>
                  <div className="mt-1 min-h-[14px] text-[10px] text-slate-500">
                    {typedCity || <span className="text-slate-300">Location...</span>}
                  </div>
                </div>

                <div className={`mt-3 gap-4 ${activePreset.twoColumn ? 'grid grid-cols-[1.4fr_1fr]' : 'space-y-3'}`}>
                  <div className="space-y-2">
                    <div
                      className="border-b text-[10px] font-bold uppercase tracking-wider"
                      style={{ color: activePreset.accent, borderColor: `${activePreset.accent}44` }}
                    >
                      Experience
                    </div>
                    <div className="text-[11px]">
                      <div className="flex justify-between font-bold text-slate-900">
                        <span>{typedRole || activePreset.sampleRole}</span>
                        <span className="font-normal text-slate-500">Present</span>
                      </div>
                      <div className="text-[10px] text-slate-600">{activePreset.sampleCompany}</div>
                      <p className="mt-0.5 min-h-[28px] text-[10px] text-slate-600">
                        {typedBullet ? `• ${typedBullet}` : '• Writing quantified achievement...'}
                      </p>
                    </div>
                  </div>

                  <div className={activePreset.twoColumn ? 'border-l border-slate-200 pl-3 space-y-2.5' : 'space-y-2.5'}>
                    <div>
                      <div
                        className="border-b text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: activePreset.accent, borderColor: `${activePreset.accent}44` }}
                      >
                        Education
                      </div>
                      <div className="mt-1 text-[10px] text-slate-700">
                        <strong>{activePreset.sampleSchool}</strong>
                      </div>
                    </div>

                    <div>
                      <div
                        className="border-b text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: activePreset.accent, borderColor: `${activePreset.accent}44` }}
                      >
                        Skills
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {activePreset.sampleSkills.slice(0, Math.max(1, visibleSkillsCount)).map((skill) => (
                          <span
                            key={skill}
                            className="rounded px-1.5 py-0.5 text-[9px] font-semibold"
                            style={{
                              backgroundColor: `${activePreset.accent}18`,
                              color: activePreset.accent,
                            }}
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" /> Instant PDF &amp; Cover Page export
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-teal-700" /> Verified Login + Saved CVs &amp; Jobs
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Target className="h-4 w-4 text-sky-600" /> Smart JD Matching &amp; ATS Scoring
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-emerald-600" /> India &amp; Global Career Guidance
            </span>
          </div>
        </div>
      </section>

      {/* Interactive Detailed Walkthroughs: How Every Tool Inside folioAI Works */}
      <section className="studio-card overflow-hidden p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 pb-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">See How Everything Works Inside folioAI</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Try interactive previews of every tool you unlock after signing in—from JD tailoring to job tracking and career mapping.
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5 rounded-xl border border-slate-200/80 bg-white/65 p-1 backdrop-blur-xs">
            {[
              { id: 'tailor' as const, label: 'JD Tailor & ATS', icon: <Target className="h-3.5 w-3.5 text-sky-600" /> },
              { id: 'jobs' as const, label: 'India & Global Jobs', icon: <Radar className="h-3.5 w-3.5 text-emerald-600" /> },
              { id: 'guide' as const, label: 'Career Guide', icon: <Compass className="h-3.5 w-3.5 text-amber-600" /> },
              { id: 'account' as const, label: 'Saved CVs & Tracker', icon: <BookmarkCheck className="h-3.5 w-3.5 text-teal-700" /> },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveWorkflow(tab.id)}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-all ${
                  activeWorkflow === tab.id
                    ? 'bg-teal-700 text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white hover:text-slate-900'
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Interactive Walkthrough Panel */}
        {activeWorkflow === 'tailor' && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[0.95fr_auto_1.05fr]">
            <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Step 1: Paste Target Job Description</span>
                <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">Target Role</span>
              </div>
              <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3 text-xs leading-relaxed text-slate-700">
                <div className="font-bold text-slate-900">Platform Reliability Engineer — Cloud Ops</div>
                <p className="mt-1 text-[11px] text-slate-600">
                  Seeking an engineer with experience automating{' '}
                  <mark className="rounded bg-amber-100 px-1 text-amber-900">Kubernetes</mark> deployments, maintaining{' '}
                  <mark className="rounded bg-amber-100 px-1 text-amber-900">99.95% SLA</mark> uptime, and building{' '}
                  <mark className="rounded bg-amber-100 px-1 text-amber-900">CI/CD</mark> observability pipelines.
                </p>
              </div>
              <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                <div className="text-[11px] text-slate-500">
                  Click below to preview instant resume tailoring:
                </div>
                <button
                  type="button"
                  onClick={() => setTailorApplied((v) => !v)}
                  className="studio-btn bg-gradient-to-r from-[#0f766e] to-[#0369a1] px-3.5 py-1.5 text-xs text-white"
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {tailorApplied ? 'Reset Sample Diff' : 'Apply Tailored Upgrade'}
                </button>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <div className="flex items-center gap-1 rounded-full border border-sky-200 bg-sky-50 px-3 py-1.5 text-[11px] font-bold text-sky-800">
                <span>analyzes</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4">
              <div className="mb-3 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-900">Step 2: ATS Score &amp; Bullet Diff Output</span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono-tech text-xs font-extrabold transition-colors ${
                    tailorApplied ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  ATS Match: {tailorApplied ? '93%' : '64%'}
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-xl border border-slate-200 bg-white p-3 text-[11px]">
                  <div className="font-bold text-slate-500">Experience Bullet Comparison</div>
                  <div className="mt-1.5 rounded bg-rose-50/70 px-2 py-1 text-slate-600 line-through">
                    • Managed cloud servers and helped release product updates weekly.
                  </div>
                  <div
                    className={`mt-1.5 rounded px-2 py-1.5 font-medium transition-all ${
                      tailorApplied
                        ? 'border border-emerald-200 bg-emerald-50 text-emerald-950'
                        : 'border border-teal-200 bg-teal-50/70 text-teal-900'
                    }`}
                  >
                    • Automated Kubernetes &amp; CI/CD deployment workflows sustaining 99.95% SLA uptime across production clusters.
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                  <span className="text-slate-600">
                    Missing Keywords Detected: <strong>Kubernetes</strong>, <strong>CI/CD</strong>, <strong>SLA</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => openProtectedLayer('tailor')}
                    className="font-bold text-teal-700 hover:underline"
                  >
                    {currentUser ? 'Open JD Tailor →' : 'Sign In to Tailor Your CV →'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeWorkflow === 'jobs' && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[0.88fr_1.12fr]">
            <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-white/70 p-4">
              <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
                <Filter className="h-3.5 w-3.5 text-emerald-600" />
                Live Filter Controls (India, Remote &amp; International)
              </div>
              <p className="text-[11px] leading-relaxed text-slate-600">
                Search across full-time, contract, freelance, and government openings directly inside folioAI without external popups—complete with posting date, location, and CV match score.
              </p>
              <div className="flex flex-wrap gap-1.5">
                {(['All', 'India', 'Global / Remote', 'Government'] as const).map((region) => (
                  <button
                    key={region}
                    type="button"
                    onClick={() => setDemoRegion(region)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-all ${
                      demoRegion === region
                        ? 'border-teal-600 bg-teal-700 text-white'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {region}
                  </button>
                ))}
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => openProtectedLayer('jobs')}
                  className="text-xs font-bold text-teal-700 hover:underline"
                >
                  {currentUser ? 'Search Live Job Board →' : 'Sign In to Search & Save Jobs →'}
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              {filteredDemoJobs.map((job) => {
                const isSaved = savedDemoIds.includes(job.id);
                return (
                  <div
                    key={job.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white/80 p-3.5"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-slate-900">{job.title}</span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                          {job.match}% Match
                        </span>
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-600">
                        <span>{job.company}</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-teal-600" /> {job.location}
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Calendar className="h-3 w-3 text-slate-400" /> Posted {job.posted}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        setSavedDemoIds((prev) =>
                          prev.includes(job.id) ? prev.filter((x) => x !== job.id) : [...prev, job.id]
                        )
                      }
                      className={`studio-btn px-3 py-1.5 text-[11px] ${
                        isSaved
                          ? 'border border-emerald-200 bg-emerald-50 text-emerald-800'
                          : 'border border-slate-200 bg-white text-slate-700'
                      }`}
                    >
                      <BookmarkCheck className="h-3.5 w-3.5" />
                      {isSaved ? 'Saved to List' : 'Save Job'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeWorkflow === 'guide' && (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[0.9fr_auto_1.1fr]">
            <div className="rounded-2xl border border-slate-200/80 bg-white/70 p-4 text-xs">
              <div className="mb-2 font-bold text-slate-900">Your Input to Career Guide</div>
              <div className="space-y-2 text-[11px]">
                <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                  <span className="font-bold uppercase text-slate-500">Skills:</span>{' '}
                  <span className="text-slate-800">Python, SQL, Power BI, Data Modeling</span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                  <span className="font-bold uppercase text-slate-500">Experience &amp; Region:</span>{' '}
                  <span className="text-slate-800">2 Years • India &amp; Remote Global</span>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-2.5">
                  <span className="font-bold uppercase text-slate-500">Goal:</span>{' '}
                  <span className="text-slate-800">Transition into Product &amp; Business Analytics</span>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-center">
              <div className="flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-bold text-amber-800">
                <span>recommends</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4 text-xs">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 font-bold text-slate-900">
                  <TrendingUp className="h-4 w-4 text-amber-600" /> Personalized Roadmap &amp; Live Openings
                </span>
                <button
                  type="button"
                  onClick={() => openProtectedLayer('guide')}
                  className="text-[11px] font-bold text-teal-700 hover:underline"
                >
                  {currentUser ? 'Run Career Guide →' : 'Sign In for Guide →'}
                </button>
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="font-bold text-slate-900">Product Data Analyst</div>
                  <div className="mt-0.5 text-[10px] text-emerald-700">91% Skill Fit • High Demand</div>
                  <p className="mt-1 text-[10px] text-slate-600">
                    Learn funnel experimentation (A/B testing) to bridge the final 9% gap.
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-white p-3">
                  <div className="font-bold text-slate-900">BI &amp; Revenue Operations Lead</div>
                  <div className="mt-0.5 text-[10px] text-sky-700">86% Skill Fit • 14 Open Roles</div>
                  <p className="mt-1 text-[10px] text-slate-600">
                    Pairs directly with matching openings sorted by posting date &amp; location.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeWorkflow === 'account' && (
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-teal-700" /> Verified Email Account
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                Sign up with email verification so every saved resume version, tailored draft, and job bookmark stays tied to your personal workspace.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <FileSpreadsheet className="h-4 w-4 text-sky-600" /> Multiple Tailored CV Versions
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                Keep separate CVs for different roles (for example Software, Analytics, or Government applications), reload any version in 1 click, or restore backups.
              </p>
            </div>
            <div className="rounded-2xl border border-slate-200/80 bg-white/75 p-4">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                <Globe2 className="h-4 w-4 text-emerald-600" /> Application Status Pipeline
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-600">
                Track every saved opportunity from <strong>Saved</strong> to <strong>Applied</strong>, <strong>Interviewing</strong>, or <strong>Offer</strong>, plus export your workspace anytime.
              </p>
            </div>
          </div>
        )}
      </section>

      {/* Quick-Start Career Track Presets */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Quick-Start by Career Track</h2>
            <p className="text-xs text-slate-500">
              {currentUser
                ? 'Pick a layout blueprint to open Studio with clean placeholder fields (XXX / 000).'
                : 'Sign in to launch any career blueprint in Studio with clean starter fields (XXX / 000).'}
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              openProtectedLayer('builder', () => {
                updateResume((d) => {
                  d.coverLetter.enabled = true;
                });
              })
            }
            className="studio-btn btn-arrow-slide border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800"
          >
            <Zap className="h-3.5 w-3.5" />
            {currentUser ? 'Build With Cover Letter Page' : 'Sign In for Cover Letter Page'}
            <ArrowRight className="arrow-icon h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {RESUME_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => openProtectedLayer('builder', () => loadPreset(preset.id))}
              style={{ animationDelay: `${idx * 65}ms` }}
              className="studio-card studio-card-hover animate-stagger group flex flex-col justify-between p-4 text-left"
            >
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-slate-600">
                    {preset.data.design.templateId}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-teal-600" />
                </div>
                <div className="mt-2.5 text-sm font-bold text-slate-900">{preset.name}</div>
                <div className="mt-1 text-xs text-slate-500">{preset.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4-Layer Detailed Capabilities Breakdown */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Complete Feature Breakdown</h2>
          <p className="text-xs text-slate-500">
            {currentUser
              ? 'Launch any workspace tool below—all CVs, saved jobs, and career roadmaps stay synced to your account.'
              : 'Review everything you can do after signing in to your folioAI account.'}
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {featureCards.map((card, idx) => (
            <MagneticGlassCard
              key={card.layer}
              tiltStrength={3.5}
              glowColor="rgba(15, 118, 110, 0.14)"
              style={{ animationDelay: `${idx * 75}ms` }}
              className={`animate-stagger flex flex-col justify-between bg-gradient-to-br ${card.accent} p-5`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/70 bg-white/80 shadow-xs backdrop-blur-xs">
                    {card.icon}
                  </div>
                  <span className="font-mono-tech rounded-full border border-white/70 bg-white/75 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
                    {card.badge}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900">{card.title}</h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">{card.desc}</p>
                <ul className="mt-3 space-y-1.5 text-[11px] leading-snug text-slate-600">
                  {card.bullets.map((pt) => (
                    <li key={pt} className="flex items-start gap-1.5">
                      <CheckCircle2 className="mt-0.5 h-3 w-3 shrink-0 text-teal-600" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <MagneticButton
                type="button"
                strength={0.2}
                onClick={() => openProtectedLayer(card.layer)}
                className="studio-btn btn-arrow-slide mt-5 w-full border border-white/70 bg-white/75 px-3.5 py-2 text-xs font-bold text-slate-800 hover:bg-white"
              >
                <span>{card.cta}</span>
                <ArrowRight className="arrow-icon h-3.5 w-3.5" />
              </MagneticButton>
            </MagneticGlassCard>
          ))}
        </div>
      </section>

      {/* Template Gallery Teaser */}
      <section className="studio-card p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-teal-600" />
            <h2 className="text-sm font-bold text-slate-900">8 Included ATS &amp; Industry Templates</h2>
          </div>
          <button
            type="button"
            onClick={() => openProtectedLayer('builder')}
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            {currentUser ? 'Customize in Studio →' : 'Sign In to Customize →'}
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {TEMPLATE_CATALOG.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() =>
                openProtectedLayer('builder', () => {
                  updateResume((d) => {
                    d.design.templateId = tpl.id;
                    d.design.accentColor = tpl.defaultAccent;
                    d.design.fontFamily = tpl.defaultFont;
                  });
                })
              }
              className="studio-btn flex-col items-start border border-slate-200 bg-white/60 p-2.5 text-left hover:border-teal-300 hover:bg-white"
            >
              <div className="h-1.5 w-full rounded-full" style={{ backgroundColor: tpl.defaultAccent }} />
              <div className="mt-1.5 text-[11px] font-bold text-slate-900 line-clamp-1">{tpl.name}</div>
              <div className="font-mono-tech text-[10px] text-slate-500">{tpl.columns}</div>
            </button>
          ))}
        </div>
      </section>
    </div>
  );
};
