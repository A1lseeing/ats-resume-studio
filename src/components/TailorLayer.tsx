import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Lock,
  Plus,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { generateTailoringProposals } from '../lib/aiTailor';
import { computeAtsAnalysis } from '../lib/atsEngine';
import { useAppStore } from '../store/useAppStore';
import { MagneticButton, MagneticGlassCard } from './Magnetic';

export const TailorLayer: React.FC = () => {
  const {
    currentUser,
    resume,
    updateResume,
    jobDescription,
    setJobDescription,
    suggestions,
    setSuggestions,
    acceptSuggestion,
    rejectSuggestion,
    acceptAllGrounded,
    aiSlots,
    updateAISlot,
    pushTelemetry,
    setActiveLayer,
  } = useAppStore();

  const [loading, setLoading] = useState(false);
  const [lastRunMeta, setLastRunMeta] = useState<{
    provider: string;
    model: string;
    attempts: number;
    fallbackUsed: boolean;
  } | null>(null);

  const analysis = useMemo(() => computeAtsAnalysis(resume, jobDescription), [resume, jobDescription]);

  // Require login before users can tailor their CV
  if (!currentUser) {
    return (
      <div className="mx-auto max-w-2xl py-8 animate-layer-enter">
        <MagneticGlassCard tiltStrength={3} glowColor="rgba(79, 70, 229, 0.16)" className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/80 bg-indigo-500/15 text-indigo-700">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Sign In Required to Tailor Your CV</h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600">
            Create a verified folioAI account or sign in to paste job descriptions, run ATS keyword gap analysis, and apply tailored resume suggestions to your saved CVs.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <MagneticButton
              type="button"
              onClick={() => setActiveLayer('auth')}
              className="studio-btn btn-sheen btn-arrow-slide bg-gradient-to-r from-[#004f90] to-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-md"
            >
              <span>Sign In / Create Account</span>
              <ArrowRight className="arrow-icon h-4 w-4" />
            </MagneticButton>
            <MagneticButton
              type="button"
              onClick={() => setActiveLayer('builder')}
              className="studio-btn border border-white/85 bg-white/70 px-4 py-2.5 text-xs text-slate-700"
            >
              Back to Studio Preview
            </MagneticButton>
          </div>
        </MagneticGlassCard>
      </div>
    );
  }

  const handleRunTailoring = async () => {
    if (!jobDescription.trim()) return;
    setLoading(true);
    try {
      const res = await generateTailoringProposals({
        resume,
        jdText: jobDescription,
        slots: aiSlots,
        onSlotUpdate: updateAISlot,
      });
      setSuggestions(res.data);
      pushTelemetry(res.telemetry);
      setLastRunMeta({
        provider: res.usedSlotLabel,
        model: res.usedModel,
        attempts: res.attempts,
        fallbackUsed: res.fallbackUsed,
      });
    } finally {
      setLoading(false);
    }
  };

  const applyRecommendedOption = (opt: (typeof analysis.recommendedOptions)[number]) => {
    updateResume((draft) => {
      if (opt.actionType === 'enable_section' && opt.sectionKey) {
        const s = draft.sectionOrder.find((x) => x.id === opt.sectionKey);
        if (s) s.visible = true;
      }
      if (opt.actionType === 'switch_template' && opt.templateId) {
        draft.design.templateId = opt.templateId;
      }
    });
  };

  const addMissingKeywordToSkills = (kw: string) => {
    updateResume((draft) => {
      if (draft.skills.length === 0) {
        draft.skills.push({ id: `sk-${Date.now()}`, category: 'Core Skills', items: [kw] });
      } else {
        const exists = draft.skills.some((g) => g.items.some((i) => i.toLowerCase() === kw.toLowerCase()));
        if (!exists) draft.skills[0].items.push(kw);
      }
    });
  };

  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference - (analysis.overallScore / 100) * circumference;
  const scoreColor =
    analysis.overallScore >= 75 ? '#059669' : analysis.overallScore >= 50 ? '#d97706' : '#dc2626';

  return (
    <div className="space-y-5 animate-layer-enter">
      {/* Header Banner */}
      <div className="studio-card flex flex-wrap items-center justify-between gap-3 p-5">
        <div>
          <h2 className="text-lg font-bold tracking-tight text-slate-900">
            folioAI — Job Description Matcher &amp; Tailoring
          </h2>
          <p className="text-xs text-slate-600">
            Paste any job description below to score ATS alignment, inspect missing keywords, and generate grounded resume edits.
          </p>
        </div>
        {jobDescription.trim() && (
          <button
            type="button"
            onClick={() => setJobDescription('')}
            className="studio-btn border border-white/80 bg-white/70 px-3 py-1.5 text-xs text-slate-700"
          >
            Clear JD
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Left: Paste JD + Animated ATS Score Ring */}
        <div className="space-y-4">
          <div className="studio-card p-5">
            <div className="mb-2.5 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <ClipboardPaste className="h-4 w-4 text-indigo-600" /> Paste Target Job Description
              </label>
              <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                Detected Track: {analysis.detectedTrack}
              </span>
            </div>
            <textarea
              rows={9}
              className="studio-input font-mono-tech text-xs leading-relaxed"
              placeholder="Paste the full job description from a listing or from the Jobs tab..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />

            <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2">
              <MagneticButton
                type="button"
                disabled={loading || !jobDescription.trim()}
                onClick={handleRunTailoring}
                className="studio-btn btn-sheen bg-indigo-600 px-4 py-2.5 text-xs text-white shadow-sm hover:bg-indigo-700"
              >
                <Wand2 className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                {loading ? 'Analyzing & Tailoring...' : 'Generate Tailored Suggestions'}
              </MagneticButton>

              <button
                type="button"
                onClick={() => setActiveLayer('builder')}
                className="studio-btn btn-arrow-slide border border-white/85 bg-white/70 px-3.5 py-2 text-xs text-slate-700 hover:bg-white"
              >
                Preview Updated Resume <ArrowRight className="arrow-icon h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Animated ATS Score Ring & 5-Axis Bars */}
          <div className="studio-card p-5">
            <div className="mb-4 flex items-center justify-between gap-4 border-b border-slate-200/70 pb-4">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Real-Time ATS Compatibility Score</h3>
                <p className="text-xs text-slate-500">
                  Evaluated deterministically in-browser across 5 weighted signals.
                </p>
              </div>
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center">
                <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r={radius} stroke="#e2e8f0" strokeWidth="7" fill="none" />
                  <circle
                    cx="40"
                    cy="40"
                    r={radius}
                    stroke={scoreColor}
                    strokeWidth="7"
                    strokeLinecap="round"
                    fill="none"
                    strokeDasharray={circumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: 'stroke-dashoffset 0.55s cubic-bezier(0.16, 1, 0.3, 1), stroke 0.3s ease' }}
                  />
                </svg>
                <span className="font-mono-tech absolute text-base font-extrabold text-slate-900">
                  {analysis.overallScore}%
                </span>
              </div>
            </div>

            <div className="space-y-2.5">
              {(
                [
                  ['Keyword Match (40%)', analysis.breakdown.keywordMatch],
                  ['Skills Coverage (20%)', analysis.breakdown.skillsCoverage],
                  ['Title Alignment (15%)', analysis.breakdown.titleMatch],
                  ['Section Completeness (15%)', analysis.breakdown.sectionCompleteness],
                  ['Date Consistency (10%)', analysis.breakdown.dateConsistency],
                ] as Array<[string, number]>
              ).map(([label, score]) => (
                <div key={label}>
                  <div className="mb-1 flex justify-between text-xs font-medium text-slate-700">
                    <span>{label}</span>
                    <span className="font-mono-tech font-bold">{score}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/70">
                    <div
                      className="h-full rounded-full bg-indigo-600 transition-all duration-500"
                      style={{ width: `${score}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-5 space-y-3 border-t border-slate-200/70 pt-4">
              <div>
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-emerald-700">
                  Matched Keywords ({analysis.matchedKeywords.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800 ring-1 ring-emerald-200"
                    >
                      ✓ {kw}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  Missing Keywords — Click to add if applicable ({analysis.missingKeywords.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {analysis.missingKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => addMissingKeywordToSkills(kw)}
                      className="studio-btn rounded-full border border-amber-300 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900 hover:bg-amber-100"
                    >
                      <Plus className="h-2.5 w-2.5" />
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Recommended Options + Diff Proposals */}
        <div className="space-y-4">
          <div className="studio-card p-5">
            <h3 className="mb-3 border-b border-slate-200/70 pb-2 text-sm font-bold text-slate-900">
              Recommended Resume Options for This JD
            </h3>
            {analysis.recommendedOptions.length === 0 ? (
              <p className="text-xs text-slate-500">
                Paste a job description to see recommended sections and layout options.
              </p>
            ) : (
              <div className="space-y-2.5">
                {analysis.recommendedOptions.map((opt) => (
                  <div key={opt.id} className="studio-panel flex items-center justify-between gap-3 p-3">
                    <div>
                      <div className="text-xs font-bold text-slate-900">{opt.label}</div>
                      <div className="text-[11px] text-slate-500">{opt.reason}</div>
                    </div>
                    {opt.applied ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => applyRecommendedOption(opt)}
                        className="studio-btn shrink-0 bg-slate-900 px-3 py-1.5 text-[11px] text-white hover:bg-slate-800"
                      >
                        Enable Option
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {analysis.writingAlerts.length > 0 && (
              <div className="mt-4 border-t border-slate-200/70 pt-3">
                <h4 className="mb-2 text-[11px] font-bold uppercase tracking-wider text-amber-700">
                  Writing Quality Diagnostics ({analysis.writingAlerts.length})
                </h4>
                <div className="space-y-1.5">
                  {analysis.writingAlerts.map((w) => (
                    <div key={w.id} className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-1.5 text-[11px] text-amber-950">
                      <strong>{w.location}:</strong> {w.message}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="studio-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-2.5">
              <div>
                <h3 className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                  <Sparkles className="h-4 w-4 text-indigo-600" /> AI Diff Tailoring Proposals
                </h3>
                {lastRunMeta && (
                  <div className="mt-0.5 font-mono-tech text-[10px] text-slate-500">
                    Served by <strong>{lastRunMeta.provider}</strong> ({lastRunMeta.model}) • Attempts: {lastRunMeta.attempts}
                    {lastRunMeta.fallbackUsed ? ' • FAILOVER ACTIVE' : ''}
                  </div>
                )}
              </div>
              {suggestions.some((s) => s.status === 'pending' && s.grounded) && (
                <button
                  type="button"
                  onClick={acceptAllGrounded}
                  className="studio-btn bg-emerald-600 px-3 py-1.5 text-[11px] text-white hover:bg-emerald-700"
                >
                  Accept All Grounded
                </button>
              )}
            </div>

            {suggestions.length === 0 ? (
              <div className="studio-panel p-6 text-center text-xs text-slate-500">
                Paste a job description and click <strong>&ldquo;Generate Tailored Suggestions&rdquo;</strong> to review targeted edits.
              </div>
            ) : (
              <div className="space-y-3">
                {suggestions.map((sug) => (
                  <div
                    key={sug.id}
                    className={`rounded-xl border p-3.5 transition-all ${
                      sug.status === 'accepted'
                        ? 'border-emerald-200 bg-emerald-50/50'
                        : sug.status === 'rejected'
                          ? 'border-slate-200 bg-slate-50/60 opacity-60'
                          : 'border-white/80 bg-white/75'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-bold text-slate-900">{sug.title}</div>
                        <div className="text-[11px] text-slate-500">{sug.reason}</div>
                      </div>
                      <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono-tech text-[10px] font-semibold text-slate-600">
                        {sug.kind}
                      </span>
                    </div>

                    {sug.warning && (
                      <div className="mt-2 flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-semibold text-amber-900">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {sug.warning}
                      </div>
                    )}

                    {sug.original && (
                      <div className="mt-2 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] text-rose-800 line-through">
                        {sug.original}
                      </div>
                    )}
                    <div className="mt-1.5 rounded-lg bg-emerald-50 px-2.5 py-1.5 text-[11px] font-medium text-emerald-900">
                      {sug.suggested}
                    </div>

                    {sug.status === 'pending' ? (
                      <div className="mt-2.5 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => rejectSuggestion(sug.id)}
                          className="studio-btn border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-600 hover:bg-slate-50"
                        >
                          <X className="h-3 w-3" /> Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => acceptSuggestion(sug.id)}
                          className="studio-btn bg-indigo-600 px-3 py-1 text-[11px] text-white hover:bg-indigo-700"
                        >
                          <Check className="h-3 w-3" /> Accept &amp; Apply
                        </button>
                      </div>
                    ) : (
                      <div className="mt-2 text-right font-mono-tech text-[10px] font-bold uppercase text-slate-500">
                        {sug.status}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
