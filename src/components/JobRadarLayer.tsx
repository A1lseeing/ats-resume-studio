import React, { useEffect, useMemo, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  Building2,
  CheckCircle2,
  ExternalLink,
  Filter,
  Layers,
  Lock,
  MapPin,
  RefreshCw,
  Search,
  Settings2,
  Sparkles,
  Trash2,
  Wand2,
  Wifi,
  X,
} from 'lucide-react';
import { computeAtsAnalysis } from '../lib/atsEngine';
import { fetchLiveOpportunities } from '../lib/jobRadar';
import { useAppStore } from '../store/useAppStore';
import type { JobCategory, JobDomain, JobListing, JobSourceId, TrackedApplication } from '../types/jobs';

const PUBLIC_SOURCES: Array<{ id: JobSourceId; label: string }> = [
  { id: 'remotive', label: 'Remotive' },
  { id: 'arbeitnow', label: 'Arbeitnow' },
  { id: 'himalayas', label: 'Himalayas' },
  { id: 'jobicy', label: 'Jobicy' },
  { id: 'themuse', label: 'The Muse' },
];

const BYOK_SOURCES: Array<{ id: JobSourceId; label: string }> = [
  { id: 'usajobs', label: 'USAJOBS (Gov)' },
  { id: 'adzuna', label: 'Adzuna' },
  { id: 'jsearch', label: 'JSearch (LinkedIn/Indeed)' },
];

const CATEGORIES: JobCategory[] = ['All', 'Full-Time', 'Contract', 'Freelance', 'Government', 'Internship'];

const DOMAINS: JobDomain[] = [
  'All',
  'Software & Cloud',
  'Data & AI',
  'Product & Design',
  'Operations & Policy',
  'Marketing & Growth',
  'Consulting',
  'General',
];

export const JobRadarLayer: React.FC = () => {
  const {
    currentUser,
    resume,
    jobQuery,
    setJobQuery,
    jobCategory,
    setJobCategory,
    enabledJobSources,
    toggleJobSource,
    jobs,
    setJobs,
    jobApiKeys,
    updateJobApiKeys,
    applications,
    trackJob,
    updateApplicationStatus,
    removeApplication,
    setJobDescription,
    setActiveLayer,
  } = useAppStore();

  const [subView, setSubView] = useState<'discover' | 'pipeline'>('discover');
  const [domainFilter, setDomainFilter] = useState<JobDomain>('All');
  const [workMode, setWorkMode] = useState<'all' | 'remote' | 'onsite'>('all');
  const [sourceFilter, setSourceFilter] = useState<string>('all');
  const [minMatch, setMinMatch] = useState<number>(0);
  const [locationText, setLocationText] = useState('');
  const [sortBy, setSortBy] = useState<'match' | 'newest' | 'company'>('match');

  const [loading, setLoading] = useState(false);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [selectedJob, setSelectedJob] = useState<JobListing | null>(null);
  const [feedMeta, setFeedMeta] = useState<{ ok: string[]; fail: Array<{ source: string; reason: string }> } | null>(null);

  const handleFetchJobs = async () => {
    setLoading(true);
    try {
      const res = await fetchLiveOpportunities({
        query: jobQuery,
        enabledSources: enabledJobSources,
        apiKeys: jobApiKeys,
        resume,
      });
      setJobs(res.jobs);
      setFeedMeta({ ok: res.sourcesSucceeded, fail: res.sourcesFailed });
    } finally {
      setLoading(false);
    }
  };

  // Auto-load live opportunities on first visit if feed is empty
  useEffect(() => {
    if (jobs.length === 0 && !loading) {
      void handleFetchJobs();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const categoryCounts = useMemo(() => {
    const counts: Record<JobCategory, number> = {
      All: jobs.length,
      'Full-Time': 0,
      Contract: 0,
      Freelance: 0,
      Government: 0,
      Internship: 0,
    };
    for (const j of jobs) {
      counts[j.category] = (counts[j.category] ?? 0) + 1;
    }
    return counts;
  }, [jobs]);

  const filteredJobs = useMemo(() => {
    const q = jobQuery.trim().toLowerCase();
    const loc = locationText.trim().toLowerCase();

    const list = jobs.filter((j) => {
      if (jobCategory !== 'All' && j.category !== jobCategory) return false;
      if (domainFilter !== 'All' && j.domain !== domainFilter) return false;
      if (workMode === 'remote' && !j.remote) return false;
      if (workMode === 'onsite' && j.remote) return false;
      if (sourceFilter !== 'all' && j.source !== sourceFilter) return false;
      if ((j.matchScore ?? 0) < minMatch) return false;
      if (loc && !j.location.toLowerCase().includes(loc)) return false;
      if (q) {
        const hay = `${j.title} ${j.company} ${j.tags.join(' ')} ${j.descriptionText.slice(0, 600)}`.toLowerCase();
        const tokens = q.split(/\s+/).filter((t) => t.length > 1);
        if (tokens.length > 0 && !tokens.some((t) => hay.includes(t))) return false;
      }
      return true;
    });

    if (sortBy === 'newest') {
      return [...list].sort((a, b) => (b.publishedAt || '').localeCompare(a.publishedAt || ''));
    }
    if (sortBy === 'company') {
      return [...list].sort((a, b) => a.company.localeCompare(b.company));
    }
    return [...list].sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));
  }, [jobs, jobCategory, domainFilter, workMode, sourceFilter, minMatch, locationText, jobQuery, sortBy]);

  const selectedJobAts = useMemo(() => {
    if (!selectedJob) return null;
    return computeAtsAnalysis(resume, `${selectedJob.title}\n${selectedJob.tags.join(' ')}\n${selectedJob.descriptionText}`);
  }, [selectedJob, resume]);

  const handleSaveJob = (job: JobListing) => {
    if (!currentUser) {
      setSelectedJob(null);
      setActiveLayer('auth');
      return;
    }
    trackJob(job, 'Saved');
  };

  const sendToTailor = (job: JobListing) => {
    if (!currentUser) {
      setSelectedJob(null);
      setActiveLayer('auth');
      return;
    }
    setJobDescription(`${job.title} — ${job.company} (${job.location})\nCategory: ${job.category} | Domain: ${job.domain}\n\n${job.descriptionText}`);
    trackJob(job, 'Tailored');
    setSelectedJob(null);
    setActiveLayer('tailor');
  };

  return (
    <div className="space-y-5 animate-layer-enter">
      {/* Top Bar: Mode Switcher + Live Search */}
      <div className="studio-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-slate-900">
              In-App Job Discovery &amp; ATS Matching Hub
            </h2>
            <p className="text-xs text-slate-500">
              Browse, filter, inspect full job descriptions, and tailor your CV right inside this workspace — no external redirects.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1">
              <button
                type="button"
                onClick={() => setSubView('discover')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  subView === 'discover' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Live Jobs ({filteredJobs.length})
              </button>
              <button
                type="button"
                onClick={() => setSubView('pipeline')}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  subView === 'pipeline' ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Saved Pipeline ({applications.length})
              </button>
            </div>

            <button
              type="button"
              onClick={() => setShowApiConfig((v) => !v)}
              className={`studio-btn border px-3 py-2 text-xs ${
                showApiConfig ? 'border-indigo-300 bg-indigo-50 text-indigo-700' : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Settings2 className="h-3.5 w-3.5" /> API Sources
            </button>
          </div>
        </div>

        {/* Search & Refresh Controls */}
        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[1.4fr_1fr_auto]">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="studio-input pl-9"
              placeholder="Filter or search by role, skill, keyword, or organization..."
              value={jobQuery}
              onChange={(e) => setJobQuery(e.target.value)}
            />
          </div>
          <div className="relative">
            <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              className="studio-input pl-9"
              placeholder="Filter by city, country, or remote..."
              value={locationText}
              onChange={(e) => setLocationText(e.target.value)}
            />
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={handleFetchJobs}
            className="studio-btn btn-sheen bg-indigo-600 px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-indigo-700"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Fetching Feeds...' : 'Sync Live Jobs'}
          </button>
        </div>

        {/* Optional Source Toggles & BYOK Panel */}
        {showApiConfig && (
          <div className="mt-4 space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4 animate-modal-enter">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">Enabled Feeds:</span>
              {[...PUBLIC_SOURCES, ...BYOK_SOURCES].map((src) => {
                const active = enabledJobSources.includes(src.id);
                return (
                  <button
                    key={src.id}
                    type="button"
                    onClick={() => toggleJobSource(src.id)}
                    className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                      active
                        ? 'border-indigo-600 bg-indigo-600 text-white'
                        : 'border-slate-300 bg-white text-slate-600 hover:border-slate-400'
                    }`}
                  >
                    {active ? '✓ ' : '+ '}
                    {src.label}
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                <div className="text-xs font-bold text-slate-800">USAJOBS Official Gov API</div>
                <input
                  className="studio-input text-xs"
                  placeholder="Authorization-Key"
                  value={jobApiKeys.usajobsKey}
                  onChange={(e) => updateJobApiKeys({ usajobsKey: e.target.value })}
                />
                <input
                  className="studio-input text-xs"
                  placeholder="Registered Email (User-Agent)"
                  value={jobApiKeys.usajobsEmail}
                  onChange={(e) => updateJobApiKeys({ usajobsEmail: e.target.value })}
                />
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                <div className="text-xs font-bold text-slate-800">Adzuna Free Global API</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    className="studio-input text-xs"
                    placeholder="App ID"
                    value={jobApiKeys.adzunaAppId}
                    onChange={(e) => updateJobApiKeys({ adzunaAppId: e.target.value })}
                  />
                  <input
                    className="studio-input text-xs"
                    placeholder="Country (us/in/gb)"
                    value={jobApiKeys.adzunaCountry}
                    onChange={(e) => updateJobApiKeys({ adzunaCountry: e.target.value })}
                  />
                </div>
                <input
                  className="studio-input text-xs"
                  placeholder="App Key"
                  value={jobApiKeys.adzunaAppKey}
                  onChange={(e) => updateJobApiKeys({ adzunaAppKey: e.target.value })}
                />
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-3 space-y-2">
                <div className="text-xs font-bold text-slate-800">JSearch RapidAPI (LinkedIn/Indeed)</div>
                <input
                  className="studio-input text-xs"
                  placeholder="X-RapidAPI-Key"
                  value={jobApiKeys.rapidApiJSearchKey}
                  onChange={(e) => updateJobApiKeys({ rapidApiJSearchKey: e.target.value })}
                />
                <p className="text-[11px] text-slate-500">
                  Pulls aggregated LinkedIn &amp; Indeed listings directly into this feed.
                </p>
              </div>
            </div>
          </div>
        )}

        {feedMeta && (
          <div className="mt-3 flex flex-wrap items-center gap-3 text-[11px]">
            {feedMeta.ok.length > 0 && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700">
                <Wifi className="h-3 w-3" /> Connected: {feedMeta.ok.join(', ')}
              </span>
            )}
            {feedMeta.fail.length > 0 && (
              <span className="text-amber-700">
                Unavailable right now: {feedMeta.fail.map((f) => f.source).join(', ')}
              </span>
            )}
          </div>
        )}
      </div>

      {subView === 'discover' ? (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[270px_1fr]">
          {/* Left Sticky Facet Filter Sidebar */}
          <aside className="studio-card h-fit space-y-5 p-4 lg:sticky lg:top-24">
            <div className="flex items-center justify-between border-b border-slate-100 pb-2.5">
              <span className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                <Filter className="h-3.5 w-3.5 text-indigo-600" /> Filters &amp; Categories
              </span>
              <button
                type="button"
                onClick={() => {
                  setJobCategory('All');
                  setDomainFilter('All');
                  setWorkMode('all');
                  setSourceFilter('all');
                  setMinMatch(0);
                  setJobQuery('');
                  setLocationText('');
                }}
                className="text-[11px] font-semibold text-indigo-600 hover:underline"
              >
                Reset
              </button>
            </div>

            {/* Category Pills */}
            <div>
              <label className="mb-2 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Employment Type
              </label>
              <div className="space-y-1">
                {CATEGORIES.map((cat) => {
                  const active = jobCategory === cat;
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setJobCategory(cat)}
                      className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-sm'
                          : 'text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      <span>{cat}</span>
                      <span
                        className={`rounded-full px-1.5 py-0.2 text-[10px] font-bold ${
                          active ? 'bg-indigo-500 text-white' : 'bg-slate-200 text-slate-600'
                        }`}
                      >
                        {categoryCounts[cat] ?? 0}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Industry Domain */}
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Domain / Industry
              </label>
              <select
                className="studio-input text-xs"
                value={domainFilter}
                onChange={(e) => setDomainFilter(e.target.value as JobDomain)}
              >
                {DOMAINS.map((d) => (
                  <option key={d} value={d}>
                    {d === 'All' ? 'All Domains' : d}
                  </option>
                ))}
              </select>
            </div>

            {/* Work Mode */}
            <div>
              <label className="mb-1.5 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                Work Mode
              </label>
              <div className="grid grid-cols-3 gap-1 rounded-lg bg-slate-100 p-1">
                {(
                  [
                    ['all', 'All'],
                    ['remote', 'Remote'],
                    ['onsite', 'On-site'],
                  ] as const
                ).map(([val, lbl]) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setWorkMode(val)}
                    className={`rounded-md py-1 text-[11px] font-semibold transition ${
                      workMode === val ? 'bg-white text-indigo-700 shadow-sm' : 'text-slate-600'
                    }`}
                  >
                    {lbl}
                  </button>
                ))}
              </div>
            </div>

            {/* Minimum ATS Match */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <span>Min ATS Match</span>
                <span className="font-mono-tech text-indigo-700">{minMatch}%+</span>
              </div>
              <input
                type="range"
                min={0}
                max={80}
                step={10}
                value={minMatch}
                onChange={(e) => setMinMatch(Number(e.target.value))}
                className="w-full accent-indigo-600"
              />
            </div>

            {/* Source & Sort */}
            <div className="grid grid-cols-1 gap-2.5">
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Feed Source
                </label>
                <select
                  className="studio-input text-xs"
                  value={sourceFilter}
                  onChange={(e) => setSourceFilter(e.target.value)}
                >
                  <option value="all">All Active Sources</option>
                  {[...PUBLIC_SOURCES, ...BYOK_SOURCES].map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Sort Results
                </label>
                <select
                  className="studio-input text-xs"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                >
                  <option value="match">Best ATS Match</option>
                  <option value="newest">Newest Posted</option>
                  <option value="company">Company (A–Z)</option>
                </select>
              </div>
            </div>
          </aside>

          {/* Main In-App Job Results Feed */}
          <div className="space-y-3">
            {loading && jobs.length === 0 ? (
              <div className="space-y-3">
                {[1, 2, 3, 4].map((n) => (
                  <div key={n} className="studio-card p-5 space-y-3">
                    <div className="h-5 w-2/3 rounded-md skeleton-shimmer" />
                    <div className="h-3.5 w-1/3 rounded-md skeleton-shimmer" />
                    <div className="h-12 w-full rounded-md skeleton-shimmer" />
                  </div>
                ))}
              </div>
            ) : filteredJobs.length === 0 ? (
              <div className="studio-card p-10 text-center">
                <Layers className="mx-auto mb-2 h-8 w-8 text-slate-400" />
                <h3 className="text-sm font-bold text-slate-800">No jobs match the current filters</h3>
                <p className="mt-1 text-xs text-slate-500">
                  Try clearing a category filter, lowering the minimum ATS match slider, or clicking &ldquo;Sync Live Jobs&rdquo;.
                </p>
              </div>
            ) : (
              filteredJobs.map((job, idx) => {
                const match = job.matchScore ?? 0;
                const saved = applications.some((a) => a.id === job.id);
                return (
                  <article
                    key={job.id}
                    onClick={() => setSelectedJob(job)}
                    style={{ animationDelay: `${Math.min(idx, 10) * 45}ms` }}
                    className="studio-card studio-card-hover animate-stagger cursor-pointer p-5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-base font-bold text-slate-900">{job.title}</h3>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                            {job.category}
                          </span>
                          <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                            {job.domain}
                          </span>
                          {job.remote && (
                            <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[11px] font-medium text-sky-700">
                              Remote
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-slate-600">
                          <span className="inline-flex items-center gap-1">
                            <Building2 className="h-3.5 w-3.5 text-slate-400" /> {job.company}
                          </span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3.5 w-3.5 text-slate-400" /> {job.location}
                          </span>
                          {job.salary && <span className="font-semibold text-emerald-700">{job.salary}</span>}
                          <span className="text-slate-400">via {job.sourceLabel}</span>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <div
                          className={`rounded-xl px-3 py-1 font-mono-tech text-xs font-bold ${
                            match >= 70
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : match >= 45
                                ? 'bg-amber-50 text-amber-700 ring-1 ring-amber-200'
                                : 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {match}% ATS Match
                        </div>
                        {job.publishedAt && <span className="text-[11px] text-slate-400">{job.publishedAt}</span>}
                      </div>
                    </div>

                    <p className="mt-2.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                      {job.descriptionText}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-100">
                      <div className="flex flex-wrap gap-1.5">
                        {job.tags.slice(0, 5).map((t, i) => (
                          <span key={i} className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                            {t}
                          </span>
                        ))}
                      </div>

                      <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => handleSaveJob(job)}
                          className={`studio-btn border px-2.5 py-1.5 text-xs ${
                            saved
                              ? 'border-emerald-200 bg-emerald-50 text-emerald-700'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                          }`}
                        >
                          {saved ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Bookmark className="h-3.5 w-3.5" />}
                          {saved ? 'Saved' : currentUser ? 'Save' : 'Sign In to Save'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedJob(job)}
                          className="studio-btn border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                        >
                          Read Details
                        </button>
                        <button
                          type="button"
                          onClick={() => sendToTailor(job)}
                          className="studio-btn bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-700"
                        >
                          <Wand2 className="h-3.5 w-3.5" /> Tailor Resume
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </div>
      ) : (
        /* Saved Application Pipeline View */
        <div className="studio-card p-5">
          <div className="mb-4 flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Briefcase className="h-4 w-4 text-indigo-600" /> Saved Job Pipeline ({applications.length})
            </h3>
          </div>
          {!currentUser ? (
            <div className="py-10 text-center space-y-3">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                <Lock className="h-5 w-5" />
              </div>
              <div className="text-sm font-bold text-slate-900">Sign In to Save &amp; Track Jobs</div>
              <p className="mx-auto max-w-md text-xs text-slate-500">
                Your saved jobs and application statuses are stored securely inside your folioAI account.
              </p>
              <button
                type="button"
                onClick={() => setActiveLayer('auth')}
                className="studio-btn btn-sheen bg-indigo-600 px-5 py-2 text-xs text-white"
              >
                Sign In / Create Account
              </button>
            </div>
          ) : applications.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Save or tailor any job from the Live Jobs tab to organize your applications here.
            </p>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
              {applications.map((app) => (
                <div key={app.id} className="studio-panel p-4 space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-slate-900">{app.title}</div>
                      <div className="text-xs text-slate-500">
                        {app.company} • {app.matchScore}% match
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeApplication(app.id)}
                      className="rounded-md p-1 text-slate-400 hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <select
                      className="studio-input w-32 py-1 text-xs font-semibold"
                      value={app.status}
                      onChange={(e) => updateApplicationStatus(app.id, e.target.value as TrackedApplication['status'])}
                    >
                      <option value="Saved">Saved</option>
                      <option value="Tailored">Tailored</option>
                      <option value="Applied">Applied</option>
                      <option value="Interview">Interview</option>
                      <option value="Offer">Offer</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        setJobDescription(app.descriptionText);
                        setActiveLayer('tailor');
                      }}
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      Open in Tailor →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* In-App Slide-Over Job Details Drawer (Zero Redirects!) */}
      {selectedJob && selectedJobAts && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]"
          onClick={() => setSelectedJob(null)}
        >
          <div
            className="animate-drawer-enter flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                    {selectedJob.category}
                  </span>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                    {selectedJob.domain}
                  </span>
                  <span className="text-xs text-slate-400">via {selectedJob.sourceLabel}</span>
                </div>
                <h3 className="mt-1.5 text-lg font-bold text-slate-900">{selectedJob.title}</h3>
                <p className="text-xs font-medium text-slate-600">
                  {selectedJob.company} • {selectedJob.location}
                  {selectedJob.salary ? ` • ${selectedJob.salary}` : ''}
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

            <div className="flex-1 space-y-5 overflow-y-auto px-6 py-5">
              {/* Instant Resume Fit Summary inside Drawer */}
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/50 p-4">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5 text-xs font-bold text-indigo-950">
                    <Sparkles className="h-4 w-4 text-indigo-600" /> Your Resume Fit for This Role
                  </span>
                  <span className="font-mono-tech rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-indigo-700 shadow-sm">
                    {selectedJobAts.overallScore}% Match
                  </span>
                </div>
                {selectedJobAts.missingKeywords.length > 0 && (
                  <div className="mt-2.5">
                    <div className="mb-1 text-[11px] font-semibold text-slate-600">Missing Keywords Detected:</div>
                    <div className="flex flex-wrap gap-1">
                      {selectedJobAts.missingKeywords.slice(0, 10).map((kw) => (
                        <span key={kw} className="rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-medium text-amber-900">
                          {kw}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div>
                <h4 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Full Job Description
                </h4>
                <div className="whitespace-pre-line text-sm leading-relaxed text-slate-700">
                  {selectedJob.descriptionText || 'No detailed description provided by feed.'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 bg-slate-50 px-6 py-3.5">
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

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSaveJob(selectedJob)}
                  className="studio-btn border border-slate-300 bg-white px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50"
                >
                  <Bookmark className="h-3.5 w-3.5" /> {currentUser ? 'Save to Pipeline' : 'Sign In to Save'}
                </button>
                <button
                  type="button"
                  onClick={() => sendToTailor(selectedJob)}
                  className="studio-btn bg-indigo-600 px-4 py-2 text-xs text-white shadow-sm hover:bg-indigo-700"
                >
                  <Wand2 className="h-3.5 w-3.5" /> {currentUser ? 'Tailor My Resume Now' : 'Sign In to Tailor'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
