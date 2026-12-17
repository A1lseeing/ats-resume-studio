import { computeAtsAnalysis } from './atsEngine';
import type { JobApiKeys, JobCategory, JobListing, JobSourceId } from '../types/jobs';
import type { ResumeData } from '../types/resume';

function stripHtml(html: string): string {
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<\/?(p|div|li|br|h[1-6]|tr)[^>]*>/gi, '\n')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function inferCategory(text: string, fallback: Exclude<JobCategory, 'All'> = 'Full-Time'): Exclude<JobCategory, 'All'> {
  const low = text.toLowerCase();
  if (/\b(federal|government|civil service|ministry|municipality|public sector|gs-\d+|state of )\b/i.test(low)) {
    return 'Government';
  }
  if (/\b(freelance|freelancer|upwork|independent contractor|gig)\b/i.test(low)) {
    return 'Freelance';
  }
  if (/\b(contract|contractor|c2c|1099|fixed-term|temporary|consulting)\b/i.test(low)) {
    return 'Contract';
  }
  return fallback;
}

export interface FetchJobsResult {
  jobs: JobListing[];
  sourcesSucceeded: string[];
  sourcesFailed: Array<{ source: string; reason: string }>;
}

async function fetchWithTimeout(url: string, init?: RequestInit, ms = 12000): Promise<Response> {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), ms);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(id);
  }
}

export async function fetchLiveOpportunities(params: {
  query: string;
  category: JobCategory;
  enabledSources: JobSourceId[];
  apiKeys: JobApiKeys;
  resume: ResumeData;
}): Promise<FetchJobsResult> {
  const { query, category, enabledSources, apiKeys, resume } = params;
  const searchTerm = (query || resume.personal.targetRole || 'software engineer').trim();
  const sourcesSucceeded: string[] = [];
  const sourcesFailed: Array<{ source: string; reason: string }> = [];
  const collected: JobListing[] = [];

  const tasks: Array<Promise<void>> = [];

  if (enabledSources.includes('remotive')) {
    tasks.push(
      (async () => {
        try {
          const url = `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(searchTerm)}&limit=18`;
          const res = await fetchWithTimeout(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.jobs) ? data.jobs : [];
          for (const item of list) {
            const desc = stripHtml(String(item.description ?? ''));
            const jobType = String(item.job_type ?? '');
            collected.push({
              id: `remotive-${item.id}`,
              title: String(item.title ?? 'Untitled Role'),
              company: String(item.company_name ?? 'Company'),
              location: String(item.candidate_required_location || 'Worldwide Remote'),
              category: inferCategory(`${jobType} ${item.title} ${desc}`, jobType.includes('contract') ? 'Contract' : 'Full-Time'),
              remote: true,
              salary: item.salary ? String(item.salary) : undefined,
              publishedAt: String(item.publication_date ?? '').slice(0, 10),
              source: 'remotive',
              sourceLabel: 'Remotive',
              url: String(item.url ?? 'https://remotive.com'),
              tags: Array.isArray(item.tags) ? item.tags.slice(0, 5).map(String) : [],
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('Remotive');
        } catch (e) {
          sourcesFailed.push({ source: 'Remotive', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  if (enabledSources.includes('arbeitnow')) {
    tasks.push(
      (async () => {
        try {
          const res = await fetchWithTimeout('https://www.arbeitnow.com/api/job-board-api');
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.data) ? data.data : [];
          const qWords = searchTerm.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
          const filtered = list.filter((item: Record<string, unknown>) => {
            if (qWords.length === 0) return true;
            const hay = `${item.title ?? ''} ${item.description ?? ''} ${(Array.isArray(item.tags) ? item.tags.join(' ') : '')}`.toLowerCase();
            return qWords.some((w) => hay.includes(w));
          });
          for (const item of filtered.slice(0, 18)) {
            const desc = stripHtml(String(item.description ?? ''));
            const types = Array.isArray(item.job_types) ? item.job_types.join(' ') : '';
            collected.push({
              id: `arbeit-${item.slug}`,
              title: String(item.title ?? 'Role'),
              company: String(item.company_name ?? 'Employer'),
              location: String(item.location || (item.remote ? 'Remote' : 'Global')),
              category: inferCategory(`${types} ${item.title} ${desc}`),
              remote: Boolean(item.remote),
              publishedAt: item.created_at ? new Date(Number(item.created_at) * 1000).toISOString().slice(0, 10) : '',
              source: 'arbeitnow',
              sourceLabel: 'Arbeitnow',
              url: String(item.url ?? 'https://www.arbeitnow.com'),
              tags: Array.isArray(item.tags) ? item.tags.slice(0, 5).map(String) : [],
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('Arbeitnow');
        } catch (e) {
          sourcesFailed.push({ source: 'Arbeitnow', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  if (enabledSources.includes('jobicy')) {
    tasks.push(
      (async () => {
        try {
          const url = `https://jobicy.com/api/v2/remote-jobs?count=15&tag=${encodeURIComponent(searchTerm.split(' ')[0] || 'dev')}`;
          const res = await fetchWithTimeout(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.jobs) ? data.jobs : [];
          for (const item of list) {
            const desc = stripHtml(String(item.jobDescription ?? item.jobExcerpt ?? ''));
            const jt = Array.isArray(item.jobType) ? item.jobType.join(' ') : String(item.jobType ?? '');
            collected.push({
              id: `jobicy-${item.id}`,
              title: String(item.jobTitle ?? 'Role'),
              company: String(item.companyName ?? 'Employer'),
              location: String(item.jobGeo || 'Remote'),
              category: inferCategory(`${jt} ${item.jobTitle} ${desc}`, /contract|freelance/i.test(jt) ? 'Contract' : 'Full-Time'),
              remote: true,
              salary:
                item.annualSalaryMin && item.annualSalaryMax
                  ? `${item.salaryCurrency ?? ''} ${item.annualSalaryMin}–${item.annualSalaryMax}`
                  : undefined,
              publishedAt: String(item.pubDate ?? '').slice(0, 10),
              source: 'jobicy',
              sourceLabel: 'Jobicy',
              url: String(item.url ?? 'https://jobicy.com'),
              tags: Array.isArray(item.jobIndustry) ? item.jobIndustry.slice(0, 4).map(String) : [],
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('Jobicy');
        } catch (e) {
          sourcesFailed.push({ source: 'Jobicy', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  if (enabledSources.includes('themuse')) {
    tasks.push(
      (async () => {
        try {
          const res = await fetchWithTimeout('https://www.themuse.com/api/public/jobs?page=1');
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.results) ? data.results : [];
          const qWords = searchTerm.toLowerCase().split(/\s+/).filter((w) => w.length > 2);
          const filtered = list.filter((item: Record<string, unknown>) => {
            if (qWords.length === 0) return true;
            const hay = `${item.name ?? ''} ${item.contents ?? ''}`.toLowerCase();
            return qWords.some((w) => hay.includes(w));
          });
          for (const item of (filtered.length ? filtered : list).slice(0, 12)) {
            const desc = stripHtml(String(item.contents ?? ''));
            const locs = Array.isArray(item.locations) ? item.locations.map((l: { name?: string }) => l.name).filter(Boolean).join(', ') : 'Multiple';
            collected.push({
              id: `muse-${item.id}`,
              title: String(item.name ?? 'Role'),
              company: String(item.company?.name ?? 'Employer'),
              location: locs || 'Remote / Hybrid',
              category: inferCategory(`${item.name} ${desc}`),
              remote: /remote|flexible/i.test(locs),
              publishedAt: String(item.publication_date ?? '').slice(0, 10),
              source: 'themuse',
              sourceLabel: 'The Muse',
              url: String(item.refs?.landing_page ?? 'https://www.themuse.com'),
              tags: Array.isArray(item.categories) ? item.categories.slice(0, 4).map((c: { name: string }) => c.name) : [],
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('The Muse');
        } catch (e) {
          sourcesFailed.push({ source: 'The Muse', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  // Optional BYOK: Official USAJOBS Government API
  if (enabledSources.includes('usajobs') && apiKeys.usajobsKey && apiKeys.usajobsEmail) {
    tasks.push(
      (async () => {
        try {
          const url = `https://data.usajobs.gov/api/search?Keyword=${encodeURIComponent(searchTerm)}&ResultsPerPage=15`;
          const res = await fetchWithTimeout(url, {
            headers: {
              Host: 'data.usajobs.gov',
              'User-Agent': apiKeys.usajobsEmail,
              'Authorization-Key': apiKeys.usajobsKey,
            },
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const items = data?.SearchResult?.SearchResultItems ?? [];
          for (const entry of items) {
            const d = entry.MatchedObjectDescriptor ?? {};
            const qual = d.QualificationSummary ?? '';
            const duties = d.UserArea?.Details?.MajorDuties?.join('\n') ?? '';
            collected.push({
              id: `usajobs-${entry.MatchedObjectId}`,
              title: String(d.PositionTitle ?? 'Federal Position'),
              company: String(d.OrganizationName ?? d.DepartmentName ?? 'US Federal Government'),
              location: String(d.PositionLocationDisplay ?? 'United States'),
              category: 'Government',
              remote: Boolean(d.UserArea?.Details?.TeleworkEligible),
              salary: d.PositionRemuneration?.[0]?.MinimumRange
                ? `$${d.PositionRemuneration[0].MinimumRange}–$${d.PositionRemuneration[0].MaximumRange}`
                : undefined,
              publishedAt: String(d.PublicationStartDate ?? '').slice(0, 10),
              source: 'usajobs',
              sourceLabel: 'USAJOBS (Gov)',
              url: String(d.PositionURI ?? 'https://www.usajobs.gov'),
              tags: ['Federal', 'Government', d.PositionSchedule?.[0]?.Name].filter(Boolean) as string[],
              descriptionText: `${qual}\n\n${duties}`.trim(),
            });
          }
          sourcesSucceeded.push('USAJOBS');
        } catch (e) {
          sourcesFailed.push({ source: 'USAJOBS', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  // Optional BYOK: Adzuna Free Global Jobs API
  if (enabledSources.includes('adzuna') && apiKeys.adzunaAppId && apiKeys.adzunaAppKey) {
    tasks.push(
      (async () => {
        try {
          const country = apiKeys.adzunaCountry || 'us';
          const url = `https://api.adzuna.com/v1/api/jobs/${encodeURIComponent(country)}/search/1?app_id=${encodeURIComponent(apiKeys.adzunaAppId)}&app_key=${encodeURIComponent(apiKeys.adzunaAppKey)}&results_per_page=15&what=${encodeURIComponent(searchTerm)}`;
          const res = await fetchWithTimeout(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.results) ? data.results : [];
          for (const item of list) {
            const desc = stripHtml(String(item.description ?? ''));
            collected.push({
              id: `adzuna-${item.id}`,
              title: String(item.title ?? 'Role'),
              company: String(item.company?.display_name ?? 'Employer'),
              location: String(item.location?.display_name ?? country.toUpperCase()),
              category: inferCategory(`${item.contract_type ?? ''} ${item.title} ${desc}`),
              remote: /remote/i.test(`${item.title} ${desc}`),
              salary: item.salary_min ? `${Math.round(item.salary_min)}–${Math.round(item.salary_max ?? item.salary_min)}` : undefined,
              publishedAt: String(item.created ?? '').slice(0, 10),
              source: 'adzuna',
              sourceLabel: 'Adzuna',
              url: String(item.redirect_url ?? 'https://www.adzuna.com'),
              tags: item.category?.label ? [String(item.category.label)] : [],
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('Adzuna');
        } catch (e) {
          sourcesFailed.push({ source: 'Adzuna', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  // Optional BYOK: RapidAPI JSearch (Aggregates LinkedIn, Indeed, Glassdoor, ZipRecruiter)
  if (enabledSources.includes('jsearch') && apiKeys.rapidApiJSearchKey) {
    tasks.push(
      (async () => {
        try {
          const url = `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(searchTerm)}&page=1&num_pages=1`;
          const res = await fetchWithTimeout(url, {
            headers: {
              'X-RapidAPI-Key': apiKeys.rapidApiJSearchKey,
              'X-RapidAPI-Host': 'jsearch.p.rapidapi.com',
            },
          });
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.data) ? data.data : [];
          for (const item of list) {
            const desc = String(item.job_description ?? '');
            collected.push({
              id: `jsearch-${item.job_id}`,
              title: String(item.job_title ?? 'Role'),
              company: String(item.employer_name ?? 'Employer'),
              location: [item.job_city, item.job_state, item.job_country].filter(Boolean).join(', ') || 'Global',
              category: inferCategory(`${item.job_employment_type ?? ''} ${item.job_title} ${desc}`),
              remote: Boolean(item.job_is_remote),
              publishedAt: String(item.job_posted_at_datetime_utc ?? '').slice(0, 10),
              source: 'jsearch',
              sourceLabel: `JSearch (${item.job_publisher ?? 'LinkedIn/Indeed'})`,
              url: String(item.job_apply_link ?? 'https://www.linkedin.com/jobs'),
              tags: [item.job_employment_type, item.job_publisher].filter(Boolean) as string[],
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('JSearch (LinkedIn/Indeed)');
        } catch (e) {
          sourcesFailed.push({ source: 'JSearch', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  await Promise.all(tasks);

  // Score every listing against user's current resume using zero-cost deterministic ATS engine
  const scored = collected
    .filter((j) => (category === 'All' ? true : j.category === category))
    .map((job) => {
      const ats = computeAtsAnalysis(resume, `${job.title}\n${job.tags.join(' ')}\n${job.descriptionText}`);
      return { ...job, matchScore: ats.overallScore };
    })
    .sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

  return { jobs: scored, sourcesSucceeded, sourcesFailed };
}

export interface PortalLauncher {
  name: string;
  category: 'Major Boards' | 'Freelance & Contract' | 'Government & Public Sector';
  description: string;
  url: string;
}

export function buildPortalLaunchers(
  resume: ResumeData,
  customQuery: string,
  locationFilter: string,
  category: JobCategory
): PortalLauncher[] {
  const q = (customQuery || resume.personal.targetRole || resume.skills[0]?.items.slice(0, 2).join(' ') || 'software engineer').trim();
  const loc = (locationFilter || resume.personal.location || '').split('(')[0].trim();
  const eq = encodeURIComponent(q);
  const eloc = encodeURIComponent(loc);

  const all: PortalLauncher[] = [
    {
      name: 'LinkedIn Jobs',
      category: 'Major Boards',
      description: category === 'Contract' ? 'Filtered for Contract roles' : 'Live LinkedIn search from your profile',
      url: `https://www.linkedin.com/jobs/search/?keywords=${eq}&location=${eloc}${category === 'Contract' ? '&f_JT=C' : ''}`,
    },
    {
      name: 'Indeed',
      category: 'Major Boards',
      description: 'Global & local employer postings',
      url: `https://www.indeed.com/jobs?q=${eq}&l=${eloc}${category === 'Contract' ? '&sc=0kf%3Ajt(contract)%3B' : ''}`,
    },
    {
      name: 'Naukri / Wellfound',
      category: 'Major Boards',
      description: 'High-volume India & startup tech roles',
      url: `https://www.naukri.com/${q.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-jobs`,
    },
    {
      name: 'Upwork',
      category: 'Freelance & Contract',
      description: 'Hourly & fixed-price freelance contracts',
      url: `https://www.upwork.com/nx/search/jobs/?q=${eq}`,
    },
    {
      name: 'Freelancer.com',
      category: 'Freelance & Contract',
      description: 'Global freelance project bids',
      url: `https://www.freelancer.com/jobs/?keyword=${eq}`,
    },
    {
      name: 'Contra / Toptal',
      category: 'Freelance & Contract',
      description: 'Commission-free independent contract gigs',
      url: `https://contra.com/search?q=${eq}`,
    },
    {
      name: 'USAJOBS (Federal Gov)',
      category: 'Government & Public Sector',
      description: 'Official US Federal Civil Service listings',
      url: `https://www.usajobs.gov/Search/Results?k=${eq}&l=${eloc}`,
    },
    {
      name: 'India NCS (Govt Portal)',
      category: 'Government & Public Sector',
      description: 'National Career Service — Ministry of Labour & Employment',
      url: `https://www.ncs.gov.in/Pages/Search.aspx?Keyword=${eq}`,
    },
    {
      name: 'EU EURES / UK Civil Service',
      category: 'Government & Public Sector',
      description: 'European & public-sector opportunities',
      url: `https://www.civilservicejobs.service.gov.uk/csr/index.cgi`,
    },
  ];

  if (category === 'Freelance' || category === 'Contract') {
    return all.sort((a, b) => (a.category === 'Freelance & Contract' ? -1 : b.category === 'Freelance & Contract' ? 1 : 0));
  }
  if (category === 'Government') {
    return all.sort((a, b) => (a.category === 'Government & Public Sector' ? -1 : b.category === 'Government & Public Sector' ? 1 : 0));
  }
  return all;
}
