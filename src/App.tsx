import React, { useMemo } from 'react';
import { Briefcase, Cpu, FileSpreadsheet, KeyRound, Radar, Sparkles, Target } from 'lucide-react';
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

  const layers: Array<{ id: AppLayer; title: string; subtitle: string; icon: React.ReactNode }> = [
    { id: 'builder', title: 'Resume Studio', subtitle: '8 Templates', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'tailor', title: 'JD Matcher & Tailor', subtitle: `${ats.overallScore}% Score`, icon: <Target className="h-4 w-4" /> },
    { id: 'jobs', title: 'Job Discovery Hub', subtitle: 'In-App Feeds', icon: <Radar className="h-4 w-4" /> },
    { id: 'ai-vault', title: 'AI Failover Vault', subtitle: `${readyAiCount} Ready`, icon: <KeyRound className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen bg-[#f4f6fb] text-slate-900">
      {/* Sleek Sticky Glass/Slate Header */}
      <header className="no-print sticky top-0 z-40 border-b border-slate-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1460px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-blue-600 text-white shadow-sm">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                  FORGE.CV
                </h1>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  STUDIO
                </span>
              </div>
              <p className="text-[11px] text-slate-500">
                Universal Resume Builder • In-App Job Discovery • Multi-AI Failover
              </p>
            </div>
          </div>

          {/* Segmented Layer Navigation */}
          <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-slate-200 bg-slate-100/90 p-1">
            {layers.map((layer) => {
              const active = activeLayer === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setActiveLayer(layer.id)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 ${
                    active
                      ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  {layer.icon}
                  <span>{layer.title}</span>
                  <span
                    className={`hidden rounded-full px-1.5 py-0.2 font-mono-tech text-[10px] sm:inline-block ${
                      active ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-200/80 text-slate-600'
                    }`}
                  >
                    {layer.subtitle}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Compact Live Status Pills */}
          <div className="hidden items-center gap-2 lg:flex">
            <button
              type="button"
              onClick={() => setActiveLayer('jobs')}
              className="studio-btn rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 hover:bg-slate-50"
            >
              <Briefcase className="h-3.5 w-3.5 text-indigo-600" /> {applications.length} Saved
            </button>
            <button
              type="button"
              onClick={() => setActiveLayer('ai-vault')}
              className={`studio-btn rounded-full px-3 py-1 text-xs ${
                readyAiCount > 0
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              {readyAiCount > 0 ? `${readyAiCount} AI Ready` : 'Offline Rules'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace with Smooth Layer Transitions */}
      <main className="mx-auto max-w-[1460px] p-4 sm:p-5 print:max-w-none print:p-0">
        {activeLayer === 'builder' && <BuilderLayer />}
        {activeLayer === 'tailor' && <TailorLayer />}
        {activeLayer === 'jobs' && <JobRadarLayer />}
        {activeLayer === 'ai-vault' && <AIVaultLayer />}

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
