export type AIProviderId =
  | 'gemini'
  | 'groq'
  | 'cerebras'
  | 'openrouter'
  | 'mistral'
  | 'github-models'
  | 'openai-compatible'
  | 'ollama';

export interface AIProviderSlot {
  id: string;
  label: string;
  provider: AIProviderId;
  model: string;
  apiKey: string;
  baseUrl: string;
  enabled: boolean;
  priority: number;
  cooldownUntil: number; // epoch ms
  lastError?: string;
  lastErrorKind?: 'rate_limit' | 'quota' | 'auth' | 'network' | 'timeout' | 'bad_request' | 'server';
  lastLatencyMs?: number;
  successCount: number;
  failCount: number;
}

export interface AITelemetryEntry {
  id: string;
  timestamp: number;
  task: string;
  slotLabel: string;
  provider: AIProviderId;
  model: string;
  status: 'success' | 'failover' | 'offline_fallback';
  latencyMs: number;
  message: string;
}

export interface AIRouterResult<T> {
  data: T;
  usedSlotLabel: string;
  usedProvider: AIProviderId | 'offline-deterministic';
  usedModel: string;
  attempts: number;
  fallbackUsed: boolean;
  telemetry: AITelemetryEntry[];
}
