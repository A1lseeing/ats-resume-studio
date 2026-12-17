import React, { useState } from 'react';
import {
  Activity,
  ArrowDown,
  ArrowUp,
  ExternalLink,
  KeyRound,
  Plus,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Zap,
} from 'lucide-react';
import { PROVIDER_PRESETS, testProviderConnection } from '../lib/aiRouter';
import { useAppStore } from '../store/useAppStore';
import type { AIProviderId } from '../types/ai';

export const AIVaultLayer: React.FC = () => {
  const {
    aiSlots,
    updateAISlot,
    addAISlot,
    removeAISlot,
    moveAISlotPriority,
    resetAllCooldowns,
    telemetry,
  } = useAppStore();

  const [testingId, setTestingId] = useState<string | null>(null);
  const [testResults, setTestResults] = useState<Record<string, { ok: boolean; message: string }>>({});
  const [newProvider, setNewProvider] = useState<AIProviderId>('mistral');

  const sortedSlots = [...aiSlots].sort((a, b) => a.priority - b.priority);
  const now = Date.now();

  const handleTest = async (slotId: string) => {
    const slot = aiSlots.find((s) => s.id === slotId);
    if (!slot) return;
    setTestingId(slotId);
    try {
      const res = await testProviderConnection(slot);
      setTestResults((prev) => ({ ...prev, [slotId]: res }));
      if (res.ok) {
        updateAISlot(slotId, { cooldownUntil: 0, lastError: undefined, lastLatencyMs: res.latencyMs });
      }
    } finally {
      setTestingId(null);
    }
  };

  const handleAddSlot = () => {
    const preset = PROVIDER_PRESETS.find((p) => p.provider === newProvider) ?? PROVIDER_PRESETS[0];
    addAISlot({
      label: `Backup: ${preset.label}`,
      provider: preset.provider,
      model: preset.defaultModel,
      apiKey: '',
      baseUrl: preset.baseUrl,
      enabled: true,
    });
  };

  return (
    <div className="space-y-5">
      {/* Header & GitHub Security Note */}
      <div className="swiss-card bg-[#f7f7f2] p-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-base font-extrabold uppercase tracking-tight">
              <KeyRound className="h-4 w-4 text-blue-700" /> Layer 4: Multi-AI Free-Tier Failover Vault
            </h2>
            <p className="mt-1 text-xs text-neutral-700">
              Add multiple free-tier API keys below in priority order. When Slot #1 hits rate limits (`429`), exhausts daily quota (`402`), or times out (&gt;16s), the router places it in cooldown and automatically switches to Slot #2, #3, #4 — falling back to our offline deterministic engine if all keys are exhausted.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAllCooldowns}
            className="swiss-btn flex items-center gap-1.5 bg-white px-3 py-1.5 text-xs font-bold"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset All Cooldowns
          </button>
        </div>

        <div className="mt-3 flex items-center gap-2 border border-emerald-900 bg-emerald-50 px-3 py-2 text-xs text-emerald-950">
          <ShieldCheck className="h-4 w-4 shrink-0" />
          <span>
            <strong>GitHub Pages Safe:</strong> API keys stay strictly inside your browser&apos;s `localStorage` and go directly to the selected AI provider. Nothing is stored in the GitHub repository or sent to a third-party server.
          </span>
        </div>
      </div>

      {/* Add Provider Bar */}
      <div className="swiss-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase">Add Backup Provider Slot:</span>
          <select
            className="swiss-input w-64 text-xs font-semibold"
            value={newProvider}
            onChange={(e) => setNewProvider(e.target.value as AIProviderId)}
          >
            {PROVIDER_PRESETS.map((p) => (
              <option key={p.provider} value={p.provider}>
                {p.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={handleAddSlot}
            className="swiss-btn flex items-center gap-1 bg-black px-3 py-1.5 text-xs font-bold text-white"
          >
            <Plus className="h-3.5 w-3.5" /> Add Slot to Failover Chain
          </button>
        </div>

        <div className="font-mono-tech text-xs font-bold">
          Active Ready Keys:{' '}
          {
            sortedSlots.filter(
              (s) => s.enabled && (s.provider === 'ollama' || s.apiKey.trim().length > 0) && s.cooldownUntil <= now
            ).length
          }{' '}
          / {sortedSlots.length}
        </div>
      </div>

      {/* Ordered Failover Slots */}
      <div className="space-y-3">
        {sortedSlots.map((slot, idx) => {
          const preset = PROVIDER_PRESETS.find((p) => p.provider === slot.provider);
          const coolingSecs = slot.cooldownUntil > now ? Math.ceil((slot.cooldownUntil - now) / 1000) : 0;
          const testRes = testResults[slot.id];

          return (
            <div key={slot.id} className="swiss-card p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-black pb-2">
                <div className="flex items-center gap-2">
                  <span className="font-mono-tech border-1.5 border-black bg-[#fff085] px-2 py-0.5 text-xs font-black">
                    PRIORITY #{idx + 1}
                  </span>
                  <input
                    className="border border-black bg-[#f7f7f2] px-2 py-0.5 text-xs font-extrabold"
                    value={slot.label}
                    onChange={(e) => updateAISlot(slot.id, { label: e.target.value })}
                  />
                  {coolingSecs > 0 ? (
                    <span className="font-mono-tech border border-red-900 bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-900">
                      COOLDOWN ({coolingSecs}s)
                    </span>
                  ) : slot.enabled && (slot.provider === 'ollama' || slot.apiKey.trim()) ? (
                    <span className="font-mono-tech border border-emerald-900 bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-900">
                      READY
                    </span>
                  ) : (
                    <span className="font-mono-tech border border-neutral-500 bg-neutral-100 px-2 py-0.5 text-[11px] font-bold text-neutral-600">
                      NEEDS KEY
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="mr-2 flex items-center gap-1 text-xs font-bold">
                    <input
                      type="checkbox"
                      checked={slot.enabled}
                      onChange={(e) => updateAISlot(slot.id, { enabled: e.target.checked })}
                    />
                    Enabled
                  </label>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveAISlotPriority(slot.id, -1)}
                    className="swiss-btn bg-white p-1 disabled:opacity-30"
                    title="Move Up"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedSlots.length - 1}
                    onClick={() => moveAISlotPriority(slot.id, 1)}
                    className="swiss-btn bg-white p-1 disabled:opacity-30"
                    title="Move Down"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={testingId === slot.id || (preset?.requiresKey && !slot.apiKey.trim())}
                    onClick={() => handleTest(slot.id)}
                    className="swiss-btn flex items-center gap-1 bg-blue-700 px-2.5 py-1 text-[11px] font-bold text-white"
                  >
                    <Zap className="h-3 w-3" /> {testingId === slot.id ? 'Testing...' : 'Test'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAISlot(slot.id)}
                    className="swiss-btn bg-white p-1 text-red-700"
                    title="Delete Slot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase">Model ID</label>
                  <input
                    className="swiss-input font-mono-tech text-xs"
                    value={slot.model}
                    list={`models-${slot.id}`}
                    onChange={(e) => updateAISlot(slot.id, { model: e.target.value })}
                  />
                  {preset && (
                    <datalist id={`models-${slot.id}`}>
                      {preset.suggestedModels.map((m) => (
                        <option key={m} value={m} />
                      ))}
                    </datalist>
                  )}
                </div>

                <div>
                  <label className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase">
                    <span>Free-Tier API Key</span>
                    {preset && (
                      <a
                        href={preset.freeTierUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        Get Free Key <ExternalLink className="inline h-2.5 w-2.5" />
                      </a>
                    )}
                  </label>
                  <input
                    type="password"
                    className="swiss-input font-mono-tech text-xs"
                    placeholder={preset?.requiresKey ? 'Paste API key...' : 'Optional for local Ollama'}
                    value={slot.apiKey}
                    onChange={(e) => updateAISlot(slot.id, { apiKey: e.target.value, cooldownUntil: 0 })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase">Base Endpoint URL</label>
                  <input
                    className="swiss-input font-mono-tech text-xs"
                    value={slot.baseUrl}
                    onChange={(e) => updateAISlot(slot.id, { baseUrl: e.target.value })}
                  />
                </div>
              </div>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="text-neutral-600">{preset?.freeTierNote}</span>
                <div className="font-mono-tech flex items-center gap-3">
                  <span>OK: {slot.successCount}</span>
                  <span>Fail: {slot.failCount}</span>
                  {slot.lastLatencyMs ? <span>{slot.lastLatencyMs}ms</span> : null}
                </div>
              </div>

              {(testRes || slot.lastError) && (
                <div
                  className={`mt-2 border px-2.5 py-1 text-[11px] font-semibold ${
                    testRes?.ok
                      ? 'border-emerald-800 bg-emerald-50 text-emerald-900'
                      : 'border-red-800 bg-red-50 text-red-900'
                  }`}
                >
                  {testRes ? testRes.message : slot.lastError}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Live Failover Telemetry Log */}
      <div className="swiss-card p-4">
        <h3 className="mb-2 flex items-center gap-1.5 border-b-2 border-black pb-1.5 text-xs font-extrabold uppercase tracking-wider">
          <Activity className="h-4 w-4" /> AI Router &amp; Failover Telemetry Log
        </h3>
        {telemetry.length === 0 ? (
          <p className="text-xs text-neutral-600">
            No AI calls executed yet. Run bullet refinement or JD tailoring to observe live provider routing &amp; failover.
          </p>
        ) : (
          <div className="max-h-56 space-y-1 overflow-auto font-mono-tech text-[11px]">
            {telemetry.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between border-b border-neutral-200 py-1">
                <span>
                  <strong>[{t.status.toUpperCase()}]</strong> {t.task} → {t.slotLabel} ({t.model})
                </span>
                <span className="text-neutral-600">
                  {t.latencyMs}ms • {t.message}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
