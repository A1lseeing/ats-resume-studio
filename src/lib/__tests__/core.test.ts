import { describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { EMPTY_RESUME } from '../../data/presets';
import { extractAndRepairJson, runWithMultiAIFailover } from '../aiRouter';
import { buildOfflineSuggestions, computeAtsAnalysis, detectNovelNumbers } from '../atsEngine';
import { exportResumeAsMarkdown, importFromJsonText } from '../importers';
import type { AIProviderSlot } from '../../types/ai';

describe('aiRouter', () => {
  it('strips <think> tags and repairs malformed JSON', () => {
    const raw = `<think>internal reasoning</think>
\`\`\`json
{
  "rewritten": "Built resilient pipeline",
  "reason": "Stronger verb",
}
\`\`\``;
    const parsed = extractAndRepairJson(raw) as { rewritten: string; reason: string };
    expect(parsed.rewritten).toBe('Built resilient pipeline');
    expect(parsed.reason).toBe('Stronger verb');
  });

  it('automatically fails over from rate-limited Slot #1 (429) to healthy Slot #2', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(new Response('Too many requests', { status: 429 }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            choices: [{ message: { content: '{"ok":true}' } }],
          }),
          { status: 200 }
        )
      );
    vi.stubGlobal('fetch', fetchMock);

    const slots: AIProviderSlot[] = [
      {
        id: 's1',
        label: 'Primary Gemini',
        provider: 'gemini',
        model: 'gemini-2.5-flash',
        apiKey: 'key-1',
        baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
        enabled: true,
        priority: 1,
        cooldownUntil: 0,
        successCount: 0,
        failCount: 0,
      },
      {
        id: 's2',
        label: 'Backup Groq',
        provider: 'groq',
        model: 'llama-3.3-70b-versatile',
        apiKey: 'key-2',
        baseUrl: 'https://api.groq.com/openai/v1',
        enabled: true,
        priority: 2,
        cooldownUntil: 0,
        successCount: 0,
        failCount: 0,
      },
    ];

    const res = await runWithMultiAIFailover({
      taskName: 'test-failover',
      slots,
      systemPrompt: 'sys',
      userPrompt: 'usr',
      schema: z.object({ ok: z.boolean() }),
      offlineFallback: () => ({ ok: false }),
    });

    expect(res.data.ok).toBe(true);
    expect(res.usedProvider).toBe('groq');
    expect(res.fallbackUsed).toBe(true);
    expect(res.attempts).toBe(2);
    expect(res.telemetry[0].status).toBe('failover');
    expect(res.telemetry[1].status).toBe('success');

    vi.unstubAllGlobals();
  });

  it('uses deterministic offline fallback when all AI slots are exhausted or missing keys', async () => {
    const res = await runWithMultiAIFailover({
      taskName: 'test-offline',
      slots: [],
      systemPrompt: 'sys',
      userPrompt: 'usr',
      schema: z.object({ mode: z.string() }),
      offlineFallback: () => ({ mode: 'offline' }),
    });
    expect(res.data.mode).toBe('offline');
    expect(res.usedProvider).toBe('offline-deterministic');
  });
});

describe('atsEngine', () => {
  it('detects government track and recommends Federal template + declaration', () => {
    const govJd = `Federal Program Analyst (GS-13)
    Requires Public Trust security clearance, RFP procurement audit, and signed declaration.`;
    const ats = computeAtsAnalysis(EMPTY_RESUME, govJd);
    expect(ats.detectedTrack).toBe('Government');
    expect(ats.recommendedOptions.some((o) => o.templateId === 'federal-gov')).toBe(true);
    expect(ats.recommendedOptions.some((o) => o.sectionKey === 'declaration')).toBe(true);
  });

  it('flags novel invented numbers absent from source corpus', () => {
    const novel = detectNovelNumbers(
      'Reduced API latency by 42% serving 1.4M users in 2024',
      'Reduced API latency by 95% and saved $500k in 2024'
    );
    expect(novel).toContain('95%');
    expect(novel).toContain('$500k');
    expect(novel).not.toContain('2024');
  });

  it('produces offline suggestions for missing JD keywords', () => {
    const jd = 'Looking for Rust, GraphQL, Kubernetes, and Terraform engineer.';
    const sugs = buildOfflineSuggestions(EMPTY_RESUME, jd);
    expect(sugs.some((s) => s.kind === 'add_skill')).toBe(true);
  });
});

describe('importers & exporters', () => {
  it('imports JSON Resume schema cleanly and exports Markdown', () => {
    const jsonResume = JSON.stringify({
      basics: {
        name: 'Jane Doe',
        label: 'Staff Engineer',
        email: 'jane@example.com',
        summary: 'Systems builder',
      },
      work: [{ name: 'Acme', position: 'Engineer', startDate: '2022', highlights: ['Shipped API'] }],
      skills: [{ name: 'Backend', keywords: ['Go', 'PostgreSQL'] }],
    });

    const parsed = importFromJsonText(jsonResume);
    expect(parsed.personal.fullName).toBe('Jane Doe');
    expect(parsed.experience[0].company).toBe('Acme');
    const md = exportResumeAsMarkdown(parsed);
    expect(md).toContain('# Jane Doe');
    expect(md).toContain('Shipped API');
  });
});
