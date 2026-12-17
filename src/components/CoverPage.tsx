import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Compass,
  Cpu,
  FileCheck2,
  FileSpreadsheet,
  KeyRound,
  Layers,
  LogIn,
  Pause,
  Play,
  Radar,
  ShieldCheck,
  Sparkles,
  Target,
  Zap,
} from 'lucide-react';
import { RESUME_PRESETS } from '../data/presets';
import { TEMPLATE_CATALOG } from '../data/templates';
import { computeAtsAnalysis } from '../lib/atsEngine';
import { useAppStore } from '../store/useAppStore';
import type { TemplateId } from '../types/resume';
import { MagneticButton, MagneticGlassCard } from './Magnetic';

interface ShowcasePreset {
  theme: TemplateId;
  yamlName: string;
  label: string;
  accent: string;
  fontClass: string;
  fontName: string;
  twoColumn: boolean;
  bordered: boolean;
  pageSize: 'A4' | 'us-letter';
  sampleName: string;
  sampleRole: string;
  sampleCity: string;
  sampleCompany: string;
  sampleSchool: string;
}

// Varied illustrative personas across the morphing showcase (never repeating one name)
const MORPH_PRESETS: ShowcasePreset[] = [
  {
    theme: 'rendercv-academic',
    yamlName: 'academic_classic',
    label: 'Academic / RenderCV',
    accent: '#0f766e',
    fontClass: 'font-serif',
    fontName: 'Source Serif 4',
    twoColumn: false,
    bordered: false,
    pageSize: 'us-letter',
    sampleName: 'Dr. Kavita Iyer',
    sampleRole: 'Computational Research Scientist',
    sampleCity: 'Bengaluru, India',
    sampleCompany: 'Center for Applied AI',
    sampleSchool: 'IISc Research Lab',
  },
  {
    theme: 'swiss-precision',
    yamlName: 'swiss_precision',
    label: 'Swiss Precision',
    accent: '#0369a1',
    fontClass: 'font-sans',
    fontName: 'IBM Plex Sans',
    twoColumn: false,
    bordered: false,
    pageSize: 'A4',
    sampleName: 'Daniel Kim',
    sampleRole: 'Distributed Systems Engineer',
    sampleCity: 'Toronto, Canada',
    sampleCompany: 'Vortex Infrastructure',
    sampleSchool: 'University of Waterloo',
  },
  {
    theme: 'modern-executive',
    yamlName: 'modern_executive',
    label: 'Modern Executive',
    accent: '#0d9488',
    fontClass: 'font-sans',
    fontName: 'Inter 2-Column',
    twoColumn: true,
    bordered: false,
    pageSize: 'A4',
    sampleName: 'Amira Hassan',
    sampleRole: 'Product & Growth Consultant',
    sampleCity: 'Dubai, UAE (Remote)',
    sampleCompany: 'Horizon Advisory',
    sampleSchool: 'London Business School',
  },
  {
    theme: 'classic-bordered',
    yamlName: 'classic_bordered',
    label: 'Classic Bordered',
    accent: '#1e293b',
    fontClass: 'font-serif',
    fontName: 'Merriweather',
    twoColumn: false,
    bordered: true,
    pageSize: 'A4',
    sampleName: 'Siddharth Verma',
    sampleRole: 'Public Policy & Operations Analyst',
    sampleCity: 'New Delhi, India',
    sampleCompany: 'Civic Operations Directorate',
    sampleSchool: 'Delhi School of Economics',
  },
];

export const CoverPage: React.FC = () => {
  const { setActiveLayer, loadPreset, resume, jobDescription, aiSlots, updateResume, currentUser } = useAppStore();
  const [morphIdx, setMorphIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      setMorphIdx((i) => (i + 1) % MORPH_PRESETS.length);
    }, 3100);
    return () => clearInterval(id);
  }, [autoPlay]);

  const activePreset = MORPH_PRESETS[morphIdx];
  const ats = useMemo(() => computeAtsAnalysis(resume, jobDescription), [resume, jobDescription]);
  const readyAi = aiSlots.filter((s) => s.enabled && (s.provider === 'ollama' || s.apiKey.trim().length > 0)).length;

  const featureCards = [
    {
      layer: 'builder' as const,
      badge: 'Layer 01',
      title: 'Universal Resume & Cover Studio',
      desc: '8 ATS-safe templates, toggleable sections, canvas photo cropper, signature pad, cover page builder & 1-page auto-fit.',
      icon: <FileSpreadsheet className="h-5 w-5 text-teal-600" />,
      cta: 'Open Studio',
      accent: 'from-teal-500/10 to-emerald-500/5',
    },
    {
      layer: 'tailor' as const,
      badge: 'Layer 02',
      title: 'JD Matcher & Gap Advisor',
      desc: 'Sign in to paste job descriptions, get 5-axis ATS scores, missing keyword chips, section hints & grounded diff rewrites.',
      icon: <Target className="h-5 w-5 text-sky-600" />,
      cta: 'Match a JD',
      accent: 'from-sky-500/10 to-cyan-500/5',
    },
    {
      layer: 'jobs' as const,
      badge: 'Layer 03',
      title: 'India & Global Job Discovery',
      desc: 'Filter live full-time, contract, freelance & government jobs by region, city, experience level & posting date inside folioAI.',
      icon: <Radar className="h-5 w-5 text-emerald-600" />,
      cta: 'Explore Jobs',
      accent: 'from-emerald-500/10 to-teal-500/5',
    },
    {
      layer: 'guide' as const,
      badge: 'Layer 04',
      title: 'Personalized Career Guide',
      desc: 'Share your skills, goals & experience after sign-in to unlock role roadmaps and matching live openings with posting dates.',
      icon: <Compass className="h-5 w-5 text-amber-600" />,
      cta: 'Open Career Guide',
      accent: 'from-amber-500/10 to-orange-500/5',
    },
    {
      layer: 'ai-vault' as const,
      badge: 'Layer 05',
      title: 'Multi-AI Free-Tier Failover',
      desc: 'Chain Gemini, Groq, Cerebras, OpenRouter & Ollama keys. Automatic failover when rate limits or daily quotas expire.',
      icon: <KeyRound className="h-5 w-5 text-teal-700" />,
      cta: 'Configure AI Pool',
      accent: 'from-teal-500/10 to-sky-500/5',
    },
  ];

  return (
    <div className="relative space-y-10 pb-8 animate-layer-enter">
      {/* RenderCV-Inspired Editorial Glass Hero + Live Morphing Data-to-CV Showcase */}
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
            Write Once.{' '}
            <span className="animate-gradient-text bg-gradient-to-r from-[#0f766e] via-[#0369a1] to-emerald-600 bg-clip-text text-transparent">
              Render Any CV Style
            </span>{' '}
            &amp; Guide Your Next Role.
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Structured CV data morphs effortlessly across 8 ATS-safe templates, pairs with India &amp; international job discovery, personal career guidance, and multi-AI free-tier failover.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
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

            <MagneticButton
              type="button"
              strength={0.22}
              onClick={() => setActiveLayer('auth')}
              className="studio-btn btn-arrow-slide border border-slate-200 bg-white/60 px-5 py-3 text-sm font-semibold text-slate-700 backdrop-blur-md"
            >
              <LogIn className="h-4 w-4 text-teal-700" />
              <span>{currentUser ? `${currentUser.name}'s Vault` : 'Sign In / Verify Email'}</span>
            </MagneticButton>
          </div>
        </div>

        {/* RenderCV-Inspired Live Morphing Showcase */}
        <div className="relative mt-10">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-slate-200/80 bg-white/55 px-4 py-2 backdrop-blur-md">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 font-mono-tech text-[11px] font-bold uppercase text-slate-500">
                Live Design Morph:
              </span>
              {MORPH_PRESETS.map((p, idx) => (
                <button
                  key={p.theme}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setMorphIdx(idx);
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
                onClick={() => {
                  updateResume((d) => {
                    d.design.templateId = activePreset.theme;
                    d.design.accentColor = activePreset.accent;
                  });
                  setActiveLayer('builder');
                }}
                className="studio-btn btn-arrow-slide bg-teal-700 px-3 py-1 text-xs text-white"
              >
                Use This Theme <ArrowRight className="arrow-icon h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[0.92fr_auto_1.08fr]">
            {/* Left: Structured Schema Spec */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-700/70 bg-slate-950/92 p-5 font-mono-tech text-xs text-slate-200 shadow-lg backdrop-blur-md">
              <div>
                <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2 text-[11px] text-slate-400">
                  <span>folio_cv.yaml</span>
                  <span className="text-emerald-400">● live preview</span>
                </div>
                <pre className="overflow-x-auto leading-relaxed">
                  <code>
                    <span className="text-teal-400">cv:</span>
                    {'\n'}
                    {'  '}
                    <span className="text-sky-300">name:</span>{' '}
                    <span className="text-emerald-300">&quot;{activePreset.sampleName}&quot;</span>
                    {'\n'}
                    {'  '}
                    <span className="text-sky-300">headline:</span>{' '}
                    <span className="text-emerald-300">&quot;{activePreset.sampleRole}&quot;</span>
                    {'\n'}
                    {'  '}
                    <span className="text-sky-300">location:</span>{' '}
                    <span className="text-emerald-300">&quot;{activePreset.sampleCity}&quot;</span>
                    {'\n\n'}
                    <span className="text-teal-400">design:</span>
                    {'\n'}
                    <span className="block rounded bg-teal-500/20 px-1.5 py-0.5 text-amber-200 transition-all duration-300">
                      {'  '}theme: <span className="font-bold text-white">{activePreset.yamlName}</span>
                    </span>
                    <span className="block rounded bg-teal-500/15 px-1.5 py-0.5 text-amber-200 transition-all duration-300">
                      {'  '}accent_color: <span className="font-bold text-white">{activePreset.accent}</span>
                    </span>
                    <span className="block rounded bg-teal-500/15 px-1.5 py-0.5 text-amber-200 transition-all duration-300">
                      {'  '}typography: <span className="font-bold text-white">{activePreset.fontName}</span>
                    </span>
                    {'  '}
                    <span className="text-sky-300">page_size:</span>{' '}
                    <span className="text-emerald-300">{activePreset.pageSize}</span>
                    {'\n'}
                    {'  '}
                    <span className="text-sky-300">layout:</span>{' '}
                    <span className="text-emerald-300">{activePreset.twoColumn ? '2-column' : '1-column'}</span>
                  </code>
                </pre>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-[11px] text-slate-400">
                <span>ATS Score: {ats.overallScore}% ({ats.detectedTrack})</span>
                <span>{readyAi > 0 ? `${readyAi} AI Keys Ready` : 'Offline Rules Active'}</span>
              </div>
            </div>

            {/* Center Connector */}
            <div className="flex items-center justify-center">
              <div className="animate-float-slow flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1.5 text-[11px] font-bold text-teal-800 shadow-xs">
                <span>renders</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Right: Live Morphing Typeset Paper Sheet (always crisp light paper inside) */}
            <div className="relative rounded-2xl border border-slate-200/80 bg-white/45 p-4 backdrop-blur-md">
              <div
                key={activePreset.theme}
                className={`animate-modal-enter rounded-xl bg-white p-5 text-slate-900 shadow-md transition-all duration-500 ${activePreset.fontClass} ${
                  activePreset.bordered ? 'border-2 border-slate-900' : 'border border-slate-200'
                }`}
              >
                <div className="border-b-2 pb-2.5 transition-colors duration-500" style={{ borderColor: activePreset.accent }}>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-extrabold transition-colors duration-500" style={{ color: activePreset.accent }}>
                      {activePreset.sampleName}
                    </h3>
                    <span className="font-mono-tech text-[10px] font-semibold uppercase text-slate-400">
                      {activePreset.label}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-700">{activePreset.sampleRole}</div>
                  <div className="mt-1 text-[10px] text-slate-500">{activePreset.sampleCity}</div>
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
                        <span>{activePreset.sampleRole}</span>
                        <span className="font-normal text-slate-500">Present</span>
                      </div>
                      <div className="text-[10px] text-slate-600">{activePreset.sampleCompany}</div>
                      <p className="mt-0.5 text-[10px] text-slate-500">
                        • Led high-impact initiatives and delivered measurable outcomes across cross-functional teams.
                      </p>
                    </div>
                  </div>

                  <div className={activePreset.twoColumn ? 'border-l border-slate-200 pl-3 space-y-2' : 'space-y-2'}>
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
              <Cpu className="h-4 w-4 text-sky-600" /> Free-tier AI auto-failover
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-emerald-600" /> India &amp; Global Career Guidance
            </span>
          </div>
        </div>
      </section>

      {/* Quick-Start Career Track Presets */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Quick-Start by Career Track</h2>
            <p className="text-xs text-slate-500">Pick a layout blueprint to open Studio with clean placeholder fields (XXX / 000).</p>
          </div>
          <button
            type="button"
            onClick={() => {
              updateResume((d) => {
                d.coverLetter.enabled = true;
              });
              setActiveLayer('builder');
            }}
            className="studio-btn btn-arrow-slide border border-teal-200 bg-teal-50 px-3.5 py-1.5 text-xs font-bold text-teal-800"
          >
            <Zap className="h-3.5 w-3.5" /> Build With Cover Letter Page <ArrowRight className="arrow-icon h-3.5 w-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {RESUME_PRESETS.map((preset, idx) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                loadPreset(preset.id);
                setActiveLayer('builder');
              }}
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

      {/* 5-Layer Platform Showcase */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">folioAI Platform Layers</h2>
          <p className="text-xs text-slate-500">Every saved CV, saved job, and career roadmap stays synced to your account.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-5">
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
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.desc}</p>
              </div>

              <MagneticButton
                type="button"
                strength={0.2}
                onClick={() => setActiveLayer(card.layer)}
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
            onClick={() => setActiveLayer('builder')}
            className="text-xs font-semibold text-teal-700 hover:underline"
          >
            Customize in Studio →
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-8">
          {TEMPLATE_CATALOG.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => {
                updateResume((d) => {
                  d.design.templateId = tpl.id;
                  d.design.accentColor = tpl.defaultAccent;
                  d.design.fontFamily = tpl.defaultFont;
                });
                setActiveLayer('builder');
              }}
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
