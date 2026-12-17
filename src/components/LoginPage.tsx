import React, { useRef, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  UserPlus,
} from 'lucide-react';
import { useAppStore } from '../store/useAppStore';
import { MagneticButton, MagneticGlassCard } from './Magnetic';

export const LoginPage: React.FC = () => {
  const {
    currentUser,
    savedResumes,
    applications,
    aiSlots,
    signIn,
    signUp,
    signOut,
    saveCurrentResumeAs,
    loadSavedResume,
    deleteSavedResume,
    exportAccountBundle,
    importAccountBundle,
    setActiveLayer,
  } = useAppStore();

  const [mode, setMode] = useState<'signin' | 'signup'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [cvTitle, setCvTitle] = useState('');
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const handleAuthSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = mode === 'signup' ? signUp({ name, email, password }) : signIn({ email, password });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setPassword('');
    }
  };

  const handleExportBackup = () => {
    const content = exportAccountBundle();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(currentUser?.name || 'cv-vault-guest').replace(/\s+/g, '_')}.forge-account.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ ok: true, text: 'Account backup downloaded (.forge-account.json).' });
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    const res = importAccountBundle(text);
    setFeedback({ ok: res.ok, text: res.message });
    e.target.value = '';
  };

  const armedAiCount = aiSlots.filter((s) => s.enabled && (s.provider === 'ollama' || s.apiKey.trim().length > 0)).length;

  return (
    <div className="relative mx-auto max-w-5xl space-y-6 py-4 animate-layer-enter">
      {/* Translucent floating ambient orbs behind glass auth cards */}
      <div
        aria-hidden="true"
        className="animate-ambient-1 pointer-events-none absolute -left-16 top-4 h-72 w-72 rounded-full bg-indigo-400/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-ambient-2 pointer-events-none absolute -right-12 bottom-6 h-80 w-80 rounded-full bg-sky-400/25 blur-3xl"
      />

      <input
        ref={backupInputRef}
        type="file"
        accept=".json"
        onChange={handleImportBackup}
        className="hidden"
      />

      {!currentUser ? (
        <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          {/* Left: Magnetic Transparent Glass Login / Sign Up Card */}
          <MagneticGlassCard tiltStrength={3} glowColor="rgba(79, 70, 229, 0.16)" className="p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                  {mode === 'signin' ? 'Sign In to Your CV Vault' : 'Create Your Free Vault Account'}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  Save multiple tailored resumes, cover letters, tracked jobs, and AI keys per profile.
                </p>
              </div>
              <div className="animate-float-slow flex h-11 w-11 items-center justify-center rounded-2xl border border-white/80 bg-indigo-500/15 text-indigo-700 backdrop-blur-xs">
                {mode === 'signin' ? <LogIn className="h-5 w-5" /> : <UserPlus className="h-5 w-5" />}
              </div>
            </div>

            <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/70 bg-white/50 p-1 backdrop-blur-xs">
              <button
                type="button"
                onClick={() => {
                  setMode('signin');
                  setFeedback(null);
                }}
                className={`rounded-lg py-2 text-xs font-bold transition-all duration-200 ${
                  mode === 'signin' ? 'bg-white/95 text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('signup');
                  setFeedback(null);
                }}
                className={`rounded-lg py-2 text-xs font-bold transition-all duration-200 ${
                  mode === 'signup' ? 'bg-white/95 text-indigo-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-4">
              {mode === 'signup' && (
                <div className="animate-modal-enter">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Full Name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      className="studio-input pl-9"
                      placeholder="Aarav Mehta"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="email"
                    className="studio-input pl-9"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-slate-700">Password</label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type={showPass ? 'text' : 'password'}
                    className="studio-input pl-9 pr-10"
                    placeholder="Minimum 4 characters"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-slate-700"
                  >
                    {showPass ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {feedback && (
                <div
                  className={`animate-modal-enter rounded-xl border px-3.5 py-2.5 text-xs font-semibold backdrop-blur-xs ${
                    feedback.ok
                      ? 'border-emerald-200/80 bg-emerald-50/80 text-emerald-800'
                      : 'border-rose-200/80 bg-rose-50/80 text-rose-800'
                  }`}
                >
                  {feedback.text}
                </div>
              )}

              <MagneticButton
                type="submit"
                strength={0.18}
                className="studio-btn btn-sheen btn-arrow-slide w-full bg-gradient-to-r from-[#004f90] to-indigo-600 py-3 text-sm font-bold text-white shadow-md shadow-indigo-600/20"
              >
                <span>{mode === 'signin' ? 'Sign In & Open Vault' : 'Create Account & Save Vault'}</span>
                <ArrowRight className="arrow-icon h-4 w-4" />
              </MagneticButton>
            </form>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-white/60 pt-4">
              <MagneticButton
                type="button"
                strength={0.25}
                onClick={() => setActiveLayer('builder')}
                className="studio-btn border border-white/80 bg-white/65 px-3.5 py-1.5 text-xs text-slate-700 hover:bg-white/90"
              >
                Continue as Guest
              </MagneticButton>
              <MagneticButton
                type="button"
                strength={0.25}
                onClick={() => backupInputRef.current?.click()}
                className="studio-btn border border-white/80 bg-white/55 px-3.5 py-1.5 text-xs text-slate-700 hover:bg-white/90"
              >
                <Upload className="h-3.5 w-3.5" /> Restore Backup
              </MagneticButton>
            </div>
          </MagneticGlassCard>

          {/* Right: Translucent Glass Vault Benefits + Quick Snapshot */}
          <div className="space-y-4">
            <MagneticGlassCard tiltStrength={2.5} glowColor="rgba(16, 185, 129, 0.14)" className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                Zero-Server Privacy &amp; Portable Sync
              </div>
              <p className="text-xs leading-relaxed text-slate-600">
                Your resumes, saved jobs, and AI keys stay inside your browser per account—never exposed on public GitHub servers. Export a single `.forge-account.json` backup anytime to move between devices.
              </p>

              <div className="grid grid-cols-3 gap-2.5 pt-2">
                <div className="studio-panel p-3 text-center">
                  <div className="font-mono-tech text-lg font-extrabold text-indigo-700">{savedResumes.length}</div>
                  <div className="text-[11px] font-medium text-slate-600">Saved CVs</div>
                </div>
                <div className="studio-panel p-3 text-center">
                  <div className="font-mono-tech text-lg font-extrabold text-emerald-700">{applications.length}</div>
                  <div className="text-[11px] font-medium text-slate-600">Tracked Jobs</div>
                </div>
                <div className="studio-panel p-3 text-center">
                  <div className="font-mono-tech text-lg font-extrabold text-amber-700">{armedAiCount}</div>
                  <div className="text-[11px] font-medium text-slate-600">AI Keys</div>
                </div>
              </div>
            </MagneticGlassCard>

            <MagneticGlassCard tiltStrength={2.5} glowColor="rgba(14, 165, 233, 0.14)" className="p-6 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Quick Save Current Resume Locally
              </h3>
              <div className="flex gap-2">
                <input
                  className="studio-input text-xs"
                  placeholder="Version name (e.g. Tech Master CV)..."
                  value={cvTitle}
                  onChange={(e) => setCvTitle(e.target.value)}
                />
                <MagneticButton
                  type="button"
                  strength={0.22}
                  onClick={() => {
                    saveCurrentResumeAs(cvTitle);
                    setCvTitle('');
                    setFeedback({ ok: true, text: 'Saved current resume snapshot!' });
                  }}
                  className="studio-btn shrink-0 bg-slate-900 px-3.5 py-2 text-xs text-white hover:bg-slate-800"
                >
                  <Plus className="h-3.5 w-3.5" /> Save
                </MagneticButton>
              </div>
            </MagneticGlassCard>
          </div>
        </div>
      ) : (
        /* Signed-In User Glass Vault Dashboard */
        <div className="relative z-10 space-y-5">
          <MagneticGlassCard tiltStrength={2} glowColor="rgba(79, 70, 229, 0.12)" className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="animate-float-slow flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#004f90] to-indigo-600 text-base font-extrabold text-white shadow-sm">
                  {currentUser.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join('')}
                </div>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">{currentUser.name}</h2>
                  <p className="text-xs text-slate-600">
                    {currentUser.email} • Member since {currentUser.createdAt}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <MagneticButton
                  type="button"
                  onClick={handleExportBackup}
                  className="studio-btn border border-white/80 bg-white/70 px-3.5 py-2 text-xs text-slate-700 hover:bg-white"
                >
                  <Download className="h-3.5 w-3.5" /> Export Backup
                </MagneticButton>
                <MagneticButton
                  type="button"
                  onClick={() => backupInputRef.current?.click()}
                  className="studio-btn border border-white/80 bg-white/70 px-3.5 py-2 text-xs text-slate-700 hover:bg-white"
                >
                  <Upload className="h-3.5 w-3.5" /> Import Backup
                </MagneticButton>
                <MagneticButton
                  type="button"
                  onClick={signOut}
                  className="studio-btn border border-rose-200/80 bg-rose-50/80 px-3.5 py-2 text-xs text-rose-700 hover:bg-rose-100"
                >
                  <LogOut className="h-3.5 w-3.5" /> Sign Out
                </MagneticButton>
              </div>
            </div>
          </MagneticGlassCard>

          {feedback && (
            <div
              className={`animate-modal-enter rounded-xl border px-4 py-2.5 text-xs font-semibold backdrop-blur-md ${
                feedback.ok
                  ? 'border-emerald-200/80 bg-emerald-50/80 text-emerald-800'
                  : 'border-rose-200/80 bg-rose-50/80 text-rose-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          <div className="studio-card flex flex-wrap items-center justify-between gap-3 p-5">
            <div className="flex flex-1 items-center gap-2 min-w-[240px]">
              <input
                className="studio-input text-xs"
                placeholder="Save current Studio CV as (e.g. Cloud Engineer - AWS, Gov Analyst CV)..."
                value={cvTitle}
                onChange={(e) => setCvTitle(e.target.value)}
              />
              <MagneticButton
                type="button"
                onClick={() => {
                  saveCurrentResumeAs(cvTitle);
                  setCvTitle('');
                  setFeedback({ ok: true, text: 'Resume saved to your account vault.' });
                }}
                className="studio-btn btn-sheen shrink-0 bg-indigo-600 px-4 py-2 text-xs text-white hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" /> Save Current CV
              </MagneticButton>
            </div>

            <div className="flex gap-2">
              <MagneticButton
                type="button"
                onClick={() => setActiveLayer('jobs')}
                className="studio-btn border border-white/80 bg-white/65 px-3 py-2 text-xs text-slate-700"
              >
                <BookmarkCheck className="h-3.5 w-3.5 text-indigo-600" /> {applications.length} Saved Jobs
              </MagneticButton>
              <MagneticButton
                type="button"
                onClick={() => setActiveLayer('ai-vault')}
                className="studio-btn border border-white/80 bg-white/65 px-3 py-2 text-xs text-slate-700"
              >
                <KeyRound className="h-3.5 w-3.5 text-amber-600" /> {armedAiCount} AI Keys
              </MagneticButton>
            </div>
          </div>

          <div className="studio-card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileSpreadsheet className="h-4 w-4 text-indigo-600" /> My Saved Resumes ({savedResumes.length})
            </h3>
            {savedResumes.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No saved resume snapshots yet. Click <strong>&ldquo;Save Current CV&rdquo;</strong> above to store versions for different jobs.
              </p>
            ) : (
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-3">
                {savedResumes.map((item, idx) => (
                  <div
                    key={item.id}
                    style={{ animationDelay: `${idx * 60}ms` }}
                    className="studio-panel animate-stagger flex flex-col justify-between p-4"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-indigo-700">
                          {item.templateId}
                        </span>
                        <span className="text-[10px] text-slate-400">{item.updatedAt}</span>
                      </div>
                      <div className="mt-2 text-sm font-bold text-slate-900">{item.title}</div>
                      <div className="text-xs text-slate-500">{item.targetRole || 'General Resume'}</div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                      <MagneticButton
                        type="button"
                        onClick={() => {
                          loadSavedResume(item.id);
                          setActiveLayer('builder');
                        }}
                        className="studio-btn btn-arrow-slide bg-indigo-600 px-3 py-1.5 text-xs text-white hover:bg-indigo-700"
                      >
                        Load in Studio <ArrowRight className="arrow-icon h-3 w-3" />
                      </MagneticButton>
                      <button
                        type="button"
                        onClick={() => deleteSavedResume(item.id)}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        title="Delete saved CV"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
