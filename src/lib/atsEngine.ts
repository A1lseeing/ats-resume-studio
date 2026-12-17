import type { ResumeData, ResumeSuggestion, SectionKey } from '../types/resume';

/** Known tech, domain, government, and freelance keywords for deterministic extraction */
const KNOWN_SKILLS_DICTIONARY = [
  'typescript', 'javascript', 'python', 'java', 'go', 'golang', 'rust', 'c++', 'c#', 'sql',
  'react', 'next.js', 'nextjs', 'vue', 'angular', 'node.js', 'nodejs', 'fastapi', 'django', 'spring boot',
  'aws', 'azure', 'gcp', 'docker', 'kubernetes', 'terraform', 'ci/cd', 'github actions', 'linux',
  'postgresql', 'mysql', 'mongodb', 'redis', 'graphql', 'rest api', 'microservices', 'opentelemetry',
  'machine learning', 'llm', 'ai', 'rag', 'pytorch', 'tensorflow', 'data analysis', 'tableau', 'power bi',
  'agile', 'scrum', 'jira', 'figma', 'tailwind', 'html', 'css', 'playwright', 'vitest', 'jest',
  'procurement', 'compliance', 'policy analysis', 'budgeting', 'stakeholder management', 'security clearance',
  'audit', 'risk management', 'project management', 'pmp', 'seo', 'product strategy', 'sla', 'rfp',
];

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'with', 'that', 'this', 'from', 'your', 'will', 'have', 'are', 'our', 'you',
  'work', 'team', 'experience', 'years', 'year', 'skills', 'role', 'ability', 'strong', 'using',
  'including', 'such', 'across', 'within', 'about', 'into', 'more', 'other', 'their', 'they', 'must',
  'plus', 'preferred', 'required', 'responsibilities', 'qualifications', 'candidate', 'company',
  'position', 'opportunity', 'build', 'building', 'develop', 'developing', 'support', 'ensure',
]);

/** Buzzword replacements adapted from Resume-Matcher's AI_PHRASE_REPLACEMENTS */
export const AI_PHRASE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\bspearheaded\b/gi, 'led'],
  [/\bleveraged\b/gi, 'used'],
  [/\butilized\b/gi, 'used'],
  [/\bsynergized\b/gi, 'aligned'],
  [/\brevolutionized\b/gi, 'redesigned'],
  [/\bdelved into\b/gi, 'analyzed'],
  [/\bresponsible for\b/gi, 'managed'],
  [/\bhelped with\b/gi, 'supported'],
];

export interface WritingAlert {
  id: string;
  severity: 'warn' | 'info';
  location: string;
  message: string;
}

export interface AtsAnalysis {
  overallScore: number;
  breakdown: {
    keywordMatch: number;
    skillsCoverage: number;
    titleMatch: number;
    sectionCompleteness: number;
    dateConsistency: number;
  };
  extractedRole: string;
  detectedTrack: 'Tech' | 'Government' | 'Freelance' | 'Academic' | 'General';
  matchedKeywords: string[];
  missingKeywords: string[];
  recommendedOptions: Array<{
    id: string;
    label: string;
    reason: string;
    actionType: 'enable_section' | 'switch_template' | 'add_field';
    sectionKey?: SectionKey;
    templateId?: ResumeData['design']['templateId'];
    applied: boolean;
  }>;
  writingAlerts: WritingAlert[];
}

export function resumeToSearchableText(resume: ResumeData): string {
  const parts: string[] = [
    resume.personal.fullName,
    resume.personal.targetRole,
    resume.personal.location,
    resume.personal.availability,
    resume.personal.clearanceOrId,
    resume.summary,
    ...resume.experience.flatMap((e) => [e.company, e.role, e.employmentType, ...e.bullets]),
    ...resume.education.flatMap((e) => [e.degree, e.field, e.institution, e.honors]),
    ...resume.skills.flatMap((s) => [s.category, ...s.items]),
    ...resume.projects.flatMap((p) => [p.name, p.roleOrClient, ...p.techStack, ...p.bullets]),
    ...resume.certifications.flatMap((c) => [c.name, c.issuer]),
    ...resume.awards.flatMap((a) => [a.title, a.description]),
    ...resume.publications.flatMap((p) => [p.title, p.venue]),
    ...resume.languages.map((l) => l.name),
    ...resume.customSections.flatMap((cs) => [cs.title, ...cs.items.map((i) => `${i.heading} ${i.detail}`)]),
  ];
  return parts.filter(Boolean).join('\n');
}

export function keywordInText(keyword: string, text: string): boolean {
  const kw = keyword.trim();
  if (!kw) return false;
  const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  // CJK or special symbol prefixes (like c++, c#, .net) use looser boundary
  if (/[+#.]/.test(kw)) {
    return new RegExp(`(?:^|[\\s,;/()])${escaped}(?=$|[\\s,;/()])`, 'i').test(text);
  }
  return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
}

export function extractJobKeywords(jdText: string): {
  keywords: string[];
  extractedRole: string;
  detectedTrack: AtsAnalysis['detectedTrack'];
} {
  const lower = jdText.toLowerCase();
  const found: string[] = [];

  for (const term of KNOWN_SKILLS_DICTIONARY) {
    if (keywordInText(term, jdText)) {
      found.push(term);
    }
  }

  // Extract capitalized acronyms / proper tools (e.g., AWS, HIPAA, SOC2, GraphQL, Kubernetes)
  const capMatches = jdText.match(/\b[A-Z][A-Za-z0-9.+#/-]{1,20}\b/g) ?? [];
  for (const token of capMatches) {
    const tLow = token.toLowerCase();
    if (STOP_WORDS.has(tLow) || token.length < 2) continue;
    if (!found.some((f) => f.toLowerCase() === tLow)) {
      // keep technical acronyms or repeated capitalized terms
      if (/^[A-Z0-9]{2,8}$/.test(token) || /[A-Z].*[A-Z]|[0-9+#.]/.test(token)) {
        found.push(token);
      }
    }
  }

  // Extract top frequent meaningful words from JD if list is still short
  if (found.length < 12) {
    const words = lower.match(/\b[a-z]{4,18}\b/g) ?? [];
    const counts = new Map<string, number>();
    for (const w of words) {
      if (STOP_WORDS.has(w)) continue;
      counts.set(w, (counts.get(w) ?? 0) + 1);
    }
    const sorted = [...counts.entries()]
      .filter(([, c]) => c >= 2)
      .sort((a, b) => b[1] - a[1])
      .map(([w]) => w);
    for (const w of sorted) {
      if (!found.some((f) => f.toLowerCase() === w)) {
        found.push(w);
      }
      if (found.length >= 22) break;
    }
  }

  // Role heuristic from first 3 lines
  const lines = jdText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 3 && l.length < 90);
  const extractedRole = lines[0]?.replace(/^(job title|role|position)\s*:\s*/i, '') || '';

  let detectedTrack: AtsAnalysis['detectedTrack'] = 'General';
  if (/\b(federal|government|gs-\d+|civil service|clearance|public sector|ministry|psu|upsc|tender|procurement)\b/i.test(jdText)) {
    detectedTrack = 'Government';
  } else if (/\b(freelance|contractor|independent consultant|hourly rate|retainer|upwork|deliverables|sow|1099)\b/i.test(jdText)) {
    detectedTrack = 'Freelance';
  } else if (/\b(phd|postdoc|publication|peer-reviewed|neurips|icml|faculty|grant|fellowship|research scientist)\b/i.test(jdText)) {
    detectedTrack = 'Academic';
  } else if (/\b(react|typescript|python|kubernetes|aws|backend|frontend|devops|software engineer|api)\b/i.test(jdText)) {
    detectedTrack = 'Tech';
  }

  return {
    keywords: found.slice(0, 26),
    extractedRole,
    detectedTrack,
  };
}

export function checkWritingQuality(resume: ResumeData): WritingAlert[] {
  const alerts: WritingAlert[] = [];

  resume.experience.forEach((exp, idx) => {
    exp.bullets.forEach((bullet, bIdx) => {
      const trimmed = bullet.trim();
      const loc = `${exp.company || `Exp #${idx + 1}`} • Bullet #${bIdx + 1}`;
      if (/^(responsible for|helped with|worked on|assisted in)\b/i.test(trimmed)) {
        alerts.push({
          id: `wk-${idx}-${bIdx}`,
          severity: 'warn',
          location: loc,
          message: 'Weak opener detected — lead with an action verb (Built, Reduced, Automated, Directed).',
        });
      }
      if (/\b(i|my|me|we|our)\b/i.test(trimmed)) {
        alerts.push({
          id: `fp-${idx}-${bIdx}`,
          severity: 'info',
          location: loc,
          message: 'First-person pronoun detected; standard resumes use implied subject.',
        });
      }
      if (AI_PHRASE_REPLACEMENTS.some(([re]) => re.test(trimmed))) {
        alerts.push({
          id: `ai-${idx}-${bIdx}`,
          severity: 'info',
          location: loc,
          message: 'Overused AI buzzword (e.g., spearheaded/leveraged) — replace with plain direct verb.',
        });
      }
      if (trimmed.split(/\s+/).length > 36) {
        alerts.push({
          id: `len-${idx}-${bIdx}`,
          severity: 'info',
          location: loc,
          message: 'Bullet exceeds 36 words — tighten for faster 6-second recruiter scan.',
        });
      }
    });
  });

  return alerts.slice(0, 10);
}

export function computeAtsAnalysis(resume: ResumeData, jdText: string): AtsAnalysis {
  const fullText = resumeToSearchableText(resume);
  const { keywords, extractedRole, detectedTrack } = extractJobKeywords(jdText);

  const matchedKeywords = keywords.filter((kw) => keywordInText(kw, fullText));
  const missingKeywords = keywords.filter((kw) => !keywordInText(kw, fullText));

  const keywordMatch =
    keywords.length > 0 ? Math.round((matchedKeywords.length / keywords.length) * 100) : 75;

  const skillItemsText = resume.skills.flatMap((s) => s.items).join(' ');
  const skillsInList = keywords.filter((kw) => keywordInText(kw, skillItemsText));
  const skillsCoverage =
    keywords.length > 0
      ? Math.min(100, Math.round((skillsInList.length / Math.max(1, Math.min(10, keywords.length))) * 100))
      : 80;

  let titleMatch = 65;
  if (extractedRole) {
    const roleWords = extractedRole.toLowerCase().split(/\W+/).filter((w) => w.length > 2 && !STOP_WORDS.has(w));
    const targetLower = `${resume.personal.targetRole} ${resume.summary}`.toLowerCase();
    const roleHits = roleWords.filter((w) => targetLower.includes(w));
    titleMatch = roleWords.length > 0 ? Math.round((roleHits.length / roleWords.length) * 100) : 70;
  }

  const visibleSections = new Set(resume.sectionOrder.filter((s) => s.visible).map((s) => s.id));
  let compScore = 0;
  if (resume.personal.fullName && resume.personal.email) compScore += 25;
  if (resume.summary.trim().length > 30 && visibleSections.has('summary')) compScore += 20;
  if (resume.experience.length > 0 && visibleSections.has('experience')) compScore += 25;
  if (resume.education.length > 0 && visibleSections.has('education')) compScore += 15;
  if (resume.skills.some((s) => s.items.length > 0) && visibleSections.has('skills')) compScore += 15;

  const dateConsistency = resume.experience.length > 0 ? 92 : 80;

  const overallScore = Math.round(
    keywordMatch * 0.4 +
      skillsCoverage * 0.2 +
      titleMatch * 0.15 +
      compScore * 0.15 +
      dateConsistency * 0.1
  );

  // Recommend sections & options based on JD signals
  const recommendedOptions: AtsAnalysis['recommendedOptions'] = [];
  const certVisible = visibleSections.has('certifications');
  if (/\b(certif|aws|pmp|cissp|cpa|license|iso|comptia|scrum master|ielts)\b/i.test(jdText)) {
    recommendedOptions.push({
      id: 'opt-cert',
      label: 'Include Certifications & Licenses section',
      reason: 'Job description explicitly references certifications or licenses.',
      actionType: 'enable_section',
      sectionKey: 'certifications',
      applied: certVisible && resume.certifications.length > 0,
    });
  }

  if (/\b(github|portfolio|open source|side project|case study|demo|live url)\b/i.test(jdText)) {
    recommendedOptions.push({
      id: 'opt-proj',
      label: 'Include Projects & Case Studies section',
      reason: 'Job description emphasizes portfolio work, GitHub, or shipped projects.',
      actionType: 'enable_section',
      sectionKey: 'projects',
      applied: visibleSections.has('projects') && resume.projects.length > 0,
    });
  }

  if (/\b(bilingual|multilingual|spanish|french|german|hindi|japanese|mandarin|language)\b/i.test(jdText)) {
    recommendedOptions.push({
      id: 'opt-lang',
      label: 'Include Languages section',
      reason: 'Job description mentions language proficiency.',
      actionType: 'enable_section',
      sectionKey: 'languages',
      applied: visibleSections.has('languages') && resume.languages.length > 0,
    });
  }

  if (detectedTrack === 'Government') {
    recommendedOptions.push({
      id: 'opt-gov-tpl',
      label: 'Switch to Government / Federal Template + Clearance/Grade fields',
      reason: 'Government/civil postings often require clearances, pay grades, hours/week, and declaration.',
      actionType: 'switch_template',
      templateId: 'federal-gov',
      applied: resume.design.templateId === 'federal-gov',
    });
    if (!visibleSections.has('declaration')) {
      recommendedOptions.push({
        id: 'opt-decl',
        label: 'Enable Declaration & Signature block',
        reason: 'Public sector and PSU applications frequently ask for a signed declaration.',
        actionType: 'enable_section',
        sectionKey: 'declaration',
        applied: false,
      });
    }
  }

  if (detectedTrack === 'Freelance') {
    recommendedOptions.push({
      id: 'opt-free-tpl',
      label: 'Switch to Freelance & Contract Portfolio Template',
      reason: 'Contract/freelance clients scan for availability, engagement types, and deliverables.',
      actionType: 'switch_template',
      templateId: 'freelance-portfolio',
      applied: resume.design.templateId === 'freelance-portfolio',
    });
  }

  if (detectedTrack === 'Academic') {
    recommendedOptions.push({
      id: 'opt-pub',
      label: 'Enable Publications & Patents + RenderCV Academic Template',
      reason: 'Research/academic roles prioritize peer-reviewed output and clean typography.',
      actionType: 'enable_section',
      sectionKey: 'publications',
      applied: visibleSections.has('publications'),
    });
  }

  return {
    overallScore,
    breakdown: {
      keywordMatch,
      skillsCoverage,
      titleMatch,
      sectionCompleteness: compScore,
      dateConsistency,
    },
    extractedRole,
    detectedTrack,
    matchedKeywords,
    missingKeywords,
    recommendedOptions,
    writingAlerts: checkWritingQuality(resume),
  };
}

/**
 * Fact-preservation guard adapted from Resume-Matcher's _novel_numbers & fact_violations.
 * Checks if a candidate rewrite introduces numbers/metrics absent from the original resume + JD.
 */
export function detectNovelNumbers(sourceCorpus: string, candidateText: string): string[] {
  const numRegex = /[$€£₹]?\d+(?:[.,]\d+)?(?:%|[kmb]|ms|s|hrs?|yrs?)?/gi;
  const sourceNums = new Set((sourceCorpus.match(numRegex) ?? []).map((n) => n.toLowerCase()));
  const candNums = candidateText.match(numRegex) ?? [];
  const novel: string[] = [];
  for (const n of candNums) {
    const low = n.toLowerCase();
    // Ignore simple 4-digit years like 2024/2025/2026
    if (/^(19|20)\d{2}$/.test(low)) continue;
    if (!sourceNums.has(low)) {
      novel.push(n);
    }
  }
  return [...new Set(novel)];
}

/** Deterministic offline tailoring fallback when no AI keys are present or all quotas are exhausted. */
export function buildOfflineSuggestions(resume: ResumeData, jdText: string): ResumeSuggestion[] {
  const analysis = computeAtsAnalysis(resume, jdText);
  const suggestions: ResumeSuggestion[] = [];

  if (analysis.missingKeywords.length > 0) {
    const topMissing = analysis.missingKeywords.slice(0, 6);
    suggestions.push({
      id: `sug-skills-${Date.now()}`,
      kind: 'add_skill',
      title: `Add ${topMissing.length} missing JD keywords (only if you have used them)`,
      reason: `These high-signal terms appear in the job description but were not detected in your resume.`,
      targetPath: 'skills.0.items',
      suggested: topMissing.join(', '),
      skillCategory: resume.skills[0]?.category || 'Core Skills',
      grounded: true,
      status: 'pending',
    });
  }

  for (const opt of analysis.recommendedOptions) {
    if (!opt.applied && opt.sectionKey) {
      suggestions.push({
        id: `sug-opt-${opt.sectionKey}`,
        kind: 'enable_section',
        title: opt.label,
        reason: opt.reason,
        targetPath: `sectionOrder.${opt.sectionKey}`,
        suggested: `Enable ${opt.sectionKey}`,
        sectionToEnable: opt.sectionKey,
        grounded: true,
        status: 'pending',
      });
    }
  }

  if (analysis.extractedRole && !resume.personal.targetRole.toLowerCase().includes(analysis.extractedRole.toLowerCase().slice(0, 12))) {
    suggestions.push({
      id: `sug-role-${Date.now()}`,
      kind: 'add_extra',
      title: 'Align Target Role headline with JD title',
      reason: 'Matching your headline to the posted role improves title-match ATS scoring.',
      targetPath: 'personal.targetRole',
      original: resume.personal.targetRole,
      suggested: analysis.extractedRole,
      grounded: true,
      status: 'pending',
    });
  }

  // Scrub buzzwords deterministically if found in bullets
  resume.experience.forEach((exp, idx) => {
    exp.bullets.forEach((b, bIdx) => {
      let updated = b;
      for (const [re, rep] of AI_PHRASE_REPLACEMENTS) {
        updated = updated.replace(re, rep);
      }
      if (updated !== b) {
        suggestions.push({
          id: `sug-scrub-${idx}-${bIdx}`,
          kind: 'rewrite_bullet',
          title: `Tighten buzzword in ${exp.company || `Experience #${idx + 1}`}`,
          reason: 'Replaces generic AI/passive phrasing with direct action verb.',
          targetPath: `experience.${idx}.bullets.${bIdx}`,
          original: b,
          suggested: updated,
          grounded: true,
          status: 'pending',
        });
      }
    });
  });

  return suggestions;
}

/** Compute density tier & auto-fit layout params (adapted from CV Builder's LayoutEngine.gs) */
export function computeResumeDensity(resume: ResumeData): {
  tier: 'Sparse' | 'Medium' | 'Dense';
  itemCount: number;
} {
  const itemCount =
    resume.experience.length +
    resume.education.length +
    resume.projects.length +
    resume.certifications.length +
    resume.publications.length;

  if (itemCount <= 3) return { tier: 'Sparse', itemCount };
  if (itemCount <= 6) return { tier: 'Medium', itemCount };
  return { tier: 'Dense', itemCount };
}
