import { computeAtsAnalysis } from './atsEngine';
import type {
  ExperienceLevel,
  JobApiKeys,
  JobCategory,
  JobDomain,
  JobListing,
  JobRegion,
  JobSourceId,
} from '../types/jobs';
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
  if (/\b(intern|internship|trainee|apprentice)\b/i.test(low)) return 'Internship';
  if (/\b(federal|government|civil service|ministry|municipality|public sector|gs-\d+|psu|state of )\b/i.test(low)) {
    return 'Government';
  }
  if (/\b(freelance|freelancer|upwork|independent contractor|gig)\b/i.test(low)) return 'Freelance';
  if (/\b(contract|contractor|c2c|1099|fixed-term|temporary)\b/i.test(low)) return 'Contract';
  return fallback;
}

function inferDomain(title: string, tags: string[], desc: string): Exclude<JobDomain, 'All'> {
  const hay = `${title} ${tags.join(' ')} ${desc.slice(0, 500)}`.toLowerCase();
  if (/\b(data scientist|machine learning|ml|ai |llm|analytics|data engineer|python|sql|bi )\b/.test(hay)) {
    return 'Data & AI';
  }
  if (/\b(product manager|ux|ui|designer|figma|product design|researcher)\b/.test(hay)) {
    return 'Product & Design';
  }
  if (/\b(marketing|seo|growth|content|social media|copywriter|brand|sales)\b/.test(hay)) {
    return 'Marketing & Growth';
  }
  if (/\b(consultant|advisory|fractional|strategy|audit)\b/.test(hay)) {
    return 'Consulting';
  }
  if (/\b(operations|policy|procurement|compliance|hr|people|finance|legal|program manager)\b/.test(hay)) {
    return 'Operations & Policy';
  }
  if (/\b(software|engineer|developer|react|typescript|frontend|backend|fullstack|devops|cloud|kubernetes|aws|node)\b/.test(hay)) {
    return 'Software & Cloud';
  }
  return 'General';
}

const INDIA_LOC_REGEX =
  /\b(india|bengaluru|bangalore|mumbai|delhi|ncr|gurugram|gurgaon|noida|hyderabad|pune|chennai|kolkata|ahmedabad|jaipur|kochi|chandigarh|indore|ist\b|apac)\b/i;

function inferRegion(location: string, title: string, desc: string, isRemote: boolean): Exclude<JobRegion, 'All'> {
  const locText = `${location} ${title}`;
  if (INDIA_LOC_REGEX.test(locText) || INDIA_LOC_REGEX.test(desc.slice(0, 350))) {
    return 'India';
  }
  if (isRemote && /\b(worldwide|anywhere|global|remote)\b/i.test(location || 'worldwide')) {
    return 'Remote Worldwide';
  }
  return 'International';
}

function inferExperienceLevel(title: string, desc: string): Exclude<ExperienceLevel, 'All'> {
  const t = title.toLowerCase();
  const d = desc.slice(0, 800).toLowerCase();
  if (/\b(intern|trainee|fresher|junior|jr\.|entry[- ]level|graduate|0-2 years|1\+ years)\b/.test(`${t} ${d}`)) {
    return 'Entry / Fresher';
  }
  if (/\b(principal|staff|director|vp|head of|architect|lead|chief|10\+ years|8\+ years)\b/.test(t)) {
    return 'Lead / Executive';
  }
  if (/\b(senior|sr\.|5\+ years|6\+ years|7\+ years)\b/.test(`${t} ${d}`)) {
    return 'Senior';
  }
  return 'Mid-Level';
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
  regionHint?: JobRegion;
  enabledSources: JobSourceId[];
  apiKeys: JobApiKeys;
  resume: ResumeData;
}): Promise<FetchJobsResult> {
  const { query, regionHint = 'All', enabledSources, apiKeys, resume } = params;
  const searchTerm = query.trim();
  const effectiveQuery = searchTerm || (regionHint === 'India' ? 'India developer' : resume.personal.targetRole !== 'Target Role / Position Title' ? resume.personal.targetRole : 'software');
  const sourcesSucceeded: string[] = [];
  const sourcesFailed: Array<{ source: string; reason: string }> = [];
  const collected: JobListing[] = [];

  const tasks: Array<Promise<void>> = [];

  if (enabledSources.includes('remotive')) {
    tasks.push(
      (async () => {
        try {
          const url = searchTerm
            ? `https://remotive.com/api/remote-jobs?search=${encodeURIComponent(searchTerm)}&limit=25`
            : `https://remotive.com/api/remote-jobs?limit=25`;
          const res = await fetchWithTimeout(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.jobs) ? data.jobs : [];
          for (const item of list) {
            const desc = stripHtml(String(item.description ?? ''));
            const jobType = String(item.job_type ?? '');
            const tags = Array.isArray(item.tags) ? item.tags.slice(0, 6).map(String) : [];
            const title = String(item.title ?? 'Untitled Role');
            const loc = String(item.candidate_required_location || 'Worldwide Remote');
            collected.push({
              id: `remotive-${item.id}`,
              title,
              company: String(item.company_name ?? 'Company'),
              location: loc,
              region: inferRegion(loc, title, desc, true),
              experienceLevel: inferExperienceLevel(title, desc),
              category: inferCategory(`${jobType} ${title} ${desc}`, jobType.includes('contract') ? 'Contract' : 'Full-Time'),
              domain: inferDomain(title, tags, desc),
              remote: true,
              salary: item.salary ? String(item.salary) : undefined,
              publishedAt: String(item.publication_date ?? '').slice(0, 10),
              source: 'remotive',
              sourceLabel: 'Remotive',
              url: String(item.url ?? ''),
              tags,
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
          const filtered = qWords.length
            ? list.filter((item: Record<string, unknown>) => {
                const hay = `${item.title ?? ''} ${item.description ?? ''} ${item.location ?? ''} ${(Array.isArray(item.tags) ? item.tags.join(' ') : '')}`.toLowerCase();
                return qWords.some((w) => hay.includes(w));
              })
            : list;
          for (const item of (filtered.length ? filtered : list).slice(0, 25)) {
            const desc = stripHtml(String(item.description ?? ''));
            const types = Array.isArray(item.job_types) ? item.job_types.join(' ') : '';
            const tags = Array.isArray(item.tags) ? item.tags.slice(0, 6).map(String) : [];
            const title = String(item.title ?? 'Role');
            const loc = String(item.location || (item.remote ? 'Remote' : 'Global'));
            const isRem = Boolean(item.remote);
            collected.push({
              id: `arbeit-${item.slug}`,
              title,
              company: String(item.company_name ?? 'Employer'),
              location: loc,
              region: inferRegion(loc, title, desc, isRem),
              experienceLevel: inferExperienceLevel(title, desc),
              category: inferCategory(`${types} ${title} ${desc}`),
              domain: inferDomain(title, tags, desc),
              remote: isRem,
              publishedAt: item.created_at ? new Date(Number(item.created_at) * 1000).toISOString().slice(0, 10) : '',
              source: 'arbeitnow',
              sourceLabel: 'Arbeitnow',
              url: String(item.url ?? ''),
              tags,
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

  if (enabledSources.includes('himalayas')) {
    tasks.push(
      (async () => {
        try {
          const res = await fetchWithTimeout('https://himalayas.app/jobs/api?limit=25');
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.jobs) ? data.jobs : [];
          for (const item of list) {
            const desc = stripHtml(String(item.description ?? item.excerpt ?? ''));
            const title = String(item.title ?? 'Role');
            const tags = Array.isArray(item.categories) ? item.categories.slice(0, 5).map(String) : [];
            const loc = Array.isArray(item.locationRestrictions) && item.locationRestrictions.length
              ? item.locationRestrictions.join(', ')
              : 'Worldwide Remote';
            const minSal = item.minSalary ? Number(item.minSalary) : 0;
            const maxSal = item.maxSalary ? Number(item.maxSalary) : 0;
            collected.push({
              id: `himalayas-${item.guid || title}-${item.companyName}`,
              title,
              company: String(item.companyName ?? 'Employer'),
              location: loc,
              region: inferRegion(loc, title, desc, true),
              experienceLevel: inferExperienceLevel(title, desc),
              category: inferCategory(`${item.employmentType ?? ''} ${title} ${desc}`),
              domain: inferDomain(title, tags, desc),
              remote: true,
              salary: minSal || maxSal ? `${item.currency ?? 'USD'} ${minSal || maxSal}${maxSal && maxSal !== minSal ? `–${maxSal}` : ''}` : undefined,
              publishedAt: item.pubDate ? new Date(Number(item.pubDate) * 1000).toISOString().slice(0, 10) : '',
              source: 'himalayas',
              sourceLabel: 'Himalayas',
              url: String(item.applicationLink ?? ''),
              tags,
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('Himalayas');
        } catch (e) {
          sourcesFailed.push({ source: 'Himalayas', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  if (enabledSources.includes('jobicy')) {
    tasks.push(
      (async () => {
        try {
          const tag = searchTerm ? `&tag=${encodeURIComponent(searchTerm.split(' ')[0])}` : '';
          const geo = regionHint === 'India' ? '&geo=india' : '';
          const url = `https://jobicy.com/api/v2/remote-jobs?count=20${tag}${geo}`;
          const res = await fetchWithTimeout(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.jobs) ? data.jobs : [];
          for (const item of list) {
            const desc = stripHtml(String(item.jobDescription ?? item.jobExcerpt ?? ''));
            const jt = Array.isArray(item.jobType) ? item.jobType.join(' ') : String(item.jobType ?? '');
            const tags = Array.isArray(item.jobIndustry) ? item.jobIndustry.slice(0, 4).map(String) : [];
            const title = String(item.jobTitle ?? 'Role');
            const loc = String(item.jobGeo || 'Remote');
            collected.push({
              id: `jobicy-${item.id}`,
              title,
              company: String(item.companyName ?? 'Employer'),
              location: loc,
              region: inferRegion(loc, title, desc, true),
              experienceLevel: inferExperienceLevel(title, desc),
              category: inferCategory(`${jt} ${title} ${desc}`, /contract|freelance/i.test(jt) ? 'Contract' : 'Full-Time'),
              domain: inferDomain(title, tags, desc),
              remote: true,
              salary:
                item.annualSalaryMin && item.annualSalaryMax
                  ? `${item.salaryCurrency ?? ''} ${item.annualSalaryMin}–${item.annualSalaryMax}`
                  : undefined,
              publishedAt: String(item.pubDate ?? '').slice(0, 10),
              source: 'jobicy',
              sourceLabel: 'Jobicy',
              url: String(item.url ?? ''),
              tags,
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
          const filtered = qWords.length
            ? list.filter((item: Record<string, unknown>) => {
                const hay = `${item.name ?? ''} ${item.contents ?? ''}`.toLowerCase();
                return qWords.some((w) => hay.includes(w));
              })
            : list;
          for (const item of (filtered.length ? filtered : list).slice(0, 18)) {
            const desc = stripHtml(String(item.contents ?? ''));
            const locs = Array.isArray(item.locations)
              ? item.locations.map((l: { name?: string }) => l.name).filter(Boolean).join(', ')
              : 'Multiple';
            const tags = Array.isArray(item.categories)
              ? item.categories.slice(0, 4).map((c: { name: string }) => c.name)
              : [];
            const title = String(item.name ?? 'Role');
            const isRem = /remote|flexible/i.test(locs);
            collected.push({
              id: `muse-${item.id}`,
              title,
              company: String(item.company?.name ?? 'Employer'),
              location: locs || 'Remote / Hybrid',
              region: inferRegion(locs, title, desc, isRem),
              experienceLevel: inferExperienceLevel(title, desc),
              category: inferCategory(`${title} ${desc}`),
              domain: inferDomain(title, tags, desc),
              remote: isRem,
              publishedAt: String(item.publication_date ?? '').slice(0, 10),
              source: 'themuse',
              sourceLabel: 'The Muse',
              url: String(item.refs?.landing_page ?? ''),
              tags,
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
          const url = `https://data.usajobs.gov/api/search?Keyword=${encodeURIComponent(effectiveQuery)}&ResultsPerPage=18`;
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
            const title = String(d.PositionTitle ?? 'Federal Position');
            const desc = `${qual}\n\n${duties}`.trim();
            const loc = String(d.PositionLocationDisplay ?? 'United States');
            const tags = ['Federal', 'Government', d.PositionSchedule?.[0]?.Name].filter(Boolean) as string[];
            collected.push({
              id: `usajobs-${entry.MatchedObjectId}`,
              title,
              company: String(d.OrganizationName ?? d.DepartmentName ?? 'US Federal Government'),
              location: loc,
              region: 'International',
              experienceLevel: inferExperienceLevel(title, desc),
              category: 'Government',
              domain: inferDomain(title, tags, desc),
              remote: Boolean(d.UserArea?.Details?.TeleworkEligible),
              salary: d.PositionRemuneration?.[0]?.MinimumRange
                ? `$${d.PositionRemuneration[0].MinimumRange}–$${d.PositionRemuneration[0].MaximumRange}`
                : undefined,
              publishedAt: String(d.PublicationStartDate ?? '').slice(0, 10),
              source: 'usajobs',
              sourceLabel: 'USAJOBS (Gov)',
              url: String(d.PositionURI ?? ''),
              tags,
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('USAJOBS');
        } catch (e) {
          sourcesFailed.push({ source: 'USAJOBS', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  // Optional BYOK: Adzuna Free Global & India Jobs API (country 'in', 'us', 'gb', etc.)
  if (enabledSources.includes('adzuna') && apiKeys.adzunaAppId && apiKeys.adzunaAppKey) {
    tasks.push(
      (async () => {
        try {
          const country = regionHint === 'India' ? 'in' : apiKeys.adzunaCountry || 'in';
          const url = `https://api.adzuna.com/v1/api/jobs/${encodeURIComponent(country)}/search/1?app_id=${encodeURIComponent(apiKeys.adzunaAppId)}&app_key=${encodeURIComponent(apiKeys.adzunaAppKey)}&results_per_page=20&what=${encodeURIComponent(effectiveQuery)}`;
          const res = await fetchWithTimeout(url);
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          const data = await res.json();
          const list = Array.isArray(data?.results) ? data.results : [];
          for (const item of list) {
            const desc = stripHtml(String(item.description ?? ''));
            const title = String(item.title ?? 'Role');
            const loc = String(item.location?.display_name ?? country.toUpperCase());
            const tags = item.category?.label ? [String(item.category.label)] : [];
            const isRem = /remote/i.test(`${title} ${desc}`);
            collected.push({
              id: `adzuna-${item.id}`,
              title,
              company: String(item.company?.display_name ?? 'Employer'),
              location: loc,
              region: country === 'in' ? 'India' : inferRegion(loc, title, desc, isRem),
              experienceLevel: inferExperienceLevel(title, desc),
              category: inferCategory(`${item.contract_type ?? ''} ${title} ${desc}`),
              domain: inferDomain(title, tags, desc),
              remote: isRem,
              salary: item.salary_min ? `${Math.round(item.salary_min)}–${Math.round(item.salary_max ?? item.salary_min)}` : undefined,
              publishedAt: String(item.created ?? '').slice(0, 10),
              source: 'adzuna',
              sourceLabel: `Adzuna (${country.toUpperCase()})`,
              url: String(item.redirect_url ?? ''),
              tags,
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push(`Adzuna (${country.toUpperCase()})`);
        } catch (e) {
          sourcesFailed.push({ source: 'Adzuna', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  // Optional BYOK: RapidAPI JSearch (Aggregates LinkedIn, Indeed, Glassdoor for India & Global)
  if (enabledSources.includes('jsearch') && apiKeys.rapidApiJSearchKey) {
    tasks.push(
      (async () => {
        try {
          const jQuery = regionHint === 'India' && !/india/i.test(effectiveQuery) ? `${effectiveQuery} in India` : effectiveQuery;
          const url = `https://jsearch.p.rapidapi.com/search?query=${encodeURIComponent(jQuery)}&page=1&num_pages=1`;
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
            const title = String(item.job_title ?? 'Role');
            const loc = [item.job_city, item.job_state, item.job_country].filter(Boolean).join(', ') || 'Global';
            const tags = [item.job_employment_type, item.job_publisher].filter(Boolean) as string[];
            const isRem = Boolean(item.job_is_remote);
            collected.push({
              id: `jsearch-${item.job_id}`,
              title,
              company: String(item.employer_name ?? 'Employer'),
              location: loc,
              region: inferRegion(loc, title, desc, isRem),
              experienceLevel: inferExperienceLevel(title, desc),
              category: inferCategory(`${item.job_employment_type ?? ''} ${title} ${desc}`),
              domain: inferDomain(title, tags, desc),
              remote: isRem,
              publishedAt: String(item.job_posted_at_datetime_utc ?? '').slice(0, 10),
              source: 'jsearch',
              sourceLabel: `JSearch (${item.job_publisher ?? 'Aggregated'})`,
              url: String(item.job_apply_link ?? ''),
              tags,
              descriptionText: desc,
            });
          }
          sourcesSucceeded.push('JSearch');
        } catch (e) {
          sourcesFailed.push({ source: 'JSearch', reason: e instanceof Error ? e.message : 'Fetch error' });
        }
      })()
    );
  }

  await Promise.all(tasks);

  const seen = new Set<string>();
  const scored: JobListing[] = [];
  for (const job of collected) {
    const key = `${job.title.toLowerCase()}::${job.company.toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const ats = computeAtsAnalysis(resume, `${job.title}\n${job.tags.join(' ')}\n${job.descriptionText}`);
    scored.push({ ...job, matchScore: ats.overallScore });
  }

  scored.sort((a, b) => (b.matchScore ?? 0) - (a.matchScore ?? 0));

  return { jobs: scored, sourcesSucceeded, sourcesFailed };
}
