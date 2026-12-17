import React, { useMemo } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileCheck2,
  FileSpreadsheet,
  KeyRound,
  Layers,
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

export const CoverPage: React.FC = () => {
  const { setActiveLayer, loadPreset, resume, jobDescription, aiSlots, updateResume } = useAppStore();

  const ats = useMemo(() => computeAtsAnalysis(resume, jobDescription), [resume, jobDescription]);
  const readyAi = aiSlots.filter((s) => s.enabled && (s.provider === 'ollama' || s.apiKey.trim().length > 0)).length;

  const featureCards = [
    {
      layer: 'builder' as const,
      badge: 'Layer 01',
      title: 'Universal Resume & Cover Studio',
      desc: '8 ATS-safe templates, toggleable & reorderable sections, passport photo cropper, signature pad, cover page builder & 1-page auto-fit.',
      icon: <FileSpreadsheet className="h-5 w-5 text-indigo-600" />,
      cta: 'Open Studio',
      accent: 'from-indigo-500/10 to-blue-500/5 border-indigo-200/80',
    },
    {
      layer: 'tailor' as const,
      badge: 'Layer 02',
      title: 'JD Matcher & Gap Advisor',
      desc: 'Paste any job description for an instant 5-axis ATS score, missing keyword chips, recommended sections, and grounded diff rewrites.',
      icon: <Target className="h-5 w-5 text-emerald-600" />,
      cta: 'Match a JD',
      accent: 'from-emerald-500/10 to-teal-500/5 border-emerald-200/80',
    },
    {
      layer: 'jobs' as const,
      badge: 'Layer 03',
      title: 'In-App Job Discovery Hub',
      desc: 'Fetch live full-time, contract, freelance & government jobs right inside the app, filter by domain/ATS fit, and track applications.',
      icon: <Radar className="h-5 w-5 text-sky-600" />,
      cta: 'Explore Jobs',
      accent: 'from-sky-500/10 to-cyan-500/5 border-sky-200/80',
    },
    {
      layer: 'ai-vault' as const,
      badge: 'Layer 04',
      title: 'Multi-AI Free-Tier Failover',
      desc: 'Chain Gemini, Groq, Cerebras, OpenRouter & Ollama keys. When one hits rate limits or quota, the next slot takes over automatically.',
      icon: <KeyRound className="h-5 w-5 text-amber-600" />,
      cta: 'Configure AI Pool',
      accent: 'from-amber-500/10 to-orange-500/5 border-amber-200/80',
    },
  ];

  return (
    <div className="relative space-y-10 pb-8 animate-layer-enter">
      {/* Hero Section with Subtle Animated Aura */}
      <section className="relative overflow-hidden rounded-3xl border border-slate-200/90 bg-white px-6 py-10 shadow-[0_20px_60px_-20px_rgba(15,23,42,0.12)] sm:px-10 sm:py-14">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-24 -top-24 h-80 w-80 rounded-full bg-indigo-500/10 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-24 -left-24 h-72 w-72 rounded-full bg-sky-500/10 blur-3xl"
        />

        <div className="relative grid grid-cols-1 items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left Hero Copy & CTAs */}
          <div className="space-y-6">
            <div className="inline-flex items-center gap-2 rounded-full border border-indigo-200 bg-indigo-50/80 px-3.5 py-1.5 text-xs font-semibold text-indigo-800">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-600" />
              </span>
              Zero-Server GitHub Studio • Works Offline or With Free-Tier AI
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-[1.1]">
              Build{' '}
              <span className="animate-gradient-text bg-gradient-to-r from-indigo-600 via-blue-600 to-emerald-600 bg-clip-text text-transparent">
                ATS-Winning CVs
              </span>{' '}
              &amp; Tailor to Live Jobs in Minutes.
            </h1>

            <p className="max-w-xl text-sm leading-relaxed text-slate-600 sm:text-base">
              A multi-layer career studio combining 8 industrial templates, a cover-page generator, deterministic ATS keyword scoring, in-app live job filtering, and automatic multi-AI key failover.
            </p>

            {/* Primary Animated Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setActiveLayer('builder')}
                className="studio-btn btn-sheen btn-arrow-slide bg-gradient-to-r from-indigo-600 to-blue-600 px-6 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/20"
              >
                <Sparkles className="h-4 w-4" />
                <span>Start Building Resume</span>
                <ArrowRight className="arrow-icon h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setActiveLayer('tailor')}
                className="studio-btn btn-arrow-slide border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-800 hover:border-indigo-300 hover:bg-indigo-50/40"
              >
                <Target className="h-4 w-4 text-indigo-600" />
                <span>Paste Job Description</span>
                <ArrowRight className="arrow-icon h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setActiveLayer('jobs')}
                className="studio-btn btn-arrow-slide border border-slate-200 bg-slate-50 px-5 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-100"
              >
                <Radar className="h-4 w-4 text-sky-600" />
                <span>Browse Live Jobs</span>
              </button>
            </div>

            {/* Trust & Capability Highlights */}
            <div className="flex flex-wrap gap-x-5 gap-y-2 pt-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" /> No account or backend required
              </span>
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-indigo-600" /> Keys stay in your browser
              </span>
              <span className="inline-flex items-center gap-1.5">
                <FileCheck2 className="h-4 w-4 text-sky-600" /> Print-ready A4 / US Letter PDF
              </span>
            </div>
          </div>

          {/* Right Floating Animated Preview Showcase */}
          <div className="relative mx-auto w-full max-w-md py-4">
            {/* Floating Satellite Badge 1: ATS Score */}
            <div className="animate-float-reverse absolute -right-2 top-0 z-20 rounded-2xl border border-emerald-200 bg-white/95 px-3.5 py-2 shadow-lg backdrop-blur-xs">
              <div className="flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-emerald-100 text-emerald-700 font-mono-tech text-xs font-extrabold">
                  {ats.overallScore}
                </span>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Live ATS Fit</div>
                  <div className="text-xs font-bold text-slate-800">{ats.detectedTrack} Track</div>
                </div>
              </div>
            </div>

            {/* Floating Satellite Badge 2: Multi-AI Failover */}
            <div className="animate-float-slow absolute -left-3 bottom-1 z-20 rounded-2xl border border-indigo-200 bg-slate-900 px-3.5 py-2 text-white shadow-xl">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-emerald-400" />
                <div>
                  <div className="text-[10px] font-semibold text-slate-400">AI Failover Chain</div>
                  <div className="font-mono-tech text-[11px] font-bold text-emerald-300">
                    {readyAi > 0 ? `${readyAi} Slots Armed` : 'Offline Rules Ready'}
                  </div>
                </div>
              </div>
            </div>

            {/* Main Floating Mini Resume Sheet */}
            <div className="animate-float-slow relative rounded-2xl border border-slate-200 bg-white p-5 shadow-[0_24px_48px_-12px_rgba(15,23,42,0.18)]">
              <div className="flex items-start justify-between border-b-2 border-indigo-600 pb-3">
                <div>
                  <div className="text-base font-extrabold text-slate-900">{resume.personal.fullName}</div>
                  <div className="text-xs font-semibold text-indigo-600">{resume.personal.targetRole}</div>
                  <div className="mt-1 text-[10px] text-slate-500">
                    {resume.personal.email} • {resume.personal.location}
                  </div>
                </div>
                <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-indigo-700">
                  {resume.design.pageFormat}
                </span>
              </div>

              <div className="mt-3 space-y-2.5 text-[11px] text-slate-600">
                <div>
                  <div className="font-bold uppercase tracking-wider text-slate-800">Summary</div>
                  <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug">{resume.summary}</p>
                </div>

                <div>
                  <div className="font-bold uppercase tracking-wider text-slate-800">Experience</div>
                  {resume.experience.slice(0, 2).map((exp) => (
                    <div key={exp.id} className="mt-1 flex justify-between text-[11px]">
                      <span className="font-semibold text-slate-800">
                        {exp.role} — {exp.company}
                      </span>
                      <span className="text-slate-400">{exp.startDate}</span>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="font-bold uppercase tracking-wider text-slate-800">Core Skills</div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {resume.skills
                      .flatMap((s) => s.items)
                      .slice(0, 7)
                      .map((item, idx) => (
                        <span
                          key={idx}
                          className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700"
                        >
                          {item}
                        </span>
                      ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Quick-Start Career Track Presets */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">Quick-Start by Career Track</h2>
            <p className="text-xs text-slate-500">Pick a starting blueprint to preload sections, tone, and matching template.</p>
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
          <h2 className="text-base font-bold text-slate-900">4-Layer Industrial Platform</h2>
          <p className="text-xs text-slate-500">Jump into any layer below — your resume data stays synced across every tool.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-4">
          {featureCards.map((card, idx) => (
            <div
              key={card.layer}
              style={{ animationDelay: `${idx * 80}ms` }}
              className={`studio-card studio-card-hover animate-stagger flex flex-col justify-between bg-gradient-to-br ${card.accent} p-5`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white shadow-xs ring-1 ring-slate-200/70">
                    {card.icon}
                  </div>
                  <span className="font-mono-tech rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                    {card.badge}
                  </span>
                </div>
                <h3 className="mt-4 text-sm font-bold text-slate-900">{card.title}</h3>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{card.desc}</p>
              </div>

              <button
                type="button"
                onClick={() => setActiveLayer(card.layer)}
                className="studio-btn btn-arrow-slide mt-5 w-full border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-indigo-300 hover:text-indigo-700"
              >
                <span>{card.cta}</span>
                <ArrowRight className="arrow-icon h-3.5 w-3.5" />
              </button>
            </div>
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
