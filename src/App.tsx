import React, { useMemo } from 'react';
import { Briefcase, Cpu, FileSpreadsheet, KeyRound, Radar, Target } from 'lucide-react';
import { AIVaultLayer } from './components/AIVaultLayer';
import { BuilderLayer } from './components/BuilderLayer';
import { JobRadarLayer } from './components/JobRadarLayer';
import { ResumePreviewSheet } from './components/ResumePreviewSheet';
import { TailorLayer } from './components/TailorLayer';
import { computeAtsAnalysis } from './lib/atsEngine';
import { useAppStore, type AppLayer } from './store/useAppStore';

export const App: React.FC = () => {
  const { activeLayer, setActiveLayer, resume, jobDescription, aiSlots, applications } = useAppStore();

  const ats = useMemo(() => computeAtsAnalysis(resume, jobDescription), [resume, jobDescription]);

  const now = Date.now();
  const readyAiCount = aiSlots.filter(
    (s) => s.enabled && (s.provider === 'ollama' || s.apiKey.trim().length > 0) && s.cooldownUntil <= now
  ).length;

  const layers: Array<{ id: AppLayer; step: string; title: string; icon: React.ReactNode }> = [
    { id: 'builder', step: 'L1', title: 'Universal Resume Studio', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'tailor', step: 'L2', title: 'JD Matcher & Suggestions', icon: <Target className="h-4 w-4" /> },
    { id: 'jobs', step: 'L3', title: 'Job Opportunity Radar', icon: <Radar className="h-4 w-4" /> },
    { id: 'ai-vault', step: 'L4', title: 'Multi-AI Failover Vault', icon: <KeyRound className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#f0f0e8] text-[#0a0a0a]">
      {/* Industrialist Swiss Top Bar */}
      <header className="no-print border-b-2 border-black bg-[#f7f7f2] px-4 py-3">
        <div className="mx-auto flex max-w-[1460px] flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="border-2 border-black bg-black px-2.5 py-1 font-mono-tech text-sm font-black tracking-tight text-white shadow-[2px_2px_0_#1d4ed8]">
              FORGE.CV
            </div>
            <div>
              <h1 className="text-sm font-black uppercase tracking-wide sm:text-base">
                Universal Resume Studio &amp; Job Radar
              </h1>
              <p className="font-mono-tech text-[11px] text-neutral-600">
                8 Templates • ATS + Anti-Hallucination Engine • Free-Tier Multi-AI Failover • Static GitHub Ready
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveLayer('tailor')}
              className="font-mono-tech border-1.5 border-black bg-[#fff085] px-2.5 py-1 text-xs font-black hover:bg-amber-300"
            >
              ATS MATCH: {ats.overallScore}%
            </button>
            <button
              type="button"
              onClick={() => setActiveLayer('jobs')}
              className="font-mono-tech flex items-center gap-1 border-1.5 border-black bg-white px-2.5 py-1 text-xs font-bold hover:bg-neutral-100"
            >
              <Briefcase className="h-3.5 w-3.5" /> TRACKED: {applications.length}
            </button>
            <button
              type="button"
              onClick={() => setActiveLayer('ai-vault')}
              className={`font-mono-tech flex items-center gap-1 border-1.5 border-black px-2.5 py-1 text-xs font-bold ${
                readyAiCount > 0 ? 'bg-emerald-200 text-emerald-950' : 'bg-neutral-200 text-neutral-800'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              {readyAiCount > 0 ? `AI POOL: ${readyAiCount} READY` : 'AI: OFFLINE RULES'}
            </button>
          </div>
        </div>

        {/* Multi-Layer Navigation Strip */}
        <nav className="mx-auto mt-3 flex max-w-[1460px] flex-wrap gap-2">
          {layers.map((layer) => {
            const active = activeLayer === layer.id;
            return (
              <button
                key={layer.id}
                type="button"
                onClick={() => setActiveLayer(layer.id)}
                className={`swiss-btn flex items-center gap-2 px-3.5 py-2 text-xs font-extrabold uppercase tracking-wide ${
                  active ? 'bg-blue-700 text-white' : 'bg-white text-black hover:bg-[#e5e5dd]'
                }`}
              >
                <span
                  className={`font-mono-tech border px-1 py-0.2 text-[10px] ${
                    active ? 'border-white bg-black text-white' : 'border-black bg-[#f0f0e8]'
                  }`}
                >
                  {layer.step}
                </span>
                {layer.icon}
                <span>{layer.title}</span>
              </button>
            );
          })}
        </nav>
      </header>

      {/* Main Multi-Layer Workspace */}
      <main className="mx-auto max-w-[1460px] p-4 print:max-w-none print:p-0">
        {activeLayer === 'builder' && <BuilderLayer />}
        {activeLayer === 'tailor' && <TailorLayer />}
        {activeLayer === 'jobs' && <JobRadarLayer />}
        {activeLayer === 'ai-vault' && <AIVaultLayer />}

        {/* Ensures Ctrl+P prints the live resume even when viewing Layer 2/3/4 */}
        {activeLayer !== 'builder' && (
          <div className="hidden print:block">
            <ResumePreviewSheet resume={resume} />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
