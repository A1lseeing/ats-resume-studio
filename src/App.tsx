import React, { useMemo } from 'react';
import {
  Briefcase,
  Compass,
  FileSpreadsheet,
  Home,
  LogIn,
  Moon,
  Radar,
  Sparkles,
  Sun,
  Target,
  UserCheck,
} from 'lucide-react';
import { BuilderLayer } from './components/BuilderLayer';
import { CareerGuideLayer } from './components/CareerGuideLayer';
import { CoverPage } from './components/CoverPage';
import { JobRadarLayer } from './components/JobRadarLayer';
import { LoginPage } from './components/LoginPage';
import { ResumePreviewSheet } from './components/ResumePreviewSheet';
import { TailorLayer } from './components/TailorLayer';
import { computeAtsAnalysis } from './lib/atsEngine';
import { useAppStore, type AppLayer } from './store/useAppStore';

export const App: React.FC = () => {
  const {
    activeLayer,
    setActiveLayer,
    theme,
    toggleTheme,
    resume,
    jobDescription,
    applications,
    currentUser,
  } = useAppStore();

  const ats = useMemo(() => computeAtsAnalysis(resume, jobDescription), [resume, jobDescription]);

  const workspaceLayers: Array<{ id: AppLayer; title: string; subtitle?: string; icon: React.ReactNode }> = currentUser
    ? [
        { id: 'home', title: 'Home', icon: <Home className="h-4 w-4" /> },
        { id: 'builder', title: 'Studio', subtitle: '8 Themes', icon: <FileSpreadsheet className="h-4 w-4" /> },
        { id: 'tailor', title: 'JD Tailor', subtitle: `${ats.overallScore}%`, icon: <Target className="h-4 w-4" /> },
        { id: 'jobs', title: 'Jobs', subtitle: 'IN + Global', icon: <Radar className="h-4 w-4" /> },
        { id: 'guide', title: 'Career Guide', icon: <Compass className="h-4 w-4" /> },
      ]
    : [{ id: 'home', title: 'Home', icon: <Home className="h-4 w-4" /> }];

  const renderBody = () => {
    if (activeLayer === 'home') return <CoverPage />;
    if (activeLayer === 'auth' || !currentUser) return <LoginPage />;
    if (activeLayer === 'builder') return <BuilderLayer />;
    if (activeLayer === 'tailor') return <TailorLayer />;
    if (activeLayer === 'jobs') return <JobRadarLayer />;
    if (activeLayer === 'guide') return <CareerGuideLayer />;
    return <CoverPage />;
  };

  return (
    <div data-theme={theme} className="themed-ui min-h-screen transition-colors duration-300">
      {/* Frosted Translucent Glass Sticky Header */}
      <header className="no-print studio-header sticky top-0 z-40">
        <div className="mx-auto flex max-w-[1480px] flex-wrap items-center justify-between gap-3 px-4 py-3">
          <button
            type="button"
            onClick={() => setActiveLayer('home')}
            className="group flex items-center gap-3 text-left transition-opacity hover:opacity-90"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-[#0f766e] to-[#0369a1] text-white shadow-sm transition-transform duration-300 group-hover:scale-105">
              <Sparkles className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-extrabold tracking-tight text-slate-900 sm:text-base">
                  folioAI
                </span>
                <span className="rounded-full bg-teal-500/15 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                  STUDIO
                </span>
              </div>
              <p className="hidden text-[11px] text-slate-500 sm:block">
                Universal Resume Studio • Career Guide • India &amp; Global Jobs
              </p>
            </div>
          </button>

          {/* Segmented Glass Navigation — Workspace tabs appear after login */}
          <nav className="flex flex-wrap items-center gap-1 rounded-xl border border-white/60 bg-white/45 p-1 backdrop-blur-md">
            {workspaceLayers.map((layer) => {
              const active = activeLayer === layer.id;
              return (
                <button
                  key={layer.id}
                  type="button"
                  onClick={() => setActiveLayer(layer.id)}
                  className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-all duration-200 active:scale-[0.97] ${
                    active
                      ? 'bg-white text-teal-800 shadow-sm ring-1 ring-teal-500/20'
                      : 'text-slate-600 hover:bg-white/60 hover:text-slate-900'
                  }`}
                >
                  {layer.icon}
                  <span>{layer.title}</span>
                  {layer.subtitle && (
                    <span
                      className={`hidden rounded-full px-1.5 py-0.2 font-mono-tech text-[10px] sm:inline-block ${
                        active ? 'bg-teal-500/15 text-teal-800' : 'bg-slate-200/70 text-slate-600'
                      }`}
                    >
                      {layer.subtitle}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Saved Jobs Pill (post-login only) + Theme Toggle + Sign In / Account */}
          <div className="flex items-center gap-2">
            {currentUser && (
              <button
                type="button"
                onClick={() => setActiveLayer('jobs')}
                className="studio-btn hidden rounded-full border border-slate-200 bg-white px-3 py-1 text-xs text-slate-700 hover:bg-slate-50 lg:inline-flex"
              >
                <Briefcase className="h-3.5 w-3.5 text-teal-600" /> {applications.length} Saved
              </button>
            )}

            <button
              type="button"
              onClick={toggleTheme}
              title={theme === 'light' ? 'Switch to Eye-Comfort Dark Mode' : 'Switch to Light Mode'}
              className="studio-btn border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
            >
              {theme === 'light' ? <Moon className="h-3.5 w-3.5 text-teal-700" /> : <Sun className="h-3.5 w-3.5 text-amber-400" />}
              <span className="hidden sm:inline">{theme === 'light' ? 'Dark' : 'Light'}</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveLayer('auth')}
              className={`studio-btn px-3.5 py-1.5 text-xs ${
                activeLayer === 'auth'
                  ? 'bg-slate-900 text-white'
                  : currentUser
                    ? 'border border-emerald-300/60 bg-emerald-500/15 text-emerald-800 hover:bg-emerald-500/25'
                    : 'btn-sheen bg-gradient-to-r from-[#0f766e] to-[#0369a1] text-white'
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

      {/* Main Workspace */}
      <main className="mx-auto max-w-[1480px] p-4 sm:p-5 print:max-w-none print:p-0">
        {renderBody()}

        {currentUser && activeLayer !== 'builder' && (
          <div className="hidden print:block">
            <ResumePreviewSheet resume={resume} />
          </div>
        )}
      </main>
    </div>
  );
};

export default App;
