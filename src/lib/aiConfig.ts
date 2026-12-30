import type { AIProviderSlot } from '../types/ai';

function readEnv(name: string): string {
  const env = (import.meta as { env?: Record<string, string | undefined> }).env;
  return (env?.[name] ?? '').trim();
}

/**
 * Background-only AI provider pool configured via environment / GitHub Actions secrets.
 * End users cannot view, inspect, or edit these keys in the UI.
 */
export function getBackgroundAISlots(): AIProviderSlot[] {
  return [
    {
      id: 'bg-gemini',
      label: 'Slot 1 (Gemini)',
      provider: 'gemini',
      model: readEnv('VITE_GEMINI_MODEL') || 'gemini-2.5-flash',
      apiKey: readEnv('VITE_GEMINI_API_KEY'),
      baseUrl: 'https://generativelanguage.googleapis.com/v1beta',
      enabled: true,
      priority: 1,
      cooldownUntil: 0,
      successCount: 0,
      failCount: 0,
    },
    {
      id: 'bg-groq',
      label: 'Slot 2 (Groq)',
      provider: 'groq',
      model: readEnv('VITE_GROQ_MODEL') || 'llama-3.3-70b-versatile',
      apiKey: readEnv('VITE_GROQ_API_KEY'),
      baseUrl: 'https://api.groq.com/openai/v1',
      enabled: true,
      priority: 2,
      cooldownUntil: 0,
      successCount: 0,
      failCount: 0,
    },
    {
      id: 'bg-cerebras',
      label: 'Slot 3 (Cerebras)',
      provider: 'cerebras',
      model: readEnv('VITE_CEREBRAS_MODEL') || 'llama3.3-70b',
      apiKey: readEnv('VITE_CEREBRAS_API_KEY'),
      baseUrl: 'https://api.cerebras.ai/v1',
      enabled: true,
      priority: 3,
      cooldownUntil: 0,
      successCount: 0,
      failCount: 0,
    },
    {
      id: 'bg-openrouter',
      label: 'Slot 4 (OpenRouter)',
      provider: 'openrouter',
      model: readEnv('VITE_OPENROUTER_MODEL') || 'meta-llama/llama-3.3-70b-instruct:free',
      apiKey: readEnv('VITE_OPENROUTER_API_KEY'),
      baseUrl: 'https://openrouter.ai/api/v1',
      enabled: true,
      priority: 4,
      cooldownUntil: 0,
      successCount: 0,
      failCount: 0,
    },
    {
      id: 'bg-mistral',
      label: 'Slot 5 (Mistral)',
      provider: 'mistral',
      model: readEnv('VITE_MISTRAL_MODEL') || 'mistral-small-latest',
      apiKey: readEnv('VITE_MISTRAL_API_KEY'),
      baseUrl: 'https://api.mistral.ai/v1',
      enabled: true,
      priority: 5,
      cooldownUntil: 0,
      successCount: 0,
      failCount: 0,
    },
    {
      id: 'bg-github',
      label: 'Slot 6 (GitHub Models)',
      provider: 'github-models',
      model: readEnv('VITE_GITHUB_MODEL') || 'gpt-4o-mini',
      apiKey: readEnv('VITE_GITHUB_MODELS_KEY'),
      baseUrl: 'https://models.inference.ai.azure.com',
      enabled: true,
      priority: 6,
      cooldownUntil: 0,
      successCount: 0,
      failCount: 0,
    },
  ];
}
