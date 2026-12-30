import React, { useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  KeyRound,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MailCheck,
  Plus,
  RefreshCw,
  Settings2,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  UserPlus,
  Wand2,
} from 'lucide-react';
import {
  loadEmailJsConfig,
  saveEmailJsConfig,
  sendEmailVerificationCode,
  type EmailJsConfig,
} from '../lib/emailVerify';
import { useAppStore } from '../store/useAppStore';
import { MagneticButton, MagneticGlassCard } from './Magnetic';

interface PendingVerification {
  name: string;
  email: string;
  password: string;
  expectedCode: string;
  expiresAt: number;
  sentVia: 'emailjs' | 'local-fallback';
}

interface PendingPasswordReset {
  email: string;
  expectedCode: string;
  expiresAt: number;
  sentVia: 'emailjs' | 'local-fallback';
}

export const LoginPage: React.FC = () => {
  const {
    currentUser,
    savedResumes,
    applications,
    isEmailRegistered,
    signIn,
    signUp,
    resetPassword,
    signOut,
    saveCurrentResumeAs,
    loadSavedResume,
    deleteSavedResume,
    exportAccountBundle,
    importAccountBundle,
    setActiveLayer,
  } = useAppStore();

  const [mode, setMode] = useState<'signin' | 'signup' | 'forgot'>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // Email verification step state
  const [pendingVerify, setPendingVerify] = useState<PendingVerification | null>(null);
  const [pendingReset, setPendingReset] = useState<PendingPasswordReset | null>(null);
  const [codeInput, setCodeInput] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [showEmailSettings, setShowEmailSettings] = useState(false);
  const [emailJsCfg, setEmailJsCfg] = useState<EmailJsConfig>(() => loadEmailJsConfig());

  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [cvTitle, setCvTitle] = useState('');
  const backupInputRef = useRef<HTMLInputElement | null>(null);

  const handleSignInSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const res = signIn({ email, password });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setPassword('');
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim() || !cleanEmail.includes('@') || password.length < 4) {
      setFeedback({ ok: false, text: 'Enter your name, a valid email, and a password (min 4 characters).' });
      return;
    }
    if (isEmailRegistered(cleanEmail)) {
      setFeedback({ ok: false, text: 'An account with this email already exists. Please sign in.' });
      return;
    }

    setSendingCode(true);
    setFeedback(null);
    try {
      const res = await sendEmailVerificationCode({
        toEmail: cleanEmail,
        toName: name.trim(),
        config: emailJsCfg,
      });

      setPendingVerify({
        name: name.trim(),
        email: cleanEmail,
        password,
        expectedCode: res.code,
        expiresAt: Date.now() + 10 * 60 * 1000,
        sentVia: res.sentVia,
      });
      setCodeInput('');
      setFeedback({
        ok: res.ok,
        text:
          res.sentVia === 'emailjs'
            ? res.message
            : `${res.message} Demo code: ${res.code} (configure EmailJS below to email real inboxes).`,
      });
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyAndCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingVerify) return;
    if (Date.now() > pendingVerify.expiresAt) {
      setFeedback({ ok: false, text: 'Verification code expired. Please resend a new code.' });
      return;
    }
    if (codeInput.trim() !== pendingVerify.expectedCode) {
      setFeedback({ ok: false, text: 'Incorrect 6-digit verification code. Please check and try again.' });
      return;
    }

    const res = signUp({
      name: pendingVerify.name,
      email: pendingVerify.email,
      password: pendingVerify.password,
    });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setPendingVerify(null);
      setPassword('');
      setCodeInput('');
    }
  };

  const handleSendResetCode = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail.includes('@')) {
      setFeedback({ ok: false, text: 'Enter the email address associated with your folioAI account.' });
      return;
    }
    if (!isEmailRegistered(cleanEmail)) {
      setFeedback({ ok: false, text: 'No folioAI account was found for that email on this browser.' });
      return;
    }

    setSendingCode(true);
    setFeedback(null);
    try {
      const res = await sendEmailVerificationCode({
        toEmail: cleanEmail,
        toName: 'folioAI Member',
        config: emailJsCfg,
      });

      setPendingReset({
        email: cleanEmail,
        expectedCode: res.code,
        expiresAt: Date.now() + 10 * 60 * 1000,
        sentVia: res.sentVia,
      });
      setCodeInput('');
      setNewPassword('');
      setFeedback({
        ok: res.ok,
        text:
          res.sentVia === 'emailjs'
            ? res.message
            : `${res.message} Demo reset code: ${res.code}`,
      });
    } finally {
      setSendingCode(false);
    }
  };

  const handleVerifyAndResetPassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingReset) return;
    if (Date.now() > pendingReset.expiresAt) {
      setFeedback({ ok: false, text: 'Reset code expired. Please request a new code.' });
      return;
    }
    if (codeInput.trim() !== pendingReset.expectedCode) {
      setFeedback({ ok: false, text: 'Incorrect 6-digit verification code. Please check and try again.' });
      return;
    }

    const res = resetPassword({ email: pendingReset.email, newPassword });
    setFeedback({ ok: res.ok, text: res.message });
    if (res.ok) {
      setPendingReset(null);
      setCodeInput('');
      setNewPassword('');
      setPassword('');
      setMode('signin');
    }
  };

  const handleExportBackup = () => {
    const content = exportAccountBundle();
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${(currentUser?.name || 'folioai-user').replace(/\s+/g, '_')}.folioai.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback({ ok: true, text: 'folioAI account backup downloaded.' });
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const text = await f.text();
    const res = importAccountBundle(text);
    setFeedback({ ok: res.ok, text: res.message });
    e.target.value = '';
  };

  return (
    <div className="relative mx-auto max-w-5xl space-y-6 py-4 animate-layer-enter">
      {/* Translucent floating ambient orbs behind glass auth cards */}
      <div
        aria-hidden="true"
        className="animate-ambient-1 pointer-events-none absolute -left-16 top-4 h-72 w-72 rounded-full bg-teal-400/25 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="animate-ambient-2 pointer-events-none absolute -right-12 bottom-6 h-80 w-80 rounded-full bg-sky-400/25 blur-3xl"
      />

      <input ref={backupInputRef} type="file" accept=".json" onChange={handleImportBackup} className="hidden" />

      {!currentUser ? (
        <div className="relative z-10 grid grid-cols-1 gap-6 lg:grid-cols-[1.08fr_0.92fr]">
          {/* Left: Magnetic Transparent Glass Sign In / Verified Create Account */}
          <MagneticGlassCard tiltStrength={3} glowColor="rgba(15, 118, 110, 0.16)" className="p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <div>
                <h2 className="text-xl font-extrabold tracking-tight text-slate-900">
                  {mode === 'signin'
                    ? 'Sign In to folioAI'
                    : mode === 'forgot'
                      ? 'Reset Your Password'
                      : pendingVerify
                        ? 'Verify Your Email Address'
                        : 'Create Your folioAI Account'}
                </h2>
                <p className="mt-1 text-xs text-slate-600">
                  {mode === 'forgot'
                    ? 'Verify your email with a 6-digit code to set a new password.'
                    : 'Sign in to unlock CV saving, job saving, and AI resume tailoring.'}
                </p>
              </div>
              <div className="animate-float-slow flex h-11 w-11 items-center justify-center rounded-2xl border border-white/80 bg-teal-500/15 text-teal-700 backdrop-blur-xs">
                {mode === 'signin' ? (
                  <LogIn className="h-5 w-5" />
                ) : mode === 'forgot' ? (
                  <KeyRound className="h-5 w-5" />
                ) : pendingVerify ? (
                  <MailCheck className="h-5 w-5" />
                ) : (
                  <UserPlus className="h-5 w-5" />
                )}
              </div>
            </div>

            {!pendingVerify && mode !== 'forgot' && (
              <div className="mb-5 grid grid-cols-2 rounded-xl border border-white/70 bg-white/50 p-1 backdrop-blur-xs">
                <button
                  type="button"
                  onClick={() => {
                    setMode('signin');
                    setFeedback(null);
                  }}
                  className={`rounded-lg py-2 text-xs font-bold transition-all duration-200 ${
                    mode === 'signin' ? 'bg-white/95 text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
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
                    mode === 'signup' ? 'bg-white/95 text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Create Account
                </button>
              </div>
            )}

            {mode === 'signin' ? (
              <form onSubmit={handleSignInSubmit} className="space-y-4">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      className="studio-input pl-9"
                      placeholder="you@domain.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">Password</label>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('forgot');
                        setPendingReset(null);
                        setFeedback(null);
                      }}
                      className="text-xs font-semibold text-teal-700 hover:underline"
                    >
                      Forgot password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type={showPass ? 'text' : 'password'}
                      className="studio-input pl-9 pr-10"
                      placeholder="Enter your password"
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
                  className="studio-btn btn-sheen btn-arrow-slide w-full bg-gradient-to-r from-[#0f766e] to-[#0369a1] py-3 text-sm font-bold text-white shadow-md"
                >
                  <span>Sign In to folioAI</span>
                  <ArrowRight className="arrow-icon h-4 w-4" />
                </MagneticButton>
              </form>
            ) : mode === 'forgot' ? (
              !pendingReset ? (
                <form onSubmit={handleSendResetCode} className="space-y-4 animate-modal-enter">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">Registered Email Address</label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type="email"
                        className="studio-input pl-9"
                        placeholder="you@domain.com"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        required
                      />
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
                    disabled={sendingCode}
                    strength={0.18}
                    className="studio-btn btn-sheen btn-arrow-slide w-full bg-gradient-to-r from-[#0f766e] to-[#0369a1] py-3 text-sm font-bold text-white shadow-md"
                  >
                    <MailCheck className="h-4 w-4" />
                    <span>{sendingCode ? 'Sending Reset Code...' : 'Send Password Reset Code'}</span>
                    <ArrowRight className="arrow-icon h-4 w-4" />
                  </MagneticButton>

                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin');
                        setPendingReset(null);
                        setFeedback(null);
                      }}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 hover:text-slate-900"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleVerifyAndResetPassword} className="space-y-4 animate-modal-enter">
                  <div className="studio-panel p-3.5 text-xs text-slate-700">
                    Reset code sent for <strong>{pendingReset.email}</strong>.
                    {pendingReset.sentVia === 'local-fallback' && (
                      <div className="mt-1.5 rounded-lg bg-teal-50 px-2.5 py-1.5 font-mono-tech font-bold text-teal-800">
                        Local Reset Code: {pendingReset.expectedCode}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">6-Digit Verification Code</label>
                    <input
                      className="studio-input text-center font-mono-tech text-lg font-extrabold tracking-[0.35em]"
                      placeholder="000000"
                      maxLength={6}
                      value={codeInput}
                      onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                      required
                    />
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-700">New Password</label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                      <input
                        type={showPass ? 'text' : 'password'}
                        className="studio-input pl-9 pr-10"
                        placeholder="Minimum 4 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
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
                      className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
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
                    className="studio-btn btn-sheen btn-arrow-slide w-full bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-bold text-white shadow-md"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Verify &amp; Reset Password</span>
                    <ArrowRight className="arrow-icon h-4 w-4" />
                  </MagneticButton>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('signin');
                        setPendingReset(null);
                        setFeedback(null);
                      }}
                      className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Back to Sign In
                    </button>
                    <button
                      type="button"
                      disabled={sendingCode}
                      onClick={handleSendResetCode}
                      className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${sendingCode ? 'animate-spin' : ''}`} /> Resend Code
                    </button>
                  </div>
                </form>
              )
            ) : !pendingVerify ? (
              <form onSubmit={handleSendCode} className="space-y-4">
                <div className="animate-modal-enter">
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Your Name</label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      className="studio-input pl-9"
                      placeholder="Enter your full name"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">Email Address</label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="email"
                      className="studio-input pl-9"
                      placeholder="you@domain.com"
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
                  disabled={sendingCode}
                  strength={0.18}
                  className="studio-btn btn-sheen btn-arrow-slide w-full bg-gradient-to-r from-[#0f766e] to-[#0369a1] py-3 text-sm font-bold text-white shadow-md"
                >
                  <MailCheck className="h-4 w-4" />
                  <span>{sendingCode ? 'Sending Verification Code...' : 'Send Email Verification Code'}</span>
                  <ArrowRight className="arrow-icon h-4 w-4" />
                </MagneticButton>

                {/* Collapsible EmailJS Delivery Config for Site Owners */}
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setShowEmailSettings((v) => !v)}
                    className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-slate-500 hover:text-teal-700"
                  >
                    <Settings2 className="h-3.5 w-3.5" />
                    {showEmailSettings ? 'Hide EmailJS Delivery Config' : 'Configure EmailJS (Real Inbox Verification)'}
                  </button>

                  {showEmailSettings && (
                    <div className="studio-panel mt-2.5 space-y-2 p-3 animate-modal-enter">
                      <p className="text-[11px] text-slate-600">
                        Connect a free <a href="https://www.emailjs.com/" target="_blank" rel="noreferrer" className="font-semibold text-teal-700 underline">EmailJS</a> template with variables <code className="font-mono-tech">to_email</code>, <code className="font-mono-tech">to_name</code>, and <code className="font-mono-tech">verification_code</code> to deliver real OTP emails directly from GitHub Pages.
                      </p>
                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                        <input
                          className="studio-input text-xs"
                          placeholder="Service ID"
                          value={emailJsCfg.serviceId}
                          onChange={(e) => {
                            const next = { ...emailJsCfg, serviceId: e.target.value };
                            setEmailJsCfg(next);
                            saveEmailJsConfig(next);
                          }}
                        />
                        <input
                          className="studio-input text-xs"
                          placeholder="Template ID"
                          value={emailJsCfg.templateId}
                          onChange={(e) => {
                            const next = { ...emailJsCfg, templateId: e.target.value };
                            setEmailJsCfg(next);
                            saveEmailJsConfig(next);
                          }}
                        />
                        <input
                          className="studio-input text-xs"
                          placeholder="Public Key"
                          value={emailJsCfg.publicKey}
                          onChange={(e) => {
                            const next = { ...emailJsCfg, publicKey: e.target.value };
                            setEmailJsCfg(next);
                            saveEmailJsConfig(next);
                          }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              </form>
            ) : (
              /* Step 2: Enter 6-Digit Verification Code */
              <form onSubmit={handleVerifyAndCreate} className="space-y-4 animate-modal-enter">
                <div className="studio-panel p-3.5 text-xs text-slate-700">
                  Verification code requested for <strong>{pendingVerify.email}</strong>.
                  {pendingVerify.sentVia === 'local-fallback' && (
                    <div className="mt-1.5 rounded-lg bg-teal-50 px-2.5 py-1.5 font-mono-tech font-bold text-teal-800">
                      Local Verification Code: {pendingVerify.expectedCode}
                    </div>
                  )}
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-700">6-Digit Verification Code</label>
                  <input
                    className="studio-input text-center font-mono-tech text-lg font-extrabold tracking-[0.35em]"
                    placeholder="000000"
                    maxLength={6}
                    value={codeInput}
                    onChange={(e) => setCodeInput(e.target.value.replace(/\D/g, ''))}
                    required
                  />
                </div>

                {feedback && (
                  <div
                    className={`rounded-xl border px-3.5 py-2.5 text-xs font-semibold ${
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
                  className="studio-btn btn-sheen btn-arrow-slide w-full bg-gradient-to-r from-emerald-600 to-teal-600 py-3 text-sm font-bold text-white shadow-md"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Verify Code &amp; Create Account</span>
                  <ArrowRight className="arrow-icon h-4 w-4" />
                </MagneticButton>

                <div className="flex items-center justify-between pt-1 text-xs">
                  <button
                    type="button"
                    onClick={() => {
                      setPendingVerify(null);
                      setFeedback(null);
                    }}
                    className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-slate-900"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Change Email
                  </button>
                  <button
                    type="button"
                    disabled={sendingCode}
                    onClick={handleSendCode}
                    className="inline-flex items-center gap-1 font-semibold text-teal-700 hover:underline"
                  >
                    <RefreshCw className={`h-3.5 w-3.5 ${sendingCode ? 'animate-spin' : ''}`} /> Resend Code
                  </button>
                </div>
              </form>
            )}
          </MagneticGlassCard>

          {/* Right: What Logging In Unlocks */}
          <div className="space-y-4">
            <MagneticGlassCard tiltStrength={2.5} glowColor="rgba(16, 185, 129, 0.14)" className="p-6 space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                Why Sign In to folioAI?
              </div>
              <ul className="space-y-2.5 text-xs text-slate-700">
                <li className="flex items-start gap-2">
                  <FileSpreadsheet className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" />
                  <span>
                    <strong>Save Multiple Resumes:</strong> Store, name, and switch between tailored CV versions inside your personal vault.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <BookmarkCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>
                    <strong>Save &amp; Track Jobs:</strong> Bookmark live jobs from the discovery hub and track your application progress.
                  </span>
                </li>
                <li className="flex items-start gap-2">
                  <Wand2 className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" />
                  <span>
                    <strong>Tailor CVs to Job Descriptions:</strong> Unlock JD matching, keyword gap suggestions, AI bullet rewrites, and auto-drafted cover letters.
                  </span>
                </li>
              </ul>
            </MagneticGlassCard>

            <MagneticGlassCard tiltStrength={2.5} glowColor="rgba(14, 165, 233, 0.14)" className="p-6 space-y-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                Zero-Server Privacy
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Your account data, saved CVs, saved jobs, and career roadmaps remain strictly inside your browser per verified account. Export a backup file anytime to carry your workspace to another computer.
              </p>
            </MagneticGlassCard>
          </div>
        </div>
      ) : (
        /* Signed-In User Glass Vault Dashboard */
        <div className="relative z-10 space-y-5">
          <MagneticGlassCard tiltStrength={2} glowColor="rgba(15, 118, 110, 0.12)" className="p-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="animate-float-slow flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-[#0f766e] to-[#0369a1] text-base font-extrabold text-white shadow-sm">
                  {currentUser.name
                    .split(/\s+/)
                    .slice(0, 2)
                    .map((w) => w[0]?.toUpperCase())
                    .join('')}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-extrabold text-slate-900">{currentUser.name}</h2>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                      Verified
                    </span>
                  </div>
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
                placeholder="Save current Studio CV under a version title..."
                value={cvTitle}
                onChange={(e) => setCvTitle(e.target.value)}
              />
              <MagneticButton
                type="button"
                onClick={() => {
                  const ok = saveCurrentResumeAs(cvTitle);
                  if (ok) {
                    setCvTitle('');
                    setFeedback({ ok: true, text: 'Resume saved to your folioAI vault.' });
                  }
                }}
                className="studio-btn btn-sheen shrink-0 bg-teal-700 px-4 py-2 text-xs text-white hover:bg-teal-800"
              >
                <Plus className="h-3.5 w-3.5" /> Save Current CV
              </MagneticButton>
            </div>

            <div className="flex flex-wrap gap-2">
              <MagneticButton
                type="button"
                onClick={() => setActiveLayer('builder')}
                className="studio-btn border border-white/80 bg-white/65 px-3 py-2 text-xs text-slate-700"
              >
                Open Studio
              </MagneticButton>
              <MagneticButton
                type="button"
                onClick={() => setActiveLayer('tailor')}
                className="studio-btn border border-white/80 bg-white/65 px-3 py-2 text-xs text-slate-700"
              >
                JD Tailor
              </MagneticButton>
              <MagneticButton
                type="button"
                onClick={() => setActiveLayer('guide')}
                className="studio-btn border border-white/80 bg-white/65 px-3 py-2 text-xs text-slate-700"
              >
                Career Guide
              </MagneticButton>
              <MagneticButton
                type="button"
                onClick={() => setActiveLayer('jobs')}
                className="studio-btn border border-white/80 bg-white/65 px-3 py-2 text-xs text-slate-700"
              >
                <BookmarkCheck className="h-3.5 w-3.5 text-teal-600" /> {applications.length} Saved Jobs
              </MagneticButton>
            </div>
          </div>

          <div className="studio-card p-5">
            <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileSpreadsheet className="h-4 w-4 text-teal-600" /> My Saved Resumes ({savedResumes.length})
            </h3>
            {savedResumes.length === 0 ? (
              <p className="py-8 text-center text-xs text-slate-500">
                No saved resume versions yet. Click <strong>&ldquo;Save Current CV&rdquo;</strong> above to store versions for different opportunities.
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
                        <span className="rounded-md bg-teal-50 px-2 py-0.5 font-mono-tech text-[10px] font-bold text-teal-700">
                          {item.templateId}
                        </span>
                        <span className="text-[10px] text-slate-400">{item.updatedAt}</span>
                      </div>
                      <div className="mt-2 text-sm font-bold text-slate-900">{item.title}</div>
                      <div className="text-xs text-slate-500">{item.targetRole || 'Saved CV Version'}</div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-200/70 pt-2">
                      <MagneticButton
                        type="button"
                        onClick={() => {
                          loadSavedResume(item.id);
                          setActiveLayer('builder');
                        }}
                        className="studio-btn btn-arrow-slide bg-teal-700 px-3 py-1.5 text-xs text-white hover:bg-teal-800"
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
