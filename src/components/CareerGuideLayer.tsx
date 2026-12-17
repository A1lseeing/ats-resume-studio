import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  Building2,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  Globe2,
  Lightbulb,
  Lock,
  MapPin,
  Sparkles,
  Wand2,
  X,
} from 'lucide-react';
import { computeAtsAnalysis } from '../lib/atsEngine';
import { generateCareerGuidance, type CareerGuidanceResult, type CareerProfileInput } from '../lib/careerGuide';
import { fetchLiveOpportunities } from '../lib/jobRadar';
import { useAppStore } from '../store/useAppStore';
import type { ExperienceLevel, JobCategory, JobListing, JobRegion } from '../types/jobs';
import { MagneticButton, MagneticGlassCard } from './Magnetic';

export const CareerGuideLayer: React.FC = () => {
  const {
    currentUser,
    resume,
    aiSlots,
    updateAISlot,
    pushTelemetry,
    enabledJobSources,
    jobApiKeys,
    applications,
    trackJob,
    setJobDescription,
    setActiveLayer,
  } = useAppStore();

  const initialSkills = useMemo(
    () =>
      resume.skills
        .flatMap((g) => g.items)
        .filter((s) => !/^Skill \d+|^Tool \d+$/i.test(s))
        .join(', '),
    [resume.skills]
  );

  const [profile, setProfile] = useState<CareerProfileInput>({
    skills: initialSkills,
    goals: '',
    experienceYears: '2',
    experienceLevel: 'Mid-Level',
    preferredRegion: 'All',
    preferredCategory: 'All',
  });

  const [loading, setLoading] = useState(false);
  const [guidance, setGuidance] = useState<CareerGuidanceResult | null>(null);
  const [usedModelMeta, setUsedModelMeta] = useState<string>('');
  const [matchedJobs, setMatchedJobs] = useState<JobListing[]>([]);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);

  // Strictly shown after user logs in
  if (!currentUser) {
    return (
      <div className="mx-auto max-w-2xl py-8 animate-layer-enter">
        <MagneticGlassCard tiltStrength={3} glowColor="rgba(15, 118, 110, 0.16)" className="p-8 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-white/70 bg-teal-500/15 text-teal-700">
            <Lock className="h-6 w-6" />
          </div>
          <h2 className="text-xl font-extrabold text-slate-900">Sign In Required for Career Guide</h2>
          <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-slate-600">
            Sign in to your folioAI account to share your skills, career goals, and experience—and receive tailored role recommendations alongside live job openings in India and internationally.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <MagneticButton
              type="button"
              onClick={() => setActiveLayer('auth')}
              className="studio-btn btn-sheen btn-arrow-slide bg-gradient-to-r from-[#0f766e] to-[#0369a1] px-6 py-2.5 text-xs font-bold text-white shadow-md"
            >
              <span>Sign In / Create Account</span>
              <ArrowRight className="arrow-icon h-4 w-4" />
            </MagneticButton>
            <MagneticButton
              type="button"
              onClick={() => setActiveLayer('jobs')}
              className="studio-btn border border-slate-200 bg-white/70 px-4 py-2.5 text-xs text-slate-700"
            >
              Browse Job Board
            </MagneticButton>
          </div>
        </MagneticGlassCard>
      </div>
    );
  }

  const handleAnalyzeCareer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.skills.trim() && !profile.goals.trim()) return;
    setLoading(true);
    try {
      const guideRes = await generateCareerGuidance({
        profile,
        slots: aiSlots,
        onSlotUpdate: updateAISlot,
      });
      setGuidance(guideRes.data);
      setUsedModelMeta(`${guideRes.usedSlotLabel} (${guideRes.usedModel})`);
      pushTelemetry(guideRes.telemetry);

      // Build search query from top recommended path + user skills
      const queryKeywords =
        guideRes.data.recommendedPaths[0]?.searchQuery ||
        profile.skills.split(',')[0]?.trim() ||
        'developer';

      const jobsRes = await fetchLiveOpportunities({
        query: queryKeywords,
        regionHint: profile.preferredRegion,
        enabledSources: enabledJobSources,
        apiKeys: jobApiKeys,
        resume,
      });

      const skillTokens = `${profile.skills} ${profile.goals}`
        .toLowerCase()
        .split(/[\s,;]+/)
        .filter((w) => w.length > 2);

      // Score and filter live openings by skills, region, category, and experience level
      const ranked = jobsRes.jobs
        .filter((j) => {
          if (profile.preferredRegion !== 'All') {
            if (profile.preferredRegion === 'India' && j.region !== 'India' && j.region !== 'Remote Worldwide') {
              return false;
            }
            if (profile.preferredRegion === 'International' && j.region === 'India') return false;
            if (profile.preferredRegion === 'Remote Worldwide' && !j.remote) return false;
          }
          if (profile.preferredCategory !== 'All' && j.category !== profile.preferredCategory) return false;
          return true;
        })
        .map((j) => {
          const hay = `${j.title} ${j.tags.join(' ')} ${j.descriptionText.slice(0, 800)}`.toLowerCase();
          const skillHits = skillTokens.filter((tok) => hay.includes(tok)).length;
          const levelBonus = j.experienceLevel === profile.experienceLevel ? 12 : 0;
          const guideFit = Math.min(99, Math.max(j.matchScore ?? 35, 35 + skillHits * 10 + levelBonus));
          return { ...j, matchScore: guideFit };
        })
        .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

      setMatchedJobs(ranked.length > 0 ? ranked : jobsRes.jobs.slice(0, 12));
    } finally {
      setLoading(false);
    }
  };

  const handleTailorForJob = (job: JobListing) => {
    setJobDescription(
      `${job.title} — ${job.company} (${job.location})\nPosted: ${job.publishedAt || 'Active'} | Level: ${job.experienceLevel}\n\n${job.descriptionText}`
    );
    trackJob(job, 'Tailored');
    setSelectedJob(null);
    setActiveLayer('tailor');
  };

  const selectedAts = selectedJob
    ? computeAtsAnalysis(resume, `${selectedJob.title}\n${selectedJob.tags.join(' ')}\n${selectedJob.descriptionText}`)
    : null;

  return (
    <div className="space-y-5 animate-layer-enter">
      {/* Header & Profile Form */}
      <div className="studio-card p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/70 pb-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              <Compass className="h-5 w-5 text-teal-600" /> Personalized Career Guide &amp; Live Openings
            </h2>
            <p className="text-xs text-slate-500">
              Share your skills, goals, and experience to get tailored role paths and live openings (India &amp; International) with posting dates and descriptions.
            </p>
          </div>
          {initialSkills && (
            <button
              type="button"
              onClick={() => setProfile((p) => ({ ...p, skills: initialSkills }))}
              className="studio-btn border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700"
            >
              Pull Skills From My CV
            </button>
          )}
        </div>

        <form onSubmit={handleAnalyzeCareer} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Your Current Skills</label>
              <textarea
                rows={3}
                className="studio-input text-xs"
                placeholder="List your technical, analytical, operational, or domain skills..."
                value={profile.skills}
                onChange={(e) => setProfile((p) => ({ ...p, skills: e.target.value }))}
                required
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-semibold text-slate-700">Your Career Goals</label>
              <textarea
                rows={3}
                className="studio-input text-xs"
                placeholder="Describe what kind of role, growth path, industry, or work style you want next..."
                value={profile.goals}
                onChange={(e) => setProfile((p) => ({ ...p, goals: e.target.value }))}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Years of Experience</label>
              <input
                className="studio-input text-xs"
                placeholder="e.g. 0-1, 3, 6+"
                value={profile.experienceYears}
                onChange={(e) => setProfile((p) => ({ ...p, experienceYears: e.target.value }))}
              />
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Experience Level</label>
              <select
                className="studio-input text-xs"
                value={profile.experienceLevel}
                onChange={(e) =>
                  setProfile((p) => ({ ...p, experienceLevel: e.target.value as Exclude<ExperienceLevel, 'All'> }))
                }
              >
                <option value="Entry / Fresher">Entry / Fresher</option>
                <option value="Mid-Level">Mid-Level</option>
                <option value="Senior">Senior</option>
                <option value="Lead / Executive">Lead / Executive</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Target Region</label>
              <select
                className="studio-input text-xs"
                value={profile.preferredRegion}
                onChange={(e) => setProfile((p) => ({ ...p, preferredRegion: e.target.value as JobRegion }))}
              >
                <option value="All">India + International</option>
                <option value="India">India (and Remote IST)</option>
                <option value="International">International</option>
                <option value="Remote Worldwide">Remote Worldwide</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Employment Type</label>
              <select
                className="studio-input text-xs"
                value={profile.preferredCategory}
                onChange={(e) => setProfile((p) => ({ ...p, preferredCategory: e.target.value as JobCategory }))}
              >
                <option value="All">All Types</option>
                <option value="Full-Time">Full-Time</option>
                <option value="Contract">Contract</option>
                <option value="Freelance">Freelance</option>
                <option value="Government">Government</option>
                <option value="Internship">Internship</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end">
            <MagneticButton
              type="submit"
              disabled={loading}
              className="studio-btn btn-sheen btn-arrow-slide bg-gradient-to-r from-[#0f766e] to-[#0369a1] px-6 py-2.5 text-xs font-bold text-white shadow-md"
            >
              <Sparkles className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Generating Career Guide & Fetching Openings...' : 'Suggest Career Paths & Live Jobs'}</span>
              <ArrowRight className="arrow-icon h-4 w-4" />
            </MagneticButton>
          </div>
        </form>
      </div>

      {/* Career Guidance Recommendations */}
      {guidance && (
        <div className="space-y-5 animate-layer-enter">
          <div className="studio-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <Lightbulb className="h-4 w-4 text-amber-600" /> Recommended Career Roadmap
              </h3>
              <span className="font-mono-tech text-[11px] text-slate-500">Engine: {usedModelMeta}</span>
            </div>
            <p className="text-xs leading-relaxed text-slate-700">{guidance.summaryAdvice}</p>

            <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
              {guidance.recommendedPaths.map((path, idx) => (
                <div
                  key={idx}
                  style={{ animationDelay: `${idx * 70}ms` }}
                  className="studio-panel animate-stagger flex flex-col justify-between p-4"
                >
                  <div>
                    <div className="text-sm font-bold text-slate-900">{path.roleTitle}</div>
                    <p className="mt-1.5 text-xs text-slate-600">{path.whyItFits}</p>
                  </div>
                  {path.nextSkillsToLearn.length > 0 && (
                    <div className="mt-3 pt-2 border-t border-slate-200/70">
                      <div className="mb-1 text-[10px] font-bold uppercase text-slate-500">Skills to Strengthen:</div>
                      <div className="flex flex-wrap gap-1">
                        {path.nextSkillsToLearn.map((sk, i) => (
                          <span key={i} className="rounded-md bg-teal-500/10 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                            + {sk}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>

            {guidance.resumeTips.length > 0 && (
              <div className="mt-4 rounded-xl border border-teal-200/70 bg-teal-500/5 p-3.5">
                <div className="mb-1.5 text-[11px] font-bold uppercase tracking-wider text-teal-800">
                  Actionable CV Tips for Your Goal
                </div>
                <ul className="list-disc space-y-1 pl-4 text-xs text-slate-700">
                  {guidance.resumeTips.map((tip, i) => (
                    <li key={i}>{tip}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Related Live Job Openings */}
          <div className="studio-card p-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/70 pb-3">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                  <Globe2 className="h-4 w-4 text-teal-600" /> Related Live Job Openings ({matchedJobs.length})
                </h3>
                <p className="text-xs text-slate-500">
                  Live postings matched to your skills, experience level, and region. Click any card to inspect the full job description.
                </p>
              </div>
            </div>

            {matchedJobs.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                No matching live postings returned from current feeds. Try broadening the region filter or opening the Jobs Hub.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                {matchedJobs.slice(0, 14).map((job, idx) => {
                  const saved = applications.some((a) => a.id === job.id);
                  return (
                    <article
                      key={job.id}
                      onClick={() => setSelectedJob(job)}
                      style={{ animationDelay: `${Math.min(idx, 8) * 50}ms` }}
                      className="studio-panel animate-stagger cursor-pointer p-4 transition hover:border-teal-400"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                              ● Active Opening
                            </span>
                            <span className="rounded-full bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                              {job.region}
                            </span>
                            <span className="rounded-full bg-teal-500/10 px-2 py-0.5 text-[10px] font-semibold text-teal-800">
                              {job.experienceLevel}
                            </span>
                          </div>
                          <h4 className="mt-1.5 text-sm font-bold text-slate-900">{job.title}</h4>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
                            <span className="inline-flex items-center gap-1">
                              <Building2 className="h-3 w-3" /> {job.company}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3 w-3" /> {job.location}
                            </span>
                          </div>
                        </div>

                        <div className="text-right shrink-0">
                          <div className="font-mono-tech rounded-lg bg-teal-600 px-2 py-0.5 text-xs font-bold text-white">
                            {job.matchScore ?? 0}% Fit
                          </div>
                          {job.publishedAt && (
                            <div className="mt-1 inline-flex items-center gap-1 text-[10px] text-slate-500">
                              <Calendar className="h-2.5 w-2.5" /> {job.publishedAt}
                            </div>
                          )}
                        </div>
                      </div>

                      <p className="mt-2 line-clamp-2 text-xs text-slate-600">{job.descriptionText}</p>

                      <div className="mt-3 flex items-center justify-between gap-2 pt-2 border-t border-slate-200/60" onClick={(e) => e.stopPropagation()}>
                        <span className="text-[11px] text-slate-500">
                          {job.category} • via {job.sourceLabel}
                        </span>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => trackJob(job, 'Saved')}
                            className={`studio-btn border px-2.5 py-1 text-[11px] ${
                              saved ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-700'
                            }`}
                          >
                            {saved ? <CheckCircle2 className="h-3 w-3" /> : <Bookmark className="h-3 w-3" />}
                            {saved ? 'Saved' : 'Save'}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleTailorForJob(job)}
                            className="studio-btn bg-teal-700 px-2.5 py-1 text-[11px] text-white hover:bg-teal-800"
                          >
                            <Wand2 className="h-3 w-3" /> Tailor CV
                          </button>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Slide-Over Detail Drawer */}
      {selectedJob && selectedAts && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/45 backdrop-blur-xs"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="animate-drawer-enter studio-card flex h-full w-full max-w-2xl flex-col rounded-none border-l"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200/70 px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-[11px]">
                  <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 font-bold text-emerald-700">
                    Active Opening
                  </span>
                  <span>Posted: {selectedJob.publishedAt || 'Recent'}</span>
                  <span>• {selectedJob.experienceLevel}</span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">{selectedJob.title}</h3>
                <p className="text-xs text-slate-600">
                  {selectedJob.company} • {selectedJob.location} ({selectedJob.region})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedJob(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              <div className="studio-panel p-4 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Resume Keyword Alignment</span>
                <span className="font-mono-tech text-sm font-extrabold text-teal-700">
                  {selectedAts.overallScore}% ATS Score
                </span>
              </div>
              <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                {selectedJob.descriptionText}
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-200/70 px-6 py-3.5">
              {selectedJob.url ? (
                <a
                  href={selectedJob.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-slate-800"
                >
                  Original Source <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => trackJob(selectedJob, 'Saved')}
                  className="studio-btn border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-700"
                >
                  <Bookmark className="h-3.5 w-3.5" /> Save Job
                </button>
                <button
                  type="button"
                  onClick={() => handleTailorForJob(selectedJob)}
                  className="studio-btn btn-sheen bg-teal-700 px-4 py-2 text-xs text-white hover:bg-teal-800"
                >
                  <Wand2 className="h-3.5 w-3.5" /> Tailor CV to This Job
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
