import React, { useMemo, useState } from 'react';
import {
  Bookmark,
  Briefcase,
  ExternalLink,
  Globe,
  RefreshCw,
  Settings2,
  Trash2,
  Wand2,
} from 'lucide-react';
import { buildPortalLaunchers, fetchLiveOpportunities } from '../lib/jobRadar';
import { useAppStore } from '../store/useAppStore';
import type { JobCategory, JobListing, JobSourceId, TrackedApplication } from '../types/jobs';

const PUBLIC_SOURCES: Array<{ id: JobSourceId; label: string; note: string }> = [
  { id: 'remotive', label: 'Remotive', note: 'Remote Tech/Ops JSON' },
  { id: 'arbeitnow', label: 'Arbeitnow', note: 'Global Tech & Visa' },
  { id: 'jobicy', label: 'Jobicy', note: 'Remote & Contract' },
  { id: 'themuse', label: 'The Muse', note: 'Corporate & Startups' },
];

const BYOK_SOURCES: Array<{ id: JobSourceId; label: string; note: string }> = [
  { id: 'usajobs', label: 'USAJOBS (Federal Gov)', note: 'Official US Govt API' },
  { id: 'adzuna', label: 'Adzuna Global', note: 'Free Job API key' },
  { id: 'jsearch', label: 'JSearch (LinkedIn/Indeed)', note: 'RapidAPI free tier' },
];

export const JobRadarLayer: React.FC = () => {
  const {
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

  const [locationFilter, setLocationFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [showApiConfig, setShowApiConfig] = useState(false);
  const [feedMeta, setFeedMeta] = useState<{ ok: string[]; fail: Array<{ source: string; reason: string }> } | null>(null);

  const launchers = useMemo(
    () => buildPortalLaunchers(resume, jobQuery, locationFilter, jobCategory),
    [resume, jobQuery, locationFilter, jobCategory]
  );

  const handleFetchJobs = async () => {
    setLoading(true);
    try {
      const res = await fetchLiveOpportunities({
        query: jobQuery || resume.personal.targetRole,
        category: jobCategory,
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

  const sendToTailor = (job: JobListing) => {
    setJobDescription(`${job.title} — ${job.company} (${job.location})\nSource: ${job.sourceLabel}\n\n${job.descriptionText}`);
    trackJob(job, 'Tailored');
    setActiveLayer('tailor');
  };

  return (
    <div className="space-y-5">
      {/* Search & Filter Control Header */}
      <div className="swiss-card bg-[#f7f7f2] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold uppercase tracking-tight">
              Layer 3: Live Job Opportunity Radar &amp; Portal Hub
            </h2>
            <p className="text-xs text-neutral-600">
              Pulls live open feeds directly in your browser (scored against your CV) + pre-filled launchers for LinkedIn, Indeed, Upwork, Freelancer, and Government portals.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowApiConfig((v) => !v)}
            className="swiss-btn flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs font-bold"
          >
            <Settings2 className="h-3.5 w-3.5" /> Gov / LinkedIn / Indeed API Keys
          </button>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-[1.4fr_1fr_auto_auto]">
          <input
            className="swiss-input"
            placeholder={`Role or skill (default: ${resume.personal.targetRole || 'Software Engineer'})`}
            value={jobQuery}
            onChange={(e) => setJobQuery(e.target.value)}
          />
          <input
            className="swiss-input"
            placeholder="Location filter (optional)"
            value={locationFilter}
            onChange={(e) => setLocationFilter(e.target.value)}
          />
          <select
            className="swiss-input md:w-44"
            value={jobCategory}
            onChange={(e) => setJobCategory(e.target.value as JobCategory)}
          >
            <option value="All">All Job Types</option>
            <option value="Full-Time">Full-Time</option>
            <option value="Contract">Contract</option>
            <option value="Freelance">Freelance / Gig</option>
            <option value="Government">Government / Federal</option>
          </select>
          <button
            type="button"
            disabled={loading}
            onClick={handleFetchJobs}
            className="swiss-btn flex items-center justify-center gap-1.5 bg-blue-700 px-4 py-2 text-xs font-extrabold uppercase text-white"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Pulling Live Feeds...' : 'Pull Live Jobs'}
          </button>
        </div>

        {/* Feed Toggle Pills */}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="font-mono-tech text-[11px] font-bold uppercase text-neutral-600">Live APIs:</span>
          {[...PUBLIC_SOURCES, ...BYOK_SOURCES].map((src) => {
            const active = enabledJobSources.includes(src.id);
            return (
              <button
                key={src.id}
                type="button"
                onClick={() => toggleJobSource(src.id)}
                className={`border border-black px-2 py-0.5 text-[11px] font-bold ${
                  active ? 'bg-black text-white' : 'bg-white text-neutral-700'
                }`}
                title={src.note}
              >
                {active ? '✓ ' : '+ '}
                {src.label}
              </button>
            );
          })}
        </div>

        {/* Optional BYOK Connectors Panel */}
        {showApiConfig && (
          <div className="mt-3 grid grid-cols-1 gap-3 border-t-2 border-black pt-3 md:grid-cols-3">
            <div className="border border-black bg-white p-2.5 space-y-1.5">
              <div className="text-xs font-extrabold">USAJOBS Official Gov API (Free)</div>
              <input
                className="swiss-input text-xs"
                placeholder="USAJOBS Authorization-Key"
                value={jobApiKeys.usajobsKey}
                onChange={(e) => updateJobApiKeys({ usajobsKey: e.target.value })}
              />
              <input
                className="swiss-input text-xs"
                placeholder="Registered User-Agent Email"
                value={jobApiKeys.usajobsEmail}
                onChange={(e) => updateJobApiKeys({ usajobsEmail: e.target.value })}
              />
            </div>

            <div className="border border-black bg-white p-2.5 space-y-1.5">
              <div className="text-xs font-extrabold">Adzuna Free Global API</div>
              <div className="grid grid-cols-2 gap-1.5">
                <input
                  className="swiss-input text-xs"
                  placeholder="App ID"
                  value={jobApiKeys.adzunaAppId}
                  onChange={(e) => updateJobApiKeys({ adzunaAppId: e.target.value })}
                />
                <input
                  className="swiss-input text-xs"
                  placeholder="Country (us/in/gb)"
                  value={jobApiKeys.adzunaCountry}
                  onChange={(e) => updateJobApiKeys({ adzunaCountry: e.target.value })}
                />
              </div>
              <input
                className="swiss-input text-xs"
                placeholder="App Key"
                value={jobApiKeys.adzunaAppKey}
                onChange={(e) => updateJobApiKeys({ adzunaAppKey: e.target.value })}
              />
            </div>

            <div className="border border-black bg-white p-2.5 space-y-1.5">
              <div className="text-xs font-extrabold">JSearch RapidAPI (LinkedIn / Indeed)</div>
              <input
                className="swiss-input text-xs"
                placeholder="X-RapidAPI-Key (Free Tier)"
                value={jobApiKeys.rapidApiJSearchKey}
                onChange={(e) => updateJobApiKeys({ rapidApiJSearchKey: e.target.value })}
              />
              <p className="text-[10px] text-neutral-600">
                Aggregates LinkedIn, Indeed &amp; Glassdoor legally via RapidAPI free quota.
              </p>
            </div>
          </div>
        )}

        {feedMeta && (
          <div className="mt-2 flex flex-wrap gap-3 font-mono-tech text-[11px]">
            {feedMeta.ok.length > 0 && <span className="text-emerald-800">OK: {feedMeta.ok.join(', ')}</span>}
            {feedMeta.fail.length > 0 && (
              <span className="text-amber-800">
                Skipped/Unavailable: {feedMeta.fail.map((f) => `${f.source} (${f.reason})`).join('; ')}
              </span>
            )}
          </div>
        )}
      </div>

      {/* Multi-Portal Smart Launchers */}
      <div className="swiss-card p-4">
        <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider">
          <Globe className="h-4 w-4 text-blue-700" /> Direct Multi-Portal Launchers (Pre-Filled From Your Resume)
        </h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {launchers.map((l) => (
            <a
              key={l.name}
              href={l.url}
              target="_blank"
              rel="noreferrer"
              className="swiss-btn flex items-center justify-between bg-[#f7f7f2] px-3 py-2 text-left hover:bg-white"
            >
              <div>
                <div className="text-xs font-extrabold">{l.name}</div>
                <div className="text-[11px] text-neutral-600">{l.description}</div>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="font-mono-tech border border-black bg-white px-1.5 py-0.5 text-[10px] font-bold">
                  {l.category === 'Government & Public Sector'
                    ? 'GOV'
                    : l.category === 'Freelance & Contract'
                      ? 'GIG'
                      : 'BOARD'}
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
              </div>
            </a>
          ))}
        </div>
      </div>

      {/* Live Fetched Listings + Saved Application Tracker */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1.35fr_0.65fr]">
        {/* Live Listings */}
        <div className="swiss-card p-4">
          <h3 className="mb-3 border-b-2 border-black pb-2 text-xs font-extrabold uppercase tracking-wider">
            Live Fetched Opportunities ({jobs.length}) — Ranked by Your Resume Match
          </h3>
          {jobs.length === 0 ? (
            <div className="border border-dashed border-black bg-[#f7f7f2] p-6 text-center text-xs text-neutral-600">
              Click <strong>&ldquo;Pull Live Jobs&rdquo;</strong> above to fetch live remote, contract, tech, and government listings directly from public APIs and rank them against your CV.
            </div>
          ) : (
            <div className="space-y-3">
              {jobs.map((job) => (
                <div key={job.id} className="border-1.5 border-black bg-[#f7f7f2] p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-extrabold">{job.title}</div>
                      <div className="text-xs font-semibold text-neutral-700">
                        {job.company} • {job.location}
                        {job.salary ? ` • ${job.salary}` : ''}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-tech border border-black bg-white px-2 py-0.5 text-[11px] font-bold">
                        {job.category}
                      </span>
                      <span
                        className={`font-mono-tech border border-black px-2 py-0.5 text-[11px] font-black ${
                          (job.matchScore ?? 0) >= 65 ? 'bg-emerald-200' : 'bg-[#fff085]'
                        }`}
                      >
                        {job.matchScore ?? 0}% MATCH
                      </span>
                    </div>
                  </div>

                  {job.tags.length > 0 && (
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {job.tags.map((t, i) => (
                        <span key={i} className="border border-neutral-400 bg-white px-1.5 py-0.2 text-[10px] font-medium">
                          {t}
                        </span>
                      ))}
                      <span className="font-mono-tech ml-auto text-[10px] text-neutral-500">
                        via {job.sourceLabel} • {job.publishedAt}
                      </span>
                    </div>
                  )}

                  <p className="mt-2 line-clamp-3 text-xs text-neutral-700">{job.descriptionText}</p>

                  <div className="mt-2.5 flex flex-wrap items-center justify-end gap-2">
                    <a
                      href={job.url}
                      target="_blank"
                      rel="noreferrer"
                      className="swiss-btn flex items-center gap-1 bg-white px-2.5 py-1 text-[11px] font-bold"
                    >
                      Apply Link <ExternalLink className="h-3 w-3" />
                    </a>
                    <button
                      type="button"
                      onClick={() => trackJob(job, 'Saved')}
                      className="swiss-btn flex items-center gap-1 bg-white px-2.5 py-1 text-[11px] font-bold"
                    >
                      <Bookmark className="h-3 w-3" /> Save
                    </button>
                    <button
                      type="button"
                      onClick={() => sendToTailor(job)}
                      className="swiss-btn flex items-center gap-1 bg-blue-700 px-3 py-1 text-[11px] font-bold text-white"
                    >
                      <Wand2 className="h-3 w-3" /> Tailor Resume to This Job
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Application Pipeline Tracker */}
        <div className="swiss-card p-4">
          <h3 className="mb-3 flex items-center gap-1.5 border-b-2 border-black pb-2 text-xs font-extrabold uppercase tracking-wider">
            <Briefcase className="h-4 w-4" /> Application Tracker ({applications.length})
          </h3>
          {applications.length === 0 ? (
            <p className="text-xs text-neutral-600">
              Save or tailor any job to track your application stages here (`Saved`, `Tailored`, `Applied`, `Interview`, `Offer`).
            </p>
          ) : (
            <div className="space-y-2.5">
              {applications.map((app) => (
                <div key={app.id} className="border border-black bg-[#f7f7f2] p-2.5 text-xs">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="font-bold">{app.title}</div>
                      <div className="text-[11px] text-neutral-600">
                        {app.company} • {app.matchScore}% match
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeApplication(app.id)}
                      className="text-red-700 hover:underline"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="mt-2 flex items-center justify-between gap-2">
                    <select
                      className="border border-black bg-white px-2 py-0.5 text-[11px] font-bold"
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
                      className="text-[11px] font-bold text-blue-700 hover:underline"
                    >
                      Re-open in Tailor →
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
