import { z } from 'zod';
import { runWithMultiAIFailover } from './aiRouter';
import { buildOfflineSuggestions, computeAtsAnalysis, detectNovelNumbers, resumeToSearchableText } from './atsEngine';
import type { AIProviderSlot, AIRouterResult } from '../types/ai';
import type { ResumeData, ResumeSuggestion, SectionKey } from '../types/resume';

const TailoringResponseSchema = z.object({
  targetRoleSuggestion: z.string().optional(),
  summaryRewrite: z.string().optional(),
  recommendedSectionsToEnable: z
    .array(
      z.object({
        section: z.enum([
          'summary',
          'experience',
          'education',
          'skills',
          'projects',
          'certifications',
          'awards',
          'publications',
          'volunteering',
          'languages',
          'references',
          'declaration',
        ]),
        reason: z.string(),
      })
    )
    .default([]),
  missingSkillsToConsider: z.array(z.string()).default([]),
  bulletDiffs: z
    .array(
      z.object({
        experienceIndex: z.number().int().min(0),
        bulletIndex: z.number().int().min(0),
        original: z.string(),
        suggested: z.string(),
        reason: z.string(),
      })
    )
    .default([]),
  extraSuggestions: z
    .array(
      z.object({
        title: z.string(),
        reason: z.string(),
        suggestedText: z.string(),
      })
    )
    .default([]),
});

const BulletImproveSchema = z.object({
  rewritten: z.string(),
  reason: z.string(),
});

export async function generateTailoringProposals(params: {
  resume: ResumeData;
  jdText: string;
  slots: AIProviderSlot[];
  onSlotUpdate?: (slotId: string, patch: Partial<AIProviderSlot>) => void;
}): Promise<AIRouterResult<ResumeSuggestion[]>> {
  const { resume, jdText, slots, onSlotUpdate } = params;
  const sourceCorpus = `${resumeToSearchableText(resume)}\n${jdText}`;

  const systemPrompt = `You are an industrial ATS resume optimization engine.
Return ONLY valid JSON matching this schema:
{
  "targetRoleSuggestion": "string (optional tailored headline)",
  "summaryRewrite": "string (concise 2-3 sentence summary tailored to JD)",
  "recommendedSectionsToEnable": [{"section": "certifications|projects|publications|awards|languages|volunteering|references|declaration", "reason": "why"}],
  "missingSkillsToConsider": ["skill1", "skill2"],
  "bulletDiffs": [{"experienceIndex": 0, "bulletIndex": 0, "original": "exact bullet", "suggested": "improved bullet", "reason": "why"}],
  "extraSuggestions": [{"title": "string", "reason": "string", "suggestedText": "string"}]
}
CRITICAL RULES:
- Never fabricate companies, degrees, certifications, or new numbers/metrics absent from the candidate resume.
- Keep bullets punchy (<= 30 words), active-voice, no first-person pronouns, no clichés like "spearheaded" or "synergized".
- Only suggest enabling sections that genuinely help for this JD.`;

  const compactResume = {
    targetRole: resume.personal.targetRole,
    summary: resume.summary,
    enabledSections: resume.sectionOrder.filter((s) => s.visible).map((s) => s.id),
    skills: resume.skills.flatMap((s) => s.items),
    experience: resume.experience.map((e, idx) => ({
      index: idx,
      company: e.company,
      role: e.role,
      type: e.employmentType,
      bullets: e.bullets.map((b, bIdx) => ({ bulletIndex: bIdx, text: b })),
    })),
    projectsCount: resume.projects.length,
    certificationsCount: resume.certifications.length,
    publicationsCount: resume.publications.length,
  };

  const userPrompt = `JOB DESCRIPTION:\n${jdText.slice(0, 6000)}\n\nCANDIDATE RESUME:\n${JSON.stringify(compactResume)}`;

  const routerResult = await runWithMultiAIFailover({
    taskName: 'JD Tailoring & Gap Suggestions',
    slots,
    systemPrompt,
    userPrompt,
    schema: TailoringResponseSchema,
    onSlotUpdate,
    offlineFallback: () => {
      const offline = buildOfflineSuggestions(resume, jdText);
      const ats = computeAtsAnalysis(resume, jdText);
      return {
        targetRoleSuggestion: ats.extractedRole || undefined,
        summaryRewrite: undefined,
        recommendedSectionsToEnable: offline
          .filter((s) => s.kind === 'enable_section' && s.sectionToEnable)
          .map((s) => ({ section: s.sectionToEnable as SectionKey, reason: s.reason })),
        missingSkillsToConsider: ats.missingKeywords.slice(0, 8),
        bulletDiffs: offline
          .filter((s) => s.kind === 'rewrite_bullet')
          .map((s) => {
            const parts = s.targetPath.split('.');
            return {
              experienceIndex: Number(parts[1] ?? 0),
              bulletIndex: Number(parts[3] ?? 0),
              original: s.original ?? '',
              suggested: s.suggested,
              reason: s.reason,
            };
          }),
        extraSuggestions: [],
      };
    },
  });

  const payload = routerResult.data;
  const suggestions: ResumeSuggestion[] = [];

  if (
    payload.targetRoleSuggestion &&
    payload.targetRoleSuggestion.trim() &&
    payload.targetRoleSuggestion.trim() !== resume.personal.targetRole.trim()
  ) {
    suggestions.push({
      id: `sug-role-${Date.now()}`,
      kind: 'add_extra',
      title: 'Align Target Role Headline',
      reason: 'Directly mirrors the role title in the job description.',
      targetPath: 'personal.targetRole',
      original: resume.personal.targetRole,
      suggested: payload.targetRoleSuggestion.trim(),
      grounded: true,
      status: 'pending',
    });
  }

  if (payload.summaryRewrite && payload.summaryRewrite.trim() && payload.summaryRewrite.trim() !== resume.summary.trim()) {
    const novel = detectNovelNumbers(sourceCorpus, payload.summaryRewrite);
    suggestions.push({
      id: `sug-sum-${Date.now()}`,
      kind: 'rewrite_summary',
      title: 'Tailored Professional Summary',
      reason: 'Highlights relevant domain alignment and keywords from the JD.',
      targetPath: 'summary',
      original: resume.summary,
      suggested: payload.summaryRewrite.trim(),
      grounded: novel.length === 0,
      warning: novel.length > 0 ? `Check unverified numbers: ${novel.join(', ')}` : undefined,
      status: 'pending',
    });
  }

  for (const rec of payload.recommendedSectionsToEnable) {
    const currentVisible = resume.sectionOrder.find((s) => s.id === rec.section)?.visible;
    if (!currentVisible) {
      suggestions.push({
        id: `sug-sec-${rec.section}`,
        kind: 'enable_section',
        title: `Enable "${rec.section}" section`,
        reason: rec.reason,
        targetPath: `sectionOrder.${rec.section}`,
        suggested: `Turn on ${rec.section}`,
        sectionToEnable: rec.section,
        grounded: true,
        status: 'pending',
      });
    }
  }

  if (payload.missingSkillsToConsider.length > 0) {
    const existing = new Set(resume.skills.flatMap((s) => s.items.map((i) => i.toLowerCase())));
    const fresh = payload.missingSkillsToConsider.filter((s) => !existing.has(s.toLowerCase()));
    if (fresh.length > 0) {
      suggestions.push({
        id: `sug-skills-${Date.now()}`,
        kind: 'add_skill',
        title: `Add ${fresh.length} Recommended Skills (confirm you know them)`,
        reason: 'Requested in the JD and missing from your current Skills list.',
        targetPath: 'skills.0.items',
        suggested: fresh.join(', '),
        skillCategory: resume.skills[0]?.category || 'Core Skills',
        grounded: true,
        status: 'pending',
      });
    }
  }

  payload.bulletDiffs.forEach((diff, idx) => {
    const exp = resume.experience[diff.experienceIndex];
    if (!exp) return;
    const actualOriginal = exp.bullets[diff.bulletIndex];
    if (!actualOriginal || diff.suggested.trim() === actualOriginal.trim()) return;
    const novel = detectNovelNumbers(sourceCorpus, diff.suggested);
    suggestions.push({
      id: `sug-bul-${diff.experienceIndex}-${diff.bulletIndex}-${idx}`,
      kind: 'rewrite_bullet',
      title: `Improve bullet at ${exp.company}`,
      reason: diff.reason,
      targetPath: `experience.${diff.experienceIndex}.bullets.${diff.bulletIndex}`,
      original: actualOriginal,
      suggested: diff.suggested.trim(),
      grounded: novel.length === 0,
      warning: novel.length > 0 ? `Verify numbers before accepting: ${novel.join(', ')}` : undefined,
      status: 'pending',
    });
  });

  payload.extraSuggestions.forEach((ex, idx) => {
    suggestions.push({
      id: `sug-ext-${idx}-${Date.now()}`,
      kind: 'add_bullet',
      title: ex.title,
      reason: ex.reason,
      targetPath: 'experience.0.bullets',
      suggested: ex.suggestedText,
      grounded: detectNovelNumbers(sourceCorpus, ex.suggestedText).length === 0,
      status: 'pending',
    });
  });

  return {
    ...routerResult,
    data: suggestions,
  };
}

export async function improveSingleBulletWithAI(params: {
  bullet: string;
  action: 'impact' | 'concise' | 'ats-verbs';
  jdText: string;
  slots: AIProviderSlot[];
  onSlotUpdate?: (slotId: string, patch: Partial<AIProviderSlot>) => void;
}): Promise<AIRouterResult<{ rewritten: string; reason: string }>> {
  const { bullet, action, jdText, slots, onSlotUpdate } = params;
  const actionGoal =
    action === 'concise'
      ? 'Make this resume bullet sharper and under 22 words without dropping metrics.'
      : action === 'ats-verbs'
        ? 'Lead with a strong direct action verb and clear technical nouns.'
        : 'Emphasize measurable outcome and business impact without inventing fake numbers.';

  return runWithMultiAIFailover({
    taskName: `Bullet Rewrite (${action})`,
    slots,
    systemPrompt: 'Return ONLY JSON: {"rewritten": "...", "reason": "..."}. Never invent fake numbers.',
    userPrompt: `Goal: ${actionGoal}\nBullet: ${bullet}\n${jdText ? `Target JD Context: ${jdText.slice(0, 1200)}` : ''}`,
    schema: BulletImproveSchema,
    onSlotUpdate,
    offlineFallback: () => {
      const cleaned = bullet
        .replace(/^(responsible for|helped with|worked on|assisted in)\s+/i, 'Delivered ')
        .replace(/\bspearheaded\b/gi, 'led')
        .replace(/\bleveraged\b/gi, 'used')
        .replace(/\butilized\b/gi, 'used');
      return {
        rewritten: cleaned === bullet ? bullet : cleaned,
        reason: 'Offline action-verb & cliché cleanup applied.',
      };
    },
  });
}

const CoverLetterDraftSchema = z.object({
  subject: z.string(),
  body: z.string(),
});

export async function draftCoverLetterWithAI(params: {
  resume: ResumeData;
  jdText: string;
  companyName: string;
  slots: AIProviderSlot[];
  onSlotUpdate?: (slotId: string, patch: Partial<AIProviderSlot>) => void;
}): Promise<AIRouterResult<{ subject: string; body: string }>> {
  const { resume, jdText, companyName, slots, onSlotUpdate } = params;
  const ats = computeAtsAnalysis(resume, jdText);
  const role = ats.extractedRole || resume.personal.targetRole || 'Open Role';

  return runWithMultiAIFailover({
    taskName: 'Cover Letter Draft',
    slots,
    systemPrompt:
      'Return ONLY JSON: {"subject": "...", "body": "..."}. Write a crisp 2-3 paragraph professional cover letter grounded strictly in the candidate resume. No clichés.',
    userPrompt: `Candidate: ${resume.personal.fullName}\nRole: ${role}\nCompany: ${companyName}\nSummary: ${resume.summary}\nSkills: ${resume.skills
      .flatMap((s) => s.items)
      .slice(0, 14)
      .join(', ')}\nTop Experience: ${resume.experience
      .slice(0, 2)
      .map((e) => `${e.role} at ${e.company}: ${e.bullets.slice(0, 2).join('; ')}`)
      .join(' | ')}\nTarget JD:\n${jdText.slice(0, 1800)}`,
    schema: CoverLetterDraftSchema,
    onSlotUpdate,
    offlineFallback: () => {
      const topSkills = ats.matchedKeywords.slice(0, 6).join(', ') || resume.skills[0]?.items.slice(0, 5).join(', ');
      const recentExp = resume.experience[0];
      return {
        subject: `Application for ${role}${companyName ? ` — ${companyName}` : ''}`,
        body: `I am excited to apply for the ${role} opportunity${companyName ? ` at ${companyName}` : ''}. ${resume.summary}\n\n${
          recentExp
            ? `Most recently as ${recentExp.role} at ${recentExp.company}, I focused on high-impact delivery: ${recentExp.bullets[0] ?? ''} `
            : ''
        }My background in ${topSkills || 'modern systems delivery'} aligns directly with the requirements in your posting.\n\nThank you for your time and consideration. I would welcome the chance to discuss how I can contribute to your team.`,
      };
    },
  });
}
