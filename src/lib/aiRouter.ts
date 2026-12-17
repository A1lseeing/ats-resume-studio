import { jsonrepair } from 'jsonrepair';
import type { ZodType } from 'zod';
import type { AIProviderId, AIProviderSlot, AIRouterResult, AITelemetryEntry } from '../types/ai';

export interface ProviderPreset {
  provider: AIProviderId;
  label: string;
  defaultModel: string;
  suggestedModels: string[];
  baseUrl: string;
  requiresKey: boolean;
  freeTierUrl: string;
  freeTierNote: string;
}

export const PROVIDER_PRESETS: ProviderPreset[] = [
  {
    provider: 'gemini',
    label: 'Google Gemini (AI Studio)',
    defaultModel: 'gemini-2.5-flash',
    suggestedModels: ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash'],
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    requiresKey: true,
    freeTierUrl: 'https://aistudio.google.com/apikey',
    freeTierNote: 'Generous free RPM & daily quota; great primary JSON generator.',
  },
  {
    provider: 'groq',
    label: 'Groq Cloud',
    defaultModel: 'llama-3.3-70b-versatile',
    suggestedModels: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'qwen/qwen3-32b'],
    baseUrl: 'https://api.groq.com/openai/v1',
    requiresKey: true,
    freeTierUrl: 'https://console.groq.com/keys',
    freeTierNote: 'Ultra-low-latency free tier; ideal #2 failover.',
  },
  {
    provider: 'cerebras',
    label: 'Cerebras Inference',
    defaultModel: 'llama3.3-70b',
    suggestedModels: ['llama3.3-70b', 'llama3.1-8b'],
    baseUrl: 'https://api.cerebras.ai/v1',
    requiresKey: true,
    freeTierUrl: 'https://cloud.cerebras.ai/',
    freeTierNote: 'Fast free daily token allowance; strong #3 failover.',
  },
  {
    provider: 'openrouter',
    label: 'OpenRouter (:free models)',
    defaultModel: 'meta-llama/llama-3.3-70b-instruct:free',
    suggestedModels: [
      'meta-llama/llama-3.3-70b-instruct:free',
      'google/gemma-3-27b-it:free',
      'qwen/qwen3-coder:free',
    ],
    baseUrl: 'https://openrouter.ai/api/v1',
    requiresKey: true,
    freeTierUrl: 'https://openrouter.ai/keys',
    freeTierNote: 'Aggregates multiple :free community models under one key.',
  },
  {
    provider: 'mistral',
    label: 'Mistral AI (La Plateforme)',
    defaultModel: 'mistral-small-latest',
    suggestedModels: ['mistral-small-latest', 'open-mistral-nemo'],
    baseUrl: 'https://api.mistral.ai/v1',
    requiresKey: true,
    freeTierUrl: 'https://console.mistral.ai/api-keys/',
    freeTierNote: 'Free Experiment plan with strong multilingual support.',
  },
  {
    provider: 'github-models',
    label: 'GitHub Models',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'Meta-Llama-3.3-70B-Instruct'],
    baseUrl: 'https://models.inference.ai.azure.com',
    requiresKey: true,
    freeTierUrl: 'https://github.com/marketplace/models',
    freeTierNote: 'Free rate-limited inference with a GitHub PAT.',
  },
  {
    provider: 'ollama',
    label: 'Local Ollama (Zero-Cost Offline)',
    defaultModel: 'llama3.2',
    suggestedModels: ['llama3.2', 'qwen2.5:7b', 'mistral'],
    baseUrl: 'http://localhost:11434/v1',
    requiresKey: false,
    freeTierUrl: 'https://ollama.com/',
    freeTierNote: 'Runs 100% locally on your machine with OLLAMA_ORIGINS=*.',
  },
  {
    provider: 'openai-compatible',
    label: 'Custom OpenAI-Compatible',
    defaultModel: 'gpt-4o-mini',
    suggestedModels: ['gpt-4o-mini', 'deepseek-chat'],
    baseUrl: 'https://api.openai.com/v1',
    requiresKey: true,
    freeTierUrl: 'https://platform.openai.com/',
    freeTierNote: 'Any OpenAI-compatible endpoint URL and model ID.',
  },
];

export const DEFAULT_SLOTS: AIProviderSlot[] = [
  {
    id: 'slot-gemini',
    label: 'Primary: Google Gemini Free',
    provider: 'gemini',
    model: 'gemini-2.5-flash',
    apiKey: '',
    baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
    enabled: true,
    priority: 1,
    cooldownUntil: 0,
    successCount: 0,
    failCount: 0,
  },
  {
    id: 'slot-groq',
    label: 'Backup #1: Groq Free',
    provider: 'groq',
    model: 'llama-3.3-70b-versatile',
    apiKey: '',
    baseUrl: 'https://api.groq.com/openai/v1',
    enabled: true,
    priority: 2,
    cooldownUntil: 0,
    successCount: 0,
    failCount: 0,
  },
  {
    id: 'slot-cerebras',
    label: 'Backup #2: Cerebras Free',
    provider: 'cerebras',
    model: 'llama3.3-70b',
    apiKey: '',
    baseUrl: 'https://api.cerebras.ai/v1',
    enabled: true,
    priority: 3,
    cooldownUntil: 0,
    successCount: 0,
    failCount: 0,
  },
  {
    id: 'slot-openrouter',
    label: 'Backup #3: OpenRouter (:free)',
    provider: 'openrouter',
    model: 'meta-llama/llama-3.3-70b-instruct:free',
    apiKey: '',
    baseUrl: 'https://openrouter.ai/api/v1',
    enabled: true,
    priority: 4,
    cooldownUntil: 0,
    successCount: 0,
    failCount: 0,
  },
];

/** Strip <think>...</think> reasoning tags (from Resume-Matcher) and extract outermost JSON. */
export function extractAndRepairJson(rawText: string): unknown {
  let cleaned = rawText
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```/g, '')
    .trim();

  const firstBrace = cleaned.indexOf('{');
  const firstBracket = cleaned.indexOf('[');
  let start = -1;
  if (firstBrace >= 0 && firstBracket >= 0) {
    start = Math.min(firstBrace, firstBracket);
  } else {
    start = Math.max(firstBrace, firstBracket);
  }

  if (start >= 0) {
    const isArray = cleaned[start] === '[';
    const end = cleaned.lastIndexOf(isArray ? ']' : '}');
    if (end > start) {
      cleaned = cleaned.slice(start, end + 1);
    }
  }

  try {
    return JSON.parse(cleaned);
  } catch {
    const repaired = jsonrepair(cleaned);
    return JSON.parse(repaired);
  }
}

export interface ClassifiedError {
  kind: NonNullable<AIProviderSlot['lastErrorKind']>;
  cooldownMs: number;
  message: string;
}

export function classifyHttpError(status: number, bodyText: string): ClassifiedError {
  const lower = bodyText.toLowerCase();
  if (status === 401 || status === 403 || lower.includes('invalid api key') || lower.includes('unauthorized')) {
    return {
      kind: 'auth',
      cooldownMs: 30 * 60 * 1000, // 30 min until key updated
      message: `Auth error (${status}): check API key`,
    };
  }
  if (
    status === 402 ||
    lower.includes('quota') ||
    lower.includes('insufficient_quota') ||
    lower.includes('credit') ||
    lower.includes('daily limit')
  ) {
    return {
      kind: 'quota',
      cooldownMs: 60 * 60 * 1000, // 1 hr cooldown when quota exhausted
      message: `Quota/credits exhausted (${status}) — failing over`,
    };
  }
  if (status === 429 || lower.includes('rate limit') || lower.includes('too many requests')) {
    return {
      kind: 'rate_limit',
      cooldownMs: 65 * 1000, // 65s RPM/TPM cooldown
      message: `Rate limit hit (${status}) — failing over`,
    };
  }
  if (status === 400) {
    return {
      kind: 'bad_request',
      cooldownMs: 2 * 60 * 1000,
      message: `Bad request (${status}): ${bodyText.slice(0, 140)}`,
    };
  }
  return {
    kind: 'server',
    cooldownMs: 3 * 60 * 1000,
    message: `Provider HTTP ${status}: ${bodyText.slice(0, 120)}`,
  };
}

async function callSingleProvider(
  slot: AIProviderSlot,
  systemPrompt: string,
  userPrompt: string,
  timeoutMs = 16000
): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    if (slot.provider === 'gemini') {
      const base = slot.baseUrl.replace(/\/+$/, '');
      const url = `${base}/models/${encodeURIComponent(slot.model)}:generateContent?key=${encodeURIComponent(slot.apiKey.trim())}`;
      const res = await fetch(url, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: [{ role: 'user', parts: [{ text: userPrompt }] }],
          generationConfig: {
            temperature: 0.25,
            responseMimeType: 'application/json',
          },
        }),
      });
      const text = await res.text();
      if (!res.ok) {
        const err = classifyHttpError(res.status, text);
        throw Object.assign(new Error(err.message), { classified: err });
      }
      const parsed = JSON.parse(text);
      const out = parsed?.candidates?.[0]?.content?.parts?.map((p: { text?: string }) => p.text ?? '').join('') ?? '';
      if (!out.trim()) throw new Error('Gemini returned empty response');
      return out;
    }

    // OpenAI-compatible providers (Groq, Cerebras, OpenRouter, Mistral, GitHub Models, Ollama, Custom)
    const base = slot.baseUrl.replace(/\/+$/, '');
    const endpoint = base.endsWith('/chat/completions') ? base : `${base}/chat/completions`;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (slot.apiKey.trim()) {
      headers.Authorization = `Bearer ${slot.apiKey.trim()}`;
    }
    if (slot.provider === 'openrouter') {
      headers['HTTP-Referer'] = typeof window !== 'undefined' ? window.location.origin : 'https://github.com';
      headers['X-Title'] = 'FORGE.CV Universal Resume Studio';
    }

    const doFetch = async (useJsonFormat: boolean) => {
      const body: Record<string, unknown> = {
        model: slot.model,
        temperature: 0.25,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
      };
      if (useJsonFormat) {
        body.response_format = { type: 'json_object' };
      }
      return fetch(endpoint, {
        method: 'POST',
        signal: controller.signal,
        headers,
        body: JSON.stringify(body),
      });
    };

    let res = await doFetch(true);
    let bodyText = await res.text();

    // Automatic HTTP 400 response_format fallback (from CV Builder + Resume-Matcher)
    if (res.status === 400 && /response_format|json_object|unsupported/i.test(bodyText)) {
      res = await doFetch(false);
      bodyText = await res.text();
    }

    if (!res.ok) {
      const err = classifyHttpError(res.status, bodyText);
      throw Object.assign(new Error(err.message), { classified: err });
    }

    const parsed = JSON.parse(bodyText);
    const content = parsed?.choices?.[0]?.message?.content;
    if (typeof content !== 'string' || !content.trim()) {
      throw new Error(`${slot.label} returned empty completion`);
    }
    return content;
  } catch (err: unknown) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw Object.assign(new Error(`Timed out after ${Math.round(timeoutMs / 1000)}s — failing over`), {
        classified: { kind: 'timeout', cooldownMs: 5 * 60 * 1000, message: 'Latency timeout (>16s)' },
      });
    }
    if (err && typeof err === 'object' && 'classified' in err) {
      throw err;
    }
    const msg = err instanceof Error ? err.message : String(err);
    throw Object.assign(new Error(`Network/CORS error: ${msg}`), {
      classified: { kind: 'network', cooldownMs: 3 * 60 * 1000, message: msg },
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function runWithMultiAIFailover<T>(params: {
  taskName: string;
  slots: AIProviderSlot[];
  systemPrompt: string;
  userPrompt: string;
  schema: ZodType<T>;
  offlineFallback: () => T;
  onSlotUpdate?: (slotId: string, patch: Partial<AIProviderSlot>) => void;
}): Promise<AIRouterResult<T>> {
  const { taskName, slots, systemPrompt, userPrompt, schema, offlineFallback, onSlotUpdate } = params;
  const now = Date.now();
  const telemetry: AITelemetryEntry[] = [];

  const eligible = [...slots]
    .filter((s) => s.enabled)
    .filter((s) => {
      const preset = PROVIDER_PRESETS.find((p) => p.provider === s.provider);
      const needsKey = preset ? preset.requiresKey : true;
      return !needsKey || s.apiKey.trim().length > 0;
    })
    .sort((a, b) => a.priority - b.priority);

  // Try non-cooled-down slots first, then if ALL configured slots are cooling down, try them as last resort
  const activeSlots = eligible.filter((s) => s.cooldownUntil <= now);
  const queue = activeSlots.length > 0 ? activeSlots : eligible;

  let attempts = 0;

  for (const slot of queue) {
    attempts += 1;
    const t0 = performance.now();
    try {
      const raw = await callSingleProvider(slot, systemPrompt, userPrompt);
      const repaired = extractAndRepairJson(raw);
      const validated = schema.parse(repaired);
      const latencyMs = Math.round(performance.now() - t0);

      onSlotUpdate?.(slot.id, {
        cooldownUntil: 0,
        lastError: undefined,
        lastErrorKind: undefined,
        lastLatencyMs: latencyMs,
        successCount: slot.successCount + 1,
      });

      telemetry.push({
        id: `${Date.now()}-${attempts}`,
        timestamp: Date.now(),
        task: taskName,
        slotLabel: slot.label,
        provider: slot.provider,
        model: slot.model,
        status: 'success',
        latencyMs,
        message: `Completed in ${latencyMs}ms`,
      });

      return {
        data: validated,
        usedSlotLabel: slot.label,
        usedProvider: slot.provider,
        usedModel: slot.model,
        attempts,
        fallbackUsed: attempts > 1,
        telemetry,
      };
    } catch (err: unknown) {
      const latencyMs = Math.round(performance.now() - t0);
      const classified =
        err && typeof err === 'object' && 'classified' in err
          ? (err as { classified: ClassifiedError }).classified
          : {
              kind: 'bad_request' as const,
              cooldownMs: 60 * 1000,
              message: err instanceof Error ? err.message : String(err),
            };

      onSlotUpdate?.(slot.id, {
        cooldownUntil: Date.now() + classified.cooldownMs,
        lastError: classified.message,
        lastErrorKind: classified.kind,
        lastLatencyMs: latencyMs,
        failCount: slot.failCount + 1,
      });

      telemetry.push({
        id: `${Date.now()}-${attempts}`,
        timestamp: Date.now(),
        task: taskName,
        slotLabel: slot.label,
        provider: slot.provider,
        model: slot.model,
        status: 'failover',
        latencyMs,
        message: classified.message,
      });
    }
  }

  // Deterministic Offline Engine fallback (CV Builder + Resume-Matcher pattern)
  const fallbackData = offlineFallback();
  telemetry.push({
    id: `${Date.now()}-offline`,
    timestamp: Date.now(),
    task: taskName,
    slotLabel: 'Offline Deterministic Engine',
    provider: 'ollama',
    model: 'rule-based-v1',
    status: 'offline_fallback',
    latencyMs: 2,
    message:
      queue.length === 0
        ? 'No API keys configured — used built-in deterministic engine.'
        : 'All active AI slots failed/rate-limited — fell back to deterministic engine.',
  });

  return {
    data: fallbackData,
    usedSlotLabel: 'Offline Deterministic Engine',
    usedProvider: 'offline-deterministic',
    usedModel: 'deterministic-rules',
    attempts,
    fallbackUsed: true,
    telemetry,
  };
}

export async function testProviderConnection(slot: AIProviderSlot): Promise<{ ok: boolean; latencyMs: number; message: string }> {
  const t0 = performance.now();
  try {
    const raw = await callSingleProvider(
      slot,
      'Return JSON only: {"status":"ok"}',
      'Respond with {"status":"ok"}',
      10000
    );
    const latencyMs = Math.round(performance.now() - t0);
    const parsed = extractAndRepairJson(raw);
    if (parsed && typeof parsed === 'object') {
      return { ok: true, latencyMs, message: `Connected (${latencyMs}ms)` };
    }
    return { ok: true, latencyMs, message: `Responded (${latencyMs}ms)` };
  } catch (err: unknown) {
    const latencyMs = Math.round(performance.now() - t0);
    const msg = err instanceof Error ? err.message : String(err);
    return { ok: false, latencyMs, message: msg };
  }
}
