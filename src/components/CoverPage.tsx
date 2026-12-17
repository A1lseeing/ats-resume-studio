import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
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
}

const MORPH_PRESETS: ShowcasePreset[] = [
  {
    theme: 'rendercv-academic',
    yamlName: 'academic_classic',
    label: 'Academic / RenderCV',
    accent: '#004f90',
    fontClass: 'font-serif',
    fontName: 'Source Serif 4',
    twoColumn: false,
    bordered: false,
    pageSize: 'us-letter',
  },
  {
    theme: 'swiss-precision',
    yamlName: 'swiss_precision',
    label: 'Swiss Precision',
    accent: '#4f46e5',
    fontClass: 'font-sans',
    fontName: 'IBM Plex Sans',
    twoColumn: false,
    bordered: false,
    pageSize: 'A4',
  },
  {
    theme: 'modern-executive',
    yamlName: 'modern_executive',
    label: 'Modern Executive',
    accent: '#0f766e',
    fontClass: 'font-sans',
    fontName: 'Inter 2-Column',
    twoColumn: true,
    bordered: false,
    pageSize: 'A4',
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
    }, 2800);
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
      icon: <FileSpreadsheet className="h-5 w-5 text-indigo-600" />,
      cta: 'Open Studio',
      accent: 'from-indigo-500/10 to-blue-500/5 border-indigo-200/80',
    },
    {
      layer: 'tailor' as const,
      badge: 'Layer 02',
      title: 'JD Matcher & Gap Advisor',
      desc: 'Paste any job description for an instant 5-axis ATS score, missing keyword chips, section hints & grounded diff rewrites.',
      icon: <Target className="h-5 w-5 text-emerald-600" />,
      cta: 'Match a JD',
      accent: 'from-emerald-500/10 to-teal-500/5 border-emerald-200/80',
    },
    {
      layer: 'jobs' as const,
      badge: 'Layer 03',
      title: 'In-App Job Discovery Hub',
      desc: 'Fetch live full-time, contract, freelance & government jobs inside the app, filter by domain/ATS match & track status.',
      icon: <Radar className="h-5 w-5 text-sky-600" />,
      cta: 'Explore Jobs',
      accent: 'from-sky-500/10 to-cyan-500/5 border-sky-200/80',
    },
    {
      layer: 'ai-vault' as const,
      badge: 'Layer 04',
      title: 'Multi-AI Free-Tier Failover',
      desc: 'Chain Gemini, Groq, Cerebras, OpenRouter & Ollama keys. Automatic failover when rate limits or daily quotas expire.',
      icon: <KeyRound className="h-5 w-5 text-amber-600" />,
      cta: 'Configure AI Pool',
      accent: 'from-amber-500/10 to-orange-500/5 border-amber-200/80',
    },
  ];

  return (
    <div className="relative space-y-10 pb-8 animate-layer-enter">
      {/* RenderCV-Inspired Editorial Glass Hero + Live Morphing Data-to-CV Showcase */}
      <section className="studio-card relative overflow-hidden rounded-3xl px-6 py-9 sm:px-10 sm:py-12">
        <div
          aria-hidden="true"
          className="animate-ambient-1 pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-[#004f90]/18 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="animate-ambient-2 pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-indigo-500/18 blur-3xl"
        />

        {/* Centered Editorial Header (Inspired by RenderCV's clean precision) */}
        <div className="relative mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/80 bg-white/65 px-3.5 py-1 text-xs font-semibold text-slate-700 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-75" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            Focus on your career story — typography, ATS matching &amp; job tailoring happen automatically
          </div>

          <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.12]">
            Write Once.{' '}
            <span className="animate-gradient-text bg-gradient-to-r from-[#004f90] via-indigo-600 to-emerald-600 bg-clip-text text-transparent">
              Render Any CV Style
            </span>{' '}
            &amp; Match Live Jobs.
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-slate-600 sm:text-base">
            Inspired by typeset precision: structured resume data morphs instantaneously across 8 ATS-safe templates, pairs with live job discovery, and uses your free-tier AI keys with automatic failover.
          </p>

          {/* Primary Magnetic Animated Action Buttons */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <MagneticButton
              type="button"
              strength={0.22}
              onClick={() => setActiveLayer('builder')}
              className="studio-btn btn-sheen btn-arrow-slide bg-gradient-to-r from-[#004f90] to-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/20"
            >
              <Sparkles className="h-4 w-4" />
              <span>Open Resume Studio</span>
              <ArrowRight className="arrow-icon h-4 w-4" />
            </MagneticButton>

            <MagneticButton
              type="button"
              strength={0.22}
              onClick={() => setActiveLayer('tailor')}
              className="studio-btn btn-arrow-slide border border-white/85 bg-white/70 px-5 py-3 text-sm font-semibold text-slate-800 backdrop-blur-md hover:bg-white/95"
            >
              <Target className="h-4 w-4 text-indigo-600" />
              <span>Paste Job Description</span>
            </MagneticButton>

            <MagneticButton
              type="button"
              strength={0.22}
              onClick={() => setActiveLayer('auth')}
              className="studio-btn btn-arrow-slide border border-white/85 bg-white/55 px-5 py-3 text-sm font-semibold text-slate-700 backdrop-blur-md hover:bg-white/90"
            >
              <LogIn className="h-4 w-4 text-[#004f90]" />
              <span>{currentUser ? `${currentUser.name}'s Vault` : 'Sign In / Save CVs'}</span>
            </MagneticButton>
          </div>
        </div>

        {/* RenderCV-Inspired Animated "Structured Data -> Typeset Resume" Showcase */}
        <div className="relative mt-10">
          {/* Interactive Theme Morph Controls */}
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/80 bg-white/55 px-4 py-2 backdrop-blur-md">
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
                    morphIdx === idx
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:bg-slate-100'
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
                className="studio-btn btn-arrow-slide bg-indigo-600 px-3 py-1 text-xs text-white"
              >
                Use This Theme <ArrowRight className="arrow-icon h-3 w-3" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 items-stretch gap-5 lg:grid-cols-[0.92fr_auto_1.08fr]">
            {/* Left: Translucent Dark Glass Structured Spec */}
            <div className="flex flex-col justify-between rounded-2xl border border-slate-700/70 bg-slate-950/90 p-5 font-mono-tech text-xs text-slate-200 shadow-lg backdrop-blur-md">
              <div>
                <div className="mb-3 flex items-center justify-between border-b border-slate-800 pb-2 text-[11px] text-slate-400">
                  <span>cv_config.yaml</span>
                  <span className="text-emerald-400">● schema valid</span>
                </div>
                <pre className="overflow-x-auto leading-relaxed">
                  <code>
                    <span className="text-sky-400">cv:</span>
                    {'\n'}
                    {'  '}
                    <span className="text-indigo-300">name:</span>{' '}
                    <span className="text-emerald-300">&quot;{resume.personal.fullName}&quot;</span>
                    {'\n'}
                    {'  '}
                    <span className="text-indigo-300">headline:</span>{' '}
                    <span className="text-emerald-300">&quot;{resume.personal.targetRole.slice(0, 34)}&quot;</span>
                    {'\n'}
                    {'  '}
                    <span className="text-indigo-300">location:</span>{' '}
                    <span className="text-emerald-300">&quot;{resume.personal.location.split('(')[0].trim()}&quot;</span>
                    {'\n\n'}
                    <span className="text-sky-400">design:</span>
                    {'\n'}
                    <span className="block rounded bg-indigo-500/20 px-1.5 py-0.5 text-amber-200 transition-all duration-300">
                      {'  '}theme: <span className="font-bold text-white">{activePreset.yamlName}</span>
                    </span>
                    <span className="block rounded bg-indigo-500/15 px-1.5 py-0.5 text-amber-200 transition-all duration-300">
                      {'  '}accent_color: <span className="font-bold text-white">{activePreset.accent}</span>
                    </span>
                    <span className="block rounded bg-indigo-500/15 px-1.5 py-0.5 text-amber-200 transition-all duration-300">
                      {'  '}typography: <span className="font-bold text-white">{activePreset.fontName}</span>
                    </span>
                    {'  '}
                    <span className="text-indigo-300">page_size:</span>{' '}
                    <span className="text-emerald-300">{activePreset.pageSize}</span>
                    {'\n'}
                    {'  '}
                    <span className="text-indigo-300">layout:</span>{' '}
                    <span className="text-emerald-300">{activePreset.twoColumn ? '2-column' : '1-column'}</span>
                  </code>
                </pre>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-800 pt-3 text-[11px] text-slate-400">
                <span>ATS Score: {ats.overallScore}% ({ats.detectedTrack})</span>
                <span>{readyAi > 0 ? `${readyAi} AI Keys Ready` : 'Offline Rules Active'}</span>
              </div>
            </div>

            {/* Center Animated Connector */}
            <div className="flex items-center justify-center">
              <div className="animate-float-slow flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-[11px] font-bold text-indigo-700 shadow-xs">
                <span>renders</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </div>
            </div>

            {/* Right: Live Morphing Typeset Resume Preview on Frosted Glass Frame */}
            <div className="relative rounded-2xl border border-white/80 bg-white/45 p-4 backdrop-blur-md">
              <div
                key={activePreset.theme}
                className={`animate-modal-enter rounded-xl bg-white p-5 shadow-md transition-all duration-500 ${activePreset.fontClass} ${
                  activePreset.bordered ? 'border-2 border-slate-900' : 'border border-slate-200'
                }`}
              >
                <div className="border-b-2 pb-2.5 transition-colors duration-500" style={{ borderColor: activePreset.accent }}>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-extrabold transition-colors duration-500" style={{ color: activePreset.accent }}>
                      {resume.personal.fullName}
                    </h3>
                    <span className="font-mono-tech text-[10px] font-semibold uppercase text-slate-400">
                      {activePreset.label}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-slate-700">{resume.personal.targetRole}</div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    {resume.personal.email} • {resume.personal.phone} • {resume.personal.location}
                  </div>
                </div>

                <div className={`mt-3 gap-4 ${activePreset.twoColumn ? 'grid grid-cols-[1.4fr_1fr]' : 'space-y-3'}`}>
                  <div className="space-y-2.5">
                    <div>
                      <div
                        className="border-b text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: activePreset.accent, borderColor: `${activePreset.accent}44` }}
                      >
                        Experience
                      </div>
                      {resume.experience.slice(0, 2).map((exp) => (
                        <div key={exp.id} className="mt-1.5 text-[11px]">
                          <div className="flex justify-between font-bold text-slate-900">
                            <span>{exp.role}</span>
                            <span className="font-normal text-slate-500">{exp.startDate}</span>
                          </div>
                          <div className="text-[10px] text-slate-600">{exp.company}</div>
                          <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-500">• {exp.bullets[0]}</p>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className={activePreset.twoColumn ? 'border-l border-slate-200 pl-3 space-y-2' : 'space-y-2'}>
                    <div>
                      <div
                        className="border-b text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: activePreset.accent, borderColor: `${activePreset.accent}44` }}
                      >
                        Skills &amp; Stack
                      </div>
                      <div className="mt-1.5 flex flex-wrap gap-1">
                        {resume.skills
                          .flatMap((s) => s.items)
                          .slice(0, 8)
                          .map((sk, idx) => (
                            <span
                              key={idx}
                              className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                              style={{
                                backgroundColor: `${activePreset.accent}12`,
                                color: activePreset.accent,
                              }}
                            >
                              {sk}
                            </span>
                          ))}
                      </div>
                    </div>

                    <div>
                      <div
                        className="border-b text-[10px] font-bold uppercase tracking-wider"
                        style={{ color: activePreset.accent, borderColor: `${activePreset.accent}44` }}
                      >
                        Education
                      </div>
                      <div className="mt-1 text-[10px] text-slate-700">
                        <strong>{resume.education[0]?.degree}</strong> — {resume.education[0]?.institution}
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
              <ShieldCheck className="h-4 w-4 text-[#004f90]" /> User Login &amp; Multi-CV Vault
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Cpu className="h-4 w-4 text-indigo-600" /> Free-tier AI auto-failover
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileCheck2 className="h-4 w-4 text-sky-600" /> In-App Live Job Discovery
            </span>
          </div>
        </div>
      </section>

      {/* Quick-Start Career Track Presets */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Quick-Start by Career Track</h2>
            <p className="text-xs text-slate-500">Pick a blueprint to preload sections, tone, and matching template.</p>
          </div>
          <button
            type="button"
            onClick={() => {
              updateResume((d) => {
                d.coverLetter.enabled = true;
              });
              setActiveLayer('builder');
            }}
            className="studio-btn btn-arrow-slide border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100"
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
                  <ArrowRight className="h-3.5 w-3.5 text-slate-400 transition-transform duration-200 group-hover:translate-x-1 group-hover:text-indigo-600" />
                </div>
                <div className="mt-2.5 text-sm font-bold text-slate-900">{preset.name}</div>
                <div className="mt-1 text-xs text-slate-500">{preset.subtitle}</div>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 4-Layer Platform Interactive Showcase */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">4-Layer Career Platform</h2>
          <p className="text-xs text-slate-500">Every layer stays synced with your logged-in account vault.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {featureCards.map((card, idx) => (
            <MagneticGlassCard
              key={card.layer}
              tiltStrength={3.5}
              style={{ animationDelay: `${idx * 80}ms` }}
              className={`animate-stagger flex flex-col justify-between bg-gradient-to-br ${card.accent} p-5`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/80 bg-white/80 shadow-xs backdrop-blur-xs">
                    {card.icon}
                  </div>
                  <span className="font-mono-tech rounded-full border border-white/80 bg-white/75 px-2.5 py-0.5 text-[10px] font-bold text-slate-600">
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
                className="studio-btn btn-arrow-slide mt-5 w-full border border-white/80 bg-white/75 px-3.5 py-2 text-xs font-bold text-slate-800 backdrop-blur-xs hover:bg-white hover:text-indigo-700"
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
            <Layers className="h-4 w-4 text-indigo-600" />
            <h2 className="text-sm font-bold text-slate-900">8 Included ATS &amp; Industry Templates</h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveLayer('builder')}
            className="text-xs font-semibold text-indigo-600 hover:underline"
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
              className="studio-btn flex-col items-start border border-slate-200 bg-slate-50/70 p-2.5 text-left hover:border-indigo-300 hover:bg-white"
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
