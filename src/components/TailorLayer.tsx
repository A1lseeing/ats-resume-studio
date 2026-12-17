import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  CheckCircle2,
  ClipboardPaste,
  Plus,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { generateTailoringProposals } from '../lib/aiTailor';
import { computeAtsAnalysis } from '../lib/atsEngine';
import { useAppStore } from '../store/useAppStore';

const SAMPLE_JDS = [
  {
    label: 'Senior Full-Stack (Tech)',
    text: `Senior Full-Stack Engineer (React, TypeScript, Cloud)
We need a Senior Full-Stack Engineer to design scalable React, Next.js, TypeScript, and Python/Node.js services on AWS and Kubernetes.
Requirements:
- 5+ years experience with TypeScript, PostgreSQL, Redis, Docker, and CI/CD (GitHub Actions).
- Experience with OpenTelemetry observability, Terraform, and microservices.
- Plus: AWS Certified Solutions Architect, public GitHub/portfolio projects.`,
  },
  {
    label: 'Government Program Analyst (Public Sector)',
    text: `Senior Program Operations & Policy Analyst (GS-13 / Public Sector)
Federal/Public Directorate seeks an experienced Operations & Procurement Analyst.
Requirements:
- Experience in RFP tender audits, statutory compliance, budgeting, and multi-agency stakeholder management.
- Public Trust or Security Clearance eligibility required.
- Include pay grade/scale, hours per week, certifications, and signed declaration.`,
  },
  {
    label: 'Freelance Fractional Engineer (Contract)',
    text: `Fractional Principal Product Engineer (Contract / 1099 / Remote)
Looking for an independent consultant / contractor (25-30 hrs/week) to rescue our React + FastAPI SaaS platform.
Requirements:
- Proven portfolio of shipped B2B SaaS MVPs, Stripe/API integrations, and AWS cost optimization.
- Clear availability, hourly/retainer readiness, and live case studies.`,
  },
];

export const TailorLayer: React.FC = () => {
  const {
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

  return (
    <div className="space-y-5">
      {/* Header Banner */}
      <div className="swiss-card flex flex-wrap items-center justify-between gap-3 bg-[#f7f7f2] p-4">
        <div>
          <h2 className="text-base font-extrabold uppercase tracking-tight">
            Layer 2: Job Description Matcher, Gap Suggestions &amp; AI Tailoring
          </h2>
          <p className="text-xs text-neutral-600">
            Paste any Job Description. Deterministic ATS scoring runs locally at zero cost; AI diff proposals route through your Multi-AI Failover Pool.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {SAMPLE_JDS.map((s) => (
            <button
              key={s.label}
              type="button"
              onClick={() => setJobDescription(s.text)}
              className="swiss-btn bg-white px-2.5 py-1 text-xs font-bold"
            >
              Load: {s.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_1fr]">
        {/* Left: Paste JD + Deterministic ATS Score + Recommended Options */}
        <div className="space-y-4">
          <div className="swiss-card p-4">
            <div className="mb-2 flex items-center justify-between">
              <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                <ClipboardPaste className="h-4 w-4" /> Paste Target Job Description
              </label>
              <span className="font-mono-tech border border-black bg-[#fff085] px-2 py-0.5 text-[11px] font-bold">
                TRACK: {analysis.detectedTrack.toUpperCase()}
              </span>
            </div>
            <textarea
              rows={9}
              className="swiss-input font-mono-tech text-xs"
              placeholder="Paste full job description from LinkedIn, Indeed, Upwork, USAJOBS, or any employer..."
              value={jobDescription}
              onChange={(e) => setJobDescription(e.target.value)}
            />

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <button
                type="button"
                disabled={loading || !jobDescription.trim()}
                onClick={handleRunTailoring}
                className="swiss-btn flex items-center gap-2 bg-blue-700 px-4 py-2 text-xs font-extrabold uppercase text-white"
              >
                <Wand2 className="h-4 w-4" />
                {loading ? 'Tailoring via AI Failover Pool...' : 'Generate Tailored Resume Suggestions'}
              </button>

              <button
                type="button"
                onClick={() => setActiveLayer('builder')}
                className="swiss-btn flex items-center gap-1 bg-white px-3 py-2 text-xs font-bold"
              >
                Inspect Resume Preview <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          {/* Real-Time Zero-Cost ATS Score Card */}
          <div className="swiss-card p-4">
            <div className="mb-3 flex items-center justify-between border-b-2 border-black pb-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider">Deterministic ATS Match Score</h3>
              <div
                className={`font-mono-tech border-2 border-black px-3 py-1 text-lg font-black ${
                  analysis.overallScore >= 75
                    ? 'bg-emerald-200'
                    : analysis.overallScore >= 50
                      ? 'bg-[#fff085]'
                      : 'bg-red-200'
                }`}
              >
                {analysis.overallScore} / 100
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
              {(
                [
                  ['Keywords', analysis.breakdown.keywordMatch],
                  ['Skills', analysis.breakdown.skillsCoverage],
                  ['Title', analysis.breakdown.titleMatch],
                  ['Sections', analysis.breakdown.sectionCompleteness],
                  ['Dates', analysis.breakdown.dateConsistency],
                ] as Array<[string, number]>
              ).map(([label, score]) => (
                <div key={label} className="border border-black bg-[#f7f7f2] p-2 text-center">
                  <div className="font-mono-tech text-sm font-black">{score}%</div>
                  <div className="text-[11px] font-bold text-neutral-600">{label}</div>
                </div>
              ))}
            </div>

            {/* Matched vs Missing Keywords */}
            <div className="mt-4 space-y-2.5">
              <div>
                <div className="mb-1 text-[11px] font-bold uppercase text-emerald-800">
                  Matched Keywords ({analysis.matchedKeywords.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {analysis.matchedKeywords.map((kw) => (
                    <span
                      key={kw}
                      className="border border-emerald-900 bg-emerald-100 px-1.5 py-0.5 text-[11px] font-semibold text-emerald-950"
                    >
                      ✓ {kw}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="mb-1 text-[11px] font-bold uppercase text-red-800">
                  Missing Keywords — Click to add if applicable ({analysis.missingKeywords.length})
                </div>
                <div className="flex flex-wrap gap-1">
                  {analysis.missingKeywords.map((kw) => (
                    <button
                      key={kw}
                      type="button"
                      onClick={() => addMissingKeywordToSkills(kw)}
                      className="border border-black bg-[#fff085] px-1.5 py-0.5 text-[11px] font-bold hover:bg-amber-300"
                      title="Click to add to Skills"
                    >
                      <Plus className="mr-0.5 inline h-2.5 w-2.5" />
                      {kw}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Recommended Options + AI Diff Proposals */}
        <div className="space-y-4">
          {/* Suggested Sections & Options to Include */}
          <div className="swiss-card p-4">
            <h3 className="mb-2 border-b-2 border-black pb-1.5 text-xs font-extrabold uppercase tracking-wider">
              Recommended Resume Options for This JD
            </h3>
            {analysis.recommendedOptions.length === 0 ? (
              <p className="text-xs text-neutral-600">
                Your current sections and template already align well with the structure signals in this JD.
              </p>
            ) : (
              <div className="space-y-2">
                {analysis.recommendedOptions.map((opt) => (
                  <div
                    key={opt.id}
                    className="flex items-center justify-between gap-2 border border-black bg-[#f7f7f2] p-2.5"
                  >
                    <div>
                      <div className="text-xs font-bold">{opt.label}</div>
                      <div className="text-[11px] text-neutral-600">{opt.reason}</div>
                    </div>
                    {opt.applied ? (
                      <span className="font-mono-tech flex items-center gap-1 border border-emerald-900 bg-emerald-100 px-2 py-1 text-[11px] font-bold text-emerald-900">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Active
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() => applyRecommendedOption(opt)}
                        className="swiss-btn shrink-0 bg-black px-2.5 py-1 text-[11px] font-bold text-white"
                      >
                        Apply Option
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {/* Deterministic Writing Quality Alerts */}
            {analysis.writingAlerts.length > 0 && (
              <div className="mt-4 border-t border-black pt-3">
                <h4 className="mb-1.5 text-[11px] font-bold uppercase text-amber-800">
                  Writing Quality Diagnostics ({analysis.writingAlerts.length})
                </h4>
                <div className="space-y-1">
                  {analysis.writingAlerts.map((w) => (
                    <div key={w.id} className="border border-amber-800 bg-amber-50 px-2 py-1 text-[11px]">
                      <strong>{w.location}:</strong> {w.message}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* AI Tailoring Proposals Queue */}
          <div className="swiss-card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b-2 border-black pb-2">
              <div>
                <h3 className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
                  <Sparkles className="h-4 w-4 text-blue-700" /> AI Diff Tailoring Proposals
                </h3>
                {lastRunMeta && (
                  <div className="mt-0.5 font-mono-tech text-[10px] text-neutral-600">
                    Served by: <strong>{lastRunMeta.provider}</strong> ({lastRunMeta.model}) • Attempts: {lastRunMeta.attempts}
                    {lastRunMeta.fallbackUsed ? ' • FAILOVER ACTIVE' : ''}
                  </div>
                )}
              </div>
              {suggestions.some((s) => s.status === 'pending' && s.grounded) && (
                <button
                  type="button"
                  onClick={acceptAllGrounded}
                  className="swiss-btn bg-emerald-700 px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  Accept All Grounded
                </button>
              )}
            </div>

            {suggestions.length === 0 ? (
              <div className="border border-dashed border-black bg-[#f7f7f2] p-4 text-center text-xs text-neutral-600">
                Click <strong>&ldquo;Generate Tailored Resume Suggestions&rdquo;</strong> to get targeted diff proposals.
                Even without API keys, our deterministic fallback generates keyword &amp; cleanup proposals.
              </div>
            ) : (
              <div className="space-y-2.5">
                {suggestions.map((sug) => (
                  <div
                    key={sug.id}
                    className={`border-1.5 border-black p-3 ${
                      sug.status === 'accepted'
                        ? 'bg-emerald-50'
                        : sug.status === 'rejected'
                          ? 'bg-neutral-100 opacity-60'
                          : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-xs font-extrabold">{sug.title}</div>
                        <div className="text-[11px] text-neutral-600">{sug.reason}</div>
                      </div>
                      <span className="font-mono-tech border border-black bg-[#f7f7f2] px-1.5 py-0.5 text-[10px] font-bold">
                        {sug.kind}
                      </span>
                    </div>

                    {sug.warning && (
                      <div className="mt-1.5 flex items-center gap-1 border border-amber-800 bg-amber-100 px-2 py-1 text-[11px] font-bold text-amber-950">
                        <AlertTriangle className="h-3.5 w-3.5 shrink-0" /> {sug.warning}
                      </div>
                    )}

                    {sug.original && (
                      <div className="mt-2 bg-red-50 px-2 py-1 text-[11px] text-red-900 line-through">
                        {sug.original}
                      </div>
                    )}
                    <div className="mt-1 bg-emerald-50 px-2 py-1 text-[11px] font-medium text-emerald-950">
                      {sug.suggested}
                    </div>

                    {sug.status === 'pending' ? (
                      <div className="mt-2 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => rejectSuggestion(sug.id)}
                          className="swiss-btn flex items-center gap-1 bg-white px-2.5 py-1 text-[11px] font-bold"
                        >
                          <X className="h-3 w-3" /> Reject
                        </button>
                        <button
                          type="button"
                          onClick={() => acceptSuggestion(sug.id)}
                          className="swiss-btn flex items-center gap-1 bg-blue-700 px-2.5 py-1 text-[11px] font-bold text-white"
                        >
                          <Check className="h-3 w-3" /> Accept &amp; Apply
                        </button>
                      </div>
                    ) : (
                      <div className="mt-1.5 text-right font-mono-tech text-[10px] font-bold uppercase">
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
