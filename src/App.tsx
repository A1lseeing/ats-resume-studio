import React, { useMemo } from 'react';
import { Briefcase, Cpu, FileSpreadsheet, Home, KeyRound, LogIn, Radar, Sparkles, Target, UserCheck } from 'lucide-react';
import { AIVaultLayer } from './components/AIVaultLayer';
import { BuilderLayer } from './components/BuilderLayer';
import { CoverPage } from './components/CoverPage';
import { JobRadarLayer } from './components/JobRadarLayer';
import { LoginPage } from './components/LoginPage';
import { ResumePreviewSheet } from './components/ResumePreviewSheet';
import { TailorLayer } from './components/TailorLayer';
import { computeAtsAnalysis } from './lib/atsEngine';
import { useAppStore, type AppLayer } from './store/useAppStore';

export const App: React.FC = () => {
  const { activeLayer, setActiveLayer, resume, jobDescription, aiSlots, applications, currentUser } = useAppStore();

  const ats = useMemo(() => computeAtsAnalysis(resume, jobDescription), [resume, jobDescription]);

  const now = Date.now();
  const readyAiCount = aiSlots.filter(
    (s) => s.enabled && (s.provider === 'ollama' || s.apiKey.trim().length > 0) && s.cooldownUntil <= now
  ).length;

  const layers: Array<{ id: AppLayer; title: string; subtitle?: string; icon: React.ReactNode }> = [
    { id: 'home', title: 'Home', icon: <Home className="h-4 w-4" /> },
    { id: 'builder', title: 'Studio', subtitle: '8 Templates', icon: <FileSpreadsheet className="h-4 w-4" /> },
    { id: 'tailor', title: 'JD Tailor', subtitle: `${ats.overallScore}%`, icon: <Target className="h-4 w-4" /> },
    { id: 'jobs', title: 'Jobs', subtitle: 'Live', icon: <Radar className="h-4 w-4" /> },
    { id: 'ai-vault', title: 'AI Vault', subtitle: `${readyAiCount} Ready`, icon: <KeyRound className="h-4 w-4" /> },
  ];

  return (
    <div className="min-h-screen text-slate-900">
      {/* Frosted Translucent Glass Sticky Header */}
      <header className="no-print sticky top-0 z-40 border-b border-white/70 bg-white/65 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1460px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setActiveLayer('home')}
            className="group flex items-center gap-3 text-left transition-opacity hover:opacity-90"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#004f90] to-indigo-600 text-white shadow-sm transition-transform duration-200 group-hover:scale-105">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                  folioAI
                </span>
                <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[10px] font-bold text-indigo-700">
                  CV STUDIO
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Universal Resume Builder • In-App Job Discovery • Multi-AI Failover
              </p>
            </div>
          </button>

          {/* Segmented Glass Layer Navigation */}
          <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-white/80 bg-white/50 p-1 backdrop-blur-md">
            {layers.map((layer) => {
              const active = activeLayer === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setActiveLayer(layer.id)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.97] ${
                    active
                      ? 'bg-white text-indigo-700 shadow-sm ring-1 ring-slate-200/80'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  {layer.icon}
                  <span>{layer.title}</span>
                  {layer.subtitle && (
                    <span
                      className={`hidden rounded-full px-1.5 py-0.2 font-mono-tech text-[10px] sm:inline-block ${
                        active ? 'bg-indigo-50 text-indigo-700' : 'bg-slate-200/80 text-slate-600'
                      }`}
                    >
                      {layer.subtitle}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Compact Live Status Pills + Login Button */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveLayer('jobs')}
              className="studio-btn hidden rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 hover:bg-slate-50 lg:inline-flex"
            >
              <Briefcase className="h-3.5 w-3.5 text-indigo-600" /> {applications.length} Saved
            </button>
            <button
              type="button"
              onClick={() => setActiveLayer('ai-vault')}
              className={`studio-btn hidden rounded-full px-3 py-1 text-xs lg:inline-flex ${
                readyAiCount > 0
                  ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                  : 'bg-slate-100 text-slate-600'
              }`}
            >
              <Cpu className="h-3.5 w-3.5" />
              {readyAiCount > 0 ? `${readyAiCount} AI Ready` : 'Offline Rules'}
            </button>
            <button
              type="button"
              onClick={() => setActiveLayer('auth')}
              className={`studio-btn px-3.5 py-1.5 text-xs ${
                activeLayer === 'auth'
                  ? 'bg-slate-900 text-white'
                  : currentUser
                    ? 'border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
                    : 'btn-sheen bg-indigo-600 text-white hover:bg-indigo-700'
              }`}
            >
              {currentUser ? (
                <>
                  <UserCheck className="h-3.5 w-3.5" />
                  <span>{currentUser.name.split(' ')[0]}</span>
                </>
              ) : (
                <>
                  <LogIn className="h-3.5 w-3.5" />
                  <span>Sign In</span>
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Workspace with Smooth Layer Transitions */}
      <main className="mx-auto max-w-[1460px] p-4 sm:p-5 print:max-w-none print:p-0">
        {activeLayer === 'home' && <CoverPage />}
        {activeLayer === 'builder' && <BuilderLayer />}
        {activeLayer === 'tailor' && <TailorLayer />}
        {activeLayer === 'jobs' && <JobRadarLayer />}
        {activeLayer === 'ai-vault' && <AIVaultLayer />}
        {activeLayer === 'auth' && <LoginPage />}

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
