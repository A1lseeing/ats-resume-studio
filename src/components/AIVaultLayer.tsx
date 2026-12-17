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
    <div className="space-y-5 animate-layer-enter">
      <div className="studio-card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
              <KeyRound className="h-5 w-5 text-indigo-600" /> Multi-AI Free-Tier Failover Vault
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Configure multiple free-tier AI API keys in priority order. When Slot #1 hits rate limits (429), exhausts quota (402), or times out (&gt;16s), the router places it in cooldown and automatically promotes Slot #2, #3, #4.
            </p>
          </div>
          <button
            type="button"
            onClick={resetAllCooldowns}
            className="studio-btn border border-slate-200 bg-white px-3.5 py-2 text-xs text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Reset All Cooldowns
          </button>
        </div>

        <div className="mt-4 flex items-center gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2.5 text-xs text-emerald-900">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
          <span>
            <strong>Zero-Server Privacy:</strong> Your keys remain strictly in your browser&apos;s `localStorage` and are never uploaded to GitHub or any backend.
          </span>
        </div>
      </div>

      <div className="studio-card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-xs font-bold uppercase tracking-wider text-slate-600">Add Provider Slot:</span>
          <select
            className="studio-input w-64 text-xs font-medium"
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
            className="studio-btn bg-slate-900 px-3.5 py-2 text-xs text-white hover:bg-slate-800"
          >
            <Plus className="h-3.5 w-3.5" /> Add Slot
          </button>
        </div>

        <div className="font-mono-tech rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
          Ready:{' '}
          {
            sortedSlots.filter(
              (s) => s.enabled && (s.provider === 'ollama' || s.apiKey.trim().length > 0) && s.cooldownUntil <= now
            ).length
          }{' '}
          / {sortedSlots.length}
        </div>
      </div>

      <div className="space-y-3">
        {sortedSlots.map((slot, idx) => {
          const preset = PROVIDER_PRESETS.find((p) => p.provider === slot.provider);
          const coolingSecs = slot.cooldownUntil > now ? Math.ceil((slot.cooldownUntil - now) / 1000) : 0;
          const testRes = testResults[slot.id];

          return (
            <div key={slot.id} className="studio-card p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-lg bg-indigo-50 px-2.5 py-1 font-mono-tech text-xs font-bold text-indigo-700">
                    #{idx + 1}
                  </span>
                  <input
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-900 focus:border-indigo-500 focus:outline-none"
                    value={slot.label}
                    onChange={(e) => updateAISlot(slot.id, { label: e.target.value })}
                  />
                  {coolingSecs > 0 ? (
                    <span className="rounded-full bg-rose-50 px-2.5 py-0.5 font-mono-tech text-[11px] font-bold text-rose-700">
                      COOLDOWN ({coolingSecs}s)
                    </span>
                  ) : slot.enabled && (slot.provider === 'ollama' || slot.apiKey.trim()) ? (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 font-mono-tech text-[11px] font-bold text-emerald-700">
                      READY
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-mono-tech text-[11px] font-semibold text-slate-500">
                      NEEDS KEY
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5">
                  <label className="mr-2 flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                    <input
                      type="checkbox"
                      checked={slot.enabled}
                      onChange={(e) => updateAISlot(slot.id, { enabled: e.target.checked })}
                      className="accent-indigo-600"
                    />
                    Enabled
                  </label>
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => moveAISlotPriority(slot.id, -1)}
                    className="studio-btn border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-30"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sortedSlots.length - 1}
                    onClick={() => moveAISlotPriority(slot.id, 1)}
                    className="studio-btn border border-slate-200 bg-white p-1.5 text-slate-600 disabled:opacity-30"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={testingId === slot.id || (preset?.requiresKey && !slot.apiKey.trim())}
                    onClick={() => handleTest(slot.id)}
                    className="studio-btn bg-indigo-600 px-3 py-1.5 text-[11px] text-white hover:bg-indigo-700"
                  >
                    <Zap className="h-3 w-3" /> {testingId === slot.id ? 'Testing...' : 'Test'}
                  </button>
                  <button
                    type="button"
                    onClick={() => removeAISlot(slot.id)}
                    className="studio-btn border border-slate-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Model ID</label>
                  <input
                    className="studio-input font-mono-tech text-xs"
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
                  <label className="mb-1 flex items-center justify-between text-[11px] font-bold uppercase text-slate-500">
                    <span>Free-Tier API Key</span>
                    {preset && (
                      <a href={preset.freeTierUrl} target="_blank" rel="noreferrer" className="text-indigo-600 hover:underline">
                        Get Key <ExternalLink className="inline h-2.5 w-2.5" />
                      </a>
                    )}
                  </label>
                  <input
                    type="password"
                    className="studio-input font-mono-tech text-xs"
                    placeholder={preset?.requiresKey ? 'Paste API key...' : 'Optional for local Ollama'}
                    value={slot.apiKey}
                    onChange={(e) => updateAISlot(slot.id, { apiKey: e.target.value, cooldownUntil: 0 })}
                  />
                </div>

                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Base Endpoint URL</label>
                  <input
                    className="studio-input font-mono-tech text-xs"
                    value={slot.baseUrl}
                    onChange={(e) => updateAISlot(slot.id, { baseUrl: e.target.value })}
                  />
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
                <span>{preset?.freeTierNote}</span>
                <div className="font-mono-tech flex items-center gap-3">
                  <span>OK: {slot.successCount}</span>
                  <span>Fail: {slot.failCount}</span>
                  {slot.lastLatencyMs ? <span>{slot.lastLatencyMs}ms</span> : null}
                </div>
              </div>

              {(testRes || slot.lastError) && (
                <div
                  className={`mt-2.5 rounded-lg border px-3 py-1.5 text-[11px] font-semibold ${
                    testRes?.ok
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-rose-200 bg-rose-50 text-rose-800'
                  }`}
                >
                  {testRes ? testRes.message : slot.lastError}
                </div>
              )}
            </div>
          );
        })}
      </div>

      <div className="studio-card p-5">
        <h3 className="mb-2.5 flex items-center gap-1.5 border-b border-slate-100 pb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
          <Activity className="h-4 w-4 text-indigo-600" /> AI Router &amp; Failover Telemetry Log
        </h3>
        {telemetry.length === 0 ? (
          <p className="text-xs text-slate-500">
            No AI calls executed yet. Run bullet refinement or JD tailoring to observe live provider routing &amp; failover.
          </p>
        ) : (
          <div className="max-h-56 space-y-1.5 overflow-auto font-mono-tech text-[11px]">
            {telemetry.map((t) => (
              <div key={t.id} className="flex flex-wrap items-center justify-between rounded-lg bg-slate-50 px-3 py-1.5">
                <span className="text-slate-800">
                  <strong>[{t.status.toUpperCase()}]</strong> {t.task} → {t.slotLabel} ({t.model})
                </span>
                <span className="text-slate-500">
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
