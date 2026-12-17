import { z } from 'zod';
import { runWithMultiAIFailover } from './aiRouter';
import type { AIProviderSlot, AIRouterResult } from '../types/ai';
import type { ExperienceLevel, JobCategory, JobRegion } from '../types/jobs';

const CareerGuidanceSchema = z.object({
  summaryAdvice: z.string(),
  recommendedPaths: z
    .array(
      z.object({
        roleTitle: z.string(),
        whyItFits: z.string(),
        searchQuery: z.string(),
        nextSkillsToLearn: z.array(z.string()).default([]),
      })
    )
    .min(1),
  resumeTips: z.array(z.string()).default([]),
});

export type CareerGuidanceResult = z.infer<typeof CareerGuidanceSchema>;

export interface CareerProfileInput {
  skills: string;
  goals: string;
  experienceYears: string;
  experienceLevel: Exclude<ExperienceLevel, 'All'>;
  preferredRegion: JobRegion;
  preferredCategory: JobCategory;
}

export async function generateCareerGuidance(params: {
  profile: CareerProfileInput;
  slots: AIProviderSlot[];
  onSlotUpdate?: (slotId: string, patch: Partial<AIProviderSlot>) => void;
}): Promise<AIRouterResult<CareerGuidanceResult>> {
  const { profile, slots, onSlotUpdate } = params;

  return runWithMultiAIFailover({
    taskName: 'Career Guide Analysis',
    slots,
    systemPrompt: `You are an experienced international & Indian career counselor.
Return ONLY valid JSON matching:
{
  "summaryAdvice": "2-3 sentences tailored to their goals, skills, and experience",
  "recommendedPaths": [
    {
      "roleTitle": "Target Role Title",
      "whyItFits": "Why this fits their skills and goals",
      "searchQuery": "2-3 keywords for job search",
      "nextSkillsToLearn": ["skill1", "skill2"]
    }
  ],
  "resumeTips": ["tip 1", "tip 2", "tip 3"]
}
Suggest 3 realistic career paths without inventing fake achievements.`,
    userPrompt: `Skills: ${profile.skills}
Career Goals: ${profile.goals}
Experience: ${profile.experienceYears} years (${profile.experienceLevel})
Preferred Region: ${profile.preferredRegion}
Employment Type Preference: ${profile.preferredCategory}`,
    schema: CareerGuidanceSchema,
    onSlotUpdate,
    offlineFallback: () => buildDeterministicCareerGuidance(profile),
  });
}

function buildDeterministicCareerGuidance(profile: CareerProfileInput): CareerGuidanceResult {
  const rawSkills = profile.skills
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const hay = `${profile.skills} ${profile.goals}`.toLowerCase();
  const paths: CareerGuidanceResult['recommendedPaths'] = [];

  if (/\b(react|typescript|javascript|node|frontend|backend|full[- ]?stack|java|go|cloud|aws|docker)\b/.test(hay)) {
    paths.push({
      roleTitle: `${profile.experienceLevel === 'Entry / Fresher' ? 'Junior ' : ''}Software / Full-Stack Developer`,
      whyItFits: 'Directly matches your web/software engineering stack and delivery goals.',
      searchQuery: rawSkills.slice(0, 2).join(' ') || 'software developer',
      nextSkillsToLearn: ['System Design', 'CI/CD', 'Cloud Deployment'],
    });
  }

  if (/\b(python|sql|data|analytics|ml|ai|machine learning|power bi|tableau|excel)\b/.test(hay)) {
    paths.push({
      roleTitle: 'Data & AI / Business Intelligence Analyst',
      whyItFits: 'Aligns with your analytical, Python/SQL, or data-modeling skill set.',
      searchQuery: 'data python analytics',
      nextSkillsToLearn: ['SQL Optimization', 'Data Storytelling', 'Cloud Data Warehouses'],
    });
  }

  if (/\b(policy|government|public|compliance|audit|operations|management|finance|hr)\b/.test(hay)) {
    paths.push({
      roleTitle: 'Operations, Compliance & Program Analyst',
      whyItFits: 'Matches structured execution, governance, or public-sector oriented goals.',
      searchQuery: 'operations program analyst',
      nextSkillsToLearn: ['Stakeholder Reporting', 'Process Automation', 'Risk Auditing'],
    });
  }

  if (/\b(design|ui|ux|figma|product|marketing|seo|content|freelance|consult)\b/.test(hay)) {
    paths.push({
      roleTitle: 'Product, Growth & Independent Specialist',
      whyItFits: 'Fits product strategy, digital growth, or freelance client delivery.',
      searchQuery: rawSkills[0] || 'product design',
      nextSkillsToLearn: ['Portfolio Case Studies', 'Metrics Attribution', 'Client Scoping'],
    });
  }

  if (paths.length === 0) {
    const primary = rawSkills[0] || 'Operations';
    paths.push({
      roleTitle: `${primary} Specialist`,
      whyItFits: 'Builds directly on your listed strengths and stated career direction.',
      searchQuery: rawSkills.slice(0, 2).join(' ') || 'specialist',
      nextSkillsToLearn: ['Domain Certification', 'Portfolio Projects', 'ATS Keyword Alignment'],
    });
  }

  return {
    summaryAdvice: `Based on ${profile.experienceYears || 'your'} years (${profile.experienceLevel}) and focus on ${profile.preferredRegion}, prioritize roles matching your strongest core skills while bridging 1–2 adjacent high-demand skills.`,
    recommendedPaths: paths.slice(0, 3),
    resumeTips: [
      `Highlight "${rawSkills.slice(0, 4).join(', ') || 'your top tools'}" inside your Summary and top Skills group.`,
      `Quantify outcomes in your bullets (latency, cost saved, delivery speed, or scale) for ${profile.experienceLevel} roles.`,
      profile.preferredRegion === 'India'
        ? 'Include notice period / availability and city preference (e.g., Bengaluru / Hybrid / Remote IST) near the header.'
        : 'Keep formatting single-column ATS-safe and match date formatting consistently across all entries.',
    ],
  };
}
