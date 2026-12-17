import { create } from 'zustand';
import { produce } from 'immer';
import { DEFAULT_SLOTS } from '../lib/aiRouter';
import { EMPTY_RESUME, RESUME_PRESETS } from '../data/presets';
import type { AIProviderSlot, AITelemetryEntry } from '../types/ai';
import type { JobApiKeys, JobCategory, JobListing, JobSourceId, TrackedApplication } from '../types/jobs';
import type { ResumeData, ResumeSuggestion, SectionKey } from '../types/resume';

export type AppLayer = 'home' | 'builder' | 'tailor' | 'jobs' | 'guide' | 'ai-vault' | 'auth';
export type AppTheme = 'light' | 'dark';

export interface UserAccount {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}

export interface SavedResumeEntry {
  id: string;
  title: string;
  updatedAt: string;
  templateId: ResumeData['design']['templateId'];
  targetRole: string;
  data: ResumeData;
}

interface StoredUserRecord extends UserAccount {
  passwordHash: string;
  savedResumes: SavedResumeEntry[];
  activeResume?: ResumeData;
  applications?: TrackedApplication[];
  aiSlots?: AIProviderSlot[];
  jobApiKeys?: JobApiKeys;
  jobDescription?: string;
}

const STORAGE_KEYS = {
  resume: 'forge_cv_resume_v1',
  aiSlots: 'forge_cv_ai_slots_v1',
  jobKeys: 'forge_cv_job_keys_v1',
  applications: 'forge_cv_applications_v1',
  jdText: 'forge_cv_jd_text_v1',
  users: 'forge_cv_users_v1',
  sessionUserId: 'forge_cv_session_uid_v1',
  savedResumesGuest: 'forge_cv_guest_saved_resumes_v1',
  theme: 'folioai_theme_v1',
};

function hashPasswordSync(password: string): string {
  // Deterministic lightweight salted digest for client-side local account isolation
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < password.length; i++) {
    const ch = password.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  return `${(h1 >>> 0).toString(16)}-${(h2 >>> 0).toString(16)}`;
}

function loadUsersMap(): Record<string, StoredUserRecord> {
  return safeLoad<Record<string, StoredUserRecord>>(STORAGE_KEYS.users, {});
}

function saveUsersMap(map: Record<string, StoredUserRecord>): void {
  safeSave(STORAGE_KEYS.users, map);
}

function safeLoad<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeSave(key: string, val: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore quota errors
  }
}

const DEFAULT_JD = '';

const DEFAULT_JOB_KEYS: JobApiKeys = {
  usajobsKey: '',
  usajobsEmail: '',
  adzunaAppId: '',
  adzunaAppKey: '',
  adzunaCountry: 'in',
  rapidApiJSearchKey: '',
  customJsonFeedUrl: '',
};

interface AppState {
  activeLayer: AppLayer;
  setActiveLayer: (layer: AppLayer) => void;
  theme: AppTheme;
  toggleTheme: () => void;

  // Layer 1: Resume Builder + Undo/Redo
  resume: ResumeData;
  undoStack: ResumeData[];
  redoStack: ResumeData[];
  updateResume: (recipe: (draft: ResumeData) => void, recordHistory?: boolean) => void;
  setFullResume: (data: ResumeData) => void;
  loadPreset: (presetId: string) => void;
  undo: () => void;
  redo: () => void;
  toggleSection: (id: SectionKey) => void;
  moveSection: (id: SectionKey, dir: -1 | 1) => void;

  // Layer 2: JD Matcher & Proposals
  jobDescription: string;
  setJobDescription: (jd: string) => void;
  suggestions: ResumeSuggestion[];
  setSuggestions: (s: ResumeSuggestion[]) => void;
  acceptSuggestion: (id: string) => void;
  rejectSuggestion: (id: string) => void;
  acceptAllGrounded: () => void;

  // Layer 3: Job Opportunity Radar & Tracker
  jobQuery: string;
  setJobQuery: (q: string) => void;
  jobCategory: JobCategory;
  setJobCategory: (c: JobCategory) => void;
  enabledJobSources: JobSourceId[];
  toggleJobSource: (src: JobSourceId) => void;
  jobs: JobListing[];
  setJobs: (jobs: JobListing[]) => void;
  jobApiKeys: JobApiKeys;
  updateJobApiKeys: (patch: Partial<JobApiKeys>) => void;
  applications: TrackedApplication[];
  trackJob: (job: JobListing, status?: TrackedApplication['status']) => boolean;
  updateApplicationStatus: (id: string, status: TrackedApplication['status']) => void;
  removeApplication: (id: string) => void;

  // Layer 4: Multi-AI Free-Tier Failover Vault
  aiSlots: AIProviderSlot[];
  updateAISlot: (id: string, patch: Partial<AIProviderSlot>) => void;
  addAISlot: (slot: Omit<AIProviderSlot, 'id' | 'priority' | 'cooldownUntil' | 'successCount' | 'failCount'>) => void;
  removeAISlot: (id: string) => void;
  moveAISlotPriority: (id: string, dir: -1 | 1) => void;
  resetAllCooldowns: () => void;
  telemetry: AITelemetryEntry[];
  pushTelemetry: (entries: AITelemetryEntry[]) => void;

  // User Account & Saved Vault
  currentUser: UserAccount | null;
  savedResumes: SavedResumeEntry[];
  isEmailRegistered: (email: string) => boolean;
  signUp: (params: { name: string; email: string; password: string }) => { ok: boolean; message: string };
  signIn: (params: { email: string; password: string }) => { ok: boolean; message: string };
  signOut: () => void;
  saveCurrentResumeAs: (title: string) => boolean;
  loadSavedResume: (id: string) => void;
  deleteSavedResume: (id: string) => void;
  exportAccountBundle: () => string;
  importAccountBundle: (jsonText: string) => { ok: boolean; message: string };
}

export const useAppStore = create<AppState>((set, get) => ({
  activeLayer: 'home',
  setActiveLayer: (activeLayer) => set({ activeLayer }),
  theme: (() => {
    const t = safeLoad<AppTheme>(STORAGE_KEYS.theme, 'light');
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', t);
    }
    return t;
  })(),
  toggleTheme: () =>
    set((state) => {
      const next: AppTheme = state.theme === 'light' ? 'dark' : 'light';
      safeSave(STORAGE_KEYS.theme, next);
      if (typeof document !== 'undefined') {
        document.documentElement.setAttribute('data-theme', next);
      }
      return { theme: next };
    }),

  resume: (() => {
    const loaded = safeLoad<Partial<ResumeData>>(STORAGE_KEYS.resume, EMPTY_RESUME);
    return {
      ...EMPTY_RESUME,
      ...loaded,
      personal: { ...EMPTY_RESUME.personal, ...loaded.personal },
      coverLetter: { ...EMPTY_RESUME.coverLetter, ...loaded.coverLetter },
      design: { ...EMPTY_RESUME.design, ...loaded.design },
    };
  })(),
  undoStack: [],
  redoStack: [],

  updateResume: (recipe, recordHistory = true) =>
    set((state) => {
      const next = produce(state.resume, recipe);
      safeSave(STORAGE_KEYS.resume, next);
      if (!recordHistory) {
        return { resume: next };
      }
      return {
        resume: next,
        undoStack: [...state.undoStack.slice(-49), state.resume],
        redoStack: [],
      };
    }),

  setFullResume: (data) =>
    set((state) => {
      safeSave(STORAGE_KEYS.resume, data);
      return {
        resume: data,
        undoStack: [...state.undoStack.slice(-49), state.resume],
        redoStack: [],
      };
    }),

  loadPreset: (presetId) => {
    const preset = RESUME_PRESETS.find((p) => p.id === presetId);
    if (!preset) return;
    get().setFullResume(structuredClone(preset.data));
  },

  undo: () =>
    set((state) => {
      if (state.undoStack.length === 0) return state;
      const prev = state.undoStack[state.undoStack.length - 1];
      safeSave(STORAGE_KEYS.resume, prev);
      return {
        resume: prev,
        undoStack: state.undoStack.slice(0, -1),
        redoStack: [state.resume, ...state.redoStack.slice(0, 49)],
      };
    }),

  redo: () =>
    set((state) => {
      if (state.redoStack.length === 0) return state;
      const next = state.redoStack[0];
      safeSave(STORAGE_KEYS.resume, next);
      return {
        resume: next,
        undoStack: [...state.undoStack.slice(-49), state.resume],
        redoStack: state.redoStack.slice(1),
      };
    }),

  toggleSection: (id) =>
    get().updateResume((draft) => {
      const item = draft.sectionOrder.find((s) => s.id === id);
      if (item) item.visible = !item.visible;
    }),

  moveSection: (id, dir) =>
    get().updateResume((draft) => {
      const idx = draft.sectionOrder.findIndex((s) => s.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= draft.sectionOrder.length) return;
      const [removed] = draft.sectionOrder.splice(idx, 1);
      draft.sectionOrder.splice(target, 0, removed);
    }),

  jobDescription: safeLoad<string>(STORAGE_KEYS.jdText, DEFAULT_JD),
  setJobDescription: (jd) => {
    safeSave(STORAGE_KEYS.jdText, jd);
    set({ jobDescription: jd });
  },

  suggestions: [],
  setSuggestions: (suggestions) => set({ suggestions }),

  acceptSuggestion: (id) => {
    const sug = get().suggestions.find((s) => s.id === id);
    if (!sug || sug.status === 'accepted') return;

    get().updateResume((draft) => {
      if (sug.kind === 'enable_section' && sug.sectionToEnable) {
        const sec = draft.sectionOrder.find((s) => s.id === sug.sectionToEnable);
        if (sec) sec.visible = true;
      } else if (sug.kind === 'add_skill') {
        const incoming = sug.suggested
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean);
        if (draft.skills.length === 0) {
          draft.skills.push({ id: `sk-${Date.now()}`, category: 'Core Skills', items: incoming });
        } else {
          const existing = new Set(draft.skills.flatMap((g) => g.items.map((i) => i.toLowerCase())));
          for (const item of incoming) {
            if (!existing.has(item.toLowerCase())) {
              draft.skills[0].items.push(item);
            }
          }
        }
      } else if (sug.kind === 'rewrite_summary') {
        draft.summary = sug.suggested;
      } else if (sug.kind === 'add_extra' && sug.targetPath === 'personal.targetRole') {
        draft.personal.targetRole = sug.suggested;
      } else if (sug.kind === 'rewrite_bullet') {
        const parts = sug.targetPath.split('.');
        const expIdx = Number(parts[1]);
        const bulIdx = Number(parts[3]);
        if (draft.experience[expIdx]?.bullets[bulIdx] !== undefined) {
          draft.experience[expIdx].bullets[bulIdx] = sug.suggested;
        }
      } else if (sug.kind === 'add_bullet') {
        if (draft.experience[0]) {
          draft.experience[0].bullets.push(sug.suggested);
        }
      }
    });

    set((state) => ({
      suggestions: state.suggestions.map((s) => (s.id === id ? { ...s, status: 'accepted' } : s)),
    }));
  },

  rejectSuggestion: (id) =>
    set((state) => ({
      suggestions: state.suggestions.map((s) => (s.id === id ? { ...s, status: 'rejected' } : s)),
    })),

  acceptAllGrounded: () => {
    const pendingGrounded = get().suggestions.filter((s) => s.status === 'pending' && s.grounded);
    for (const s of pendingGrounded) {
      get().acceptSuggestion(s.id);
    }
  },

  jobQuery: '',
  setJobQuery: (jobQuery) => set({ jobQuery }),
  jobCategory: 'All',
  setJobCategory: (jobCategory) => set({ jobCategory }),
  enabledJobSources: ['remotive', 'arbeitnow', 'himalayas', 'jobicy', 'themuse'],
  toggleJobSource: (src) =>
    set((state) => ({
      enabledJobSources: state.enabledJobSources.includes(src)
        ? state.enabledJobSources.filter((s) => s !== src)
        : [...state.enabledJobSources, src],
    })),
  jobs: [],
  setJobs: (jobs) => set({ jobs }),

  jobApiKeys: safeLoad<JobApiKeys>(STORAGE_KEYS.jobKeys, DEFAULT_JOB_KEYS),
  updateJobApiKeys: (patch) =>
    set((state) => {
      const next = { ...state.jobApiKeys, ...patch };
      safeSave(STORAGE_KEYS.jobKeys, next);
      return { jobApiKeys: next };
    }),

  applications: (() => {
    const uid = safeLoad<string | null>(STORAGE_KEYS.sessionUserId, null);
    if (!uid) return [];
    const users = loadUsersMap();
    return users[uid]?.applications ?? safeLoad<TrackedApplication[]>(STORAGE_KEYS.applications, []);
  })(),

  trackJob: (job, status = 'Saved') => {
    const state = get();
    if (!state.currentUser) {
      return false;
    }
    const exists = state.applications.some((a) => a.id === job.id);
    const entry: TrackedApplication = {
      id: job.id,
      title: job.title,
      company: job.company,
      location: job.location,
      category: job.category,
      sourceLabel: job.sourceLabel,
      url: job.url,
      status,
      matchScore: job.matchScore ?? 0,
      notes: '',
      descriptionText: job.descriptionText,
      updatedAt: new Date().toISOString().slice(0, 10),
    };
    const next = exists
      ? state.applications.map((a) => (a.id === job.id ? { ...a, status, updatedAt: entry.updatedAt } : a))
      : [entry, ...state.applications];
    safeSave(STORAGE_KEYS.applications, next);
    const users = loadUsersMap();
    if (users[state.currentUser.id]) {
      users[state.currentUser.id].applications = next;
      saveUsersMap(users);
    }
    set({ applications: next });
    return true;
  },

  updateApplicationStatus: (id, status) =>
    set((state) => {
      const next = state.applications.map((a) =>
        a.id === id ? { ...a, status, updatedAt: new Date().toISOString().slice(0, 10) } : a
      );
      safeSave(STORAGE_KEYS.applications, next);
      return { applications: next };
    }),

  removeApplication: (id) =>
    set((state) => {
      const next = state.applications.filter((a) => a.id !== id);
      safeSave(STORAGE_KEYS.applications, next);
      return { applications: next };
    }),

  aiSlots: safeLoad<AIProviderSlot[]>(STORAGE_KEYS.aiSlots, DEFAULT_SLOTS),

  updateAISlot: (id, patch) =>
    set((state) => {
      const next = state.aiSlots.map((s) => (s.id === id ? { ...s, ...patch } : s));
      safeSave(STORAGE_KEYS.aiSlots, next);
      return { aiSlots: next };
    }),

  addAISlot: (slot) =>
    set((state) => {
      const maxPrio = state.aiSlots.reduce((m, s) => Math.max(m, s.priority), 0);
      const next: AIProviderSlot[] = [
        ...state.aiSlots,
        {
          ...slot,
          id: `slot-${Date.now()}`,
          priority: maxPrio + 1,
          cooldownUntil: 0,
          successCount: 0,
          failCount: 0,
        },
      ];
      safeSave(STORAGE_KEYS.aiSlots, next);
      return { aiSlots: next };
    }),

  removeAISlot: (id) =>
    set((state) => {
      const next = state.aiSlots
        .filter((s) => s.id !== id)
        .map((s, idx) => ({ ...s, priority: idx + 1 }));
      safeSave(STORAGE_KEYS.aiSlots, next);
      return { aiSlots: next };
    }),

  moveAISlotPriority: (id, dir) =>
    set((state) => {
      const ordered = [...state.aiSlots].sort((a, b) => a.priority - b.priority);
      const idx = ordered.findIndex((s) => s.id === id);
      const target = idx + dir;
      if (idx < 0 || target < 0 || target >= ordered.length) return state;
      const [moved] = ordered.splice(idx, 1);
      ordered.splice(target, 0, moved);
      const next = ordered.map((s, i) => ({ ...s, priority: i + 1 }));
      safeSave(STORAGE_KEYS.aiSlots, next);
      return { aiSlots: next };
    }),

  resetAllCooldowns: () =>
    set((state) => {
      const next = state.aiSlots.map((s) => ({
        ...s,
        cooldownUntil: 0,
        lastError: undefined,
        lastErrorKind: undefined,
      }));
      safeSave(STORAGE_KEYS.aiSlots, next);
      return { aiSlots: next };
    }),

  telemetry: [],
  pushTelemetry: (entries) =>
    set((state) => ({
      telemetry: [...entries, ...state.telemetry].slice(0, 40),
    })),

  currentUser: (() => {
    const uid = safeLoad<string | null>(STORAGE_KEYS.sessionUserId, null);
    if (!uid) return null;
    const users = loadUsersMap();
    const rec = users[uid];
    if (!rec) return null;
    return { id: rec.id, name: rec.name, email: rec.email, createdAt: rec.createdAt };
  })(),

  savedResumes: (() => {
    const uid = safeLoad<string | null>(STORAGE_KEYS.sessionUserId, null);
    if (uid) {
      const users = loadUsersMap();
      if (users[uid]?.savedResumes) return users[uid].savedResumes;
    }
    return [];
  })(),

  isEmailRegistered: (email) => {
    const clean = email.trim().toLowerCase();
    const users = loadUsersMap();
    return Object.values(users).some((u) => u.email.toLowerCase() === clean);
  },

  signUp: ({ name, email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    if (!name.trim() || !cleanEmail.includes('@') || password.length < 4) {
      return { ok: false, message: 'Enter your name, a valid email, and a password (min 4 characters).' };
    }
    const users = loadUsersMap();
    const existing = Object.values(users).find((u) => u.email.toLowerCase() === cleanEmail);
    if (existing) {
      return { ok: false, message: 'An account with this email already exists. Please sign in instead.' };
    }
    const id = `usr-${Date.now()}`;
    const state = get();
    const record: StoredUserRecord = {
      id,
      name: name.trim(),
      email: cleanEmail,
      createdAt: new Date().toISOString().slice(0, 10),
      passwordHash: hashPasswordSync(password),
      savedResumes: state.savedResumes,
      activeResume: state.resume,
      applications: state.applications,
      aiSlots: state.aiSlots,
      jobApiKeys: state.jobApiKeys,
      jobDescription: state.jobDescription,
    };
    users[id] = record;
    saveUsersMap(users);
    safeSave(STORAGE_KEYS.sessionUserId, id);
    set({
      currentUser: { id: record.id, name: record.name, email: record.email, createdAt: record.createdAt },
    });
    return { ok: true, message: `Welcome, ${record.name}! Your workspace is now saved to your account.` };
  },

  signIn: ({ email, password }) => {
    const cleanEmail = email.trim().toLowerCase();
    const users = loadUsersMap();
    const found = Object.values(users).find((u) => u.email.toLowerCase() === cleanEmail);
    if (!found) {
      return { ok: false, message: 'No account found with this email on this browser.' };
    }
    if (found.passwordHash !== hashPasswordSync(password)) {
      return { ok: false, message: 'Incorrect password.' };
    }
    safeSave(STORAGE_KEYS.sessionUserId, found.id);
    const nextResume = found.activeResume
      ? {
          ...EMPTY_RESUME,
          ...found.activeResume,
          personal: { ...EMPTY_RESUME.personal, ...found.activeResume.personal },
          coverLetter: { ...EMPTY_RESUME.coverLetter, ...found.activeResume.coverLetter },
          design: { ...EMPTY_RESUME.design, ...found.activeResume.design },
        }
      : get().resume;

    safeSave(STORAGE_KEYS.resume, nextResume);
    if (found.applications) safeSave(STORAGE_KEYS.applications, found.applications);
    if (found.aiSlots) safeSave(STORAGE_KEYS.aiSlots, found.aiSlots);
    if (found.jobApiKeys) safeSave(STORAGE_KEYS.jobKeys, found.jobApiKeys);
    if (found.jobDescription) safeSave(STORAGE_KEYS.jdText, found.jobDescription);

    set({
      currentUser: { id: found.id, name: found.name, email: found.email, createdAt: found.createdAt },
      savedResumes: found.savedResumes ?? [],
      resume: nextResume,
      applications: found.applications ?? get().applications,
      aiSlots: found.aiSlots ?? get().aiSlots,
      jobApiKeys: found.jobApiKeys ?? get().jobApiKeys,
      jobDescription: found.jobDescription ?? get().jobDescription,
    });
    return { ok: true, message: `Signed in as ${found.name}.` };
  },

  signOut: () => {
    const state = get();
    if (state.currentUser) {
      const users = loadUsersMap();
      const existing = users[state.currentUser.id];
      if (existing) {
        users[state.currentUser.id] = {
          ...existing,
          savedResumes: state.savedResumes,
          activeResume: state.resume,
          applications: state.applications,
          aiSlots: state.aiSlots,
          jobApiKeys: state.jobApiKeys,
          jobDescription: state.jobDescription,
        };
        saveUsersMap(users);
      }
    }
    safeSave(STORAGE_KEYS.sessionUserId, null);
    safeSave(STORAGE_KEYS.applications, []);
    set({ currentUser: null, savedResumes: [], applications: [] });
  },

  saveCurrentResumeAs: (title) => {
    const state = get();
    if (!state.currentUser) {
      return false;
    }
    const cleanTitle = title.trim() || `${state.resume.personal.fullName} — ${state.resume.personal.targetRole || 'CV'}`;
    const entry: SavedResumeEntry = {
      id: `cv-${Date.now()}`,
      title: cleanTitle,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
      templateId: state.resume.design.templateId,
      targetRole: state.resume.personal.targetRole,
      data: structuredClone(state.resume),
    };
    const next = [entry, ...state.savedResumes];
    const users = loadUsersMap();
    if (users[state.currentUser.id]) {
      users[state.currentUser.id].savedResumes = next;
      users[state.currentUser.id].activeResume = state.resume;
      saveUsersMap(users);
    }
    set({ savedResumes: next });
    return true;
  },

  loadSavedResume: (id) => {
    const found = get().savedResumes.find((r) => r.id === id);
    if (!found) return;
    get().setFullResume({
      ...EMPTY_RESUME,
      ...structuredClone(found.data),
      personal: { ...EMPTY_RESUME.personal, ...found.data.personal },
      coverLetter: { ...EMPTY_RESUME.coverLetter, ...found.data.coverLetter },
      design: { ...EMPTY_RESUME.design, ...found.data.design },
    });
  },

  deleteSavedResume: (id) => {
    const state = get();
    const next = state.savedResumes.filter((r) => r.id !== id);
    if (state.currentUser) {
      const users = loadUsersMap();
      if (users[state.currentUser.id]) {
        users[state.currentUser.id].savedResumes = next;
        saveUsersMap(users);
      }
    } else {
      safeSave(STORAGE_KEYS.savedResumesGuest, next);
    }
    set({ savedResumes: next });
  },

  exportAccountBundle: () => {
    const s = get();
    return JSON.stringify(
      {
        format: 'folioai-account-bundle-v1',
        exportedAt: new Date().toISOString(),
        user: s.currentUser,
        activeResume: s.resume,
        savedResumes: s.savedResumes,
        applications: s.applications,
        jobDescription: s.jobDescription,
      },
      null,
      2
    );
  },

  importAccountBundle: (jsonText) => {
    try {
      const parsed = JSON.parse(jsonText);
      if (
        parsed?.format !== 'folioai-account-bundle-v1' &&
        parsed?.format !== 'forge-cv-account-bundle-v1'
      ) {
        return { ok: false, message: 'Invalid folioAI account backup file.' };
      }
      if (parsed.activeResume) {
        get().setFullResume({ ...EMPTY_RESUME, ...parsed.activeResume });
      }
      if (Array.isArray(parsed.savedResumes)) {
        set({ savedResumes: parsed.savedResumes });
        if (get().currentUser) {
          const users = loadUsersMap();
          const uid = get().currentUser!.id;
          if (users[uid]) {
            users[uid].savedResumes = parsed.savedResumes;
            saveUsersMap(users);
          }
        } else {
          safeSave(STORAGE_KEYS.savedResumesGuest, parsed.savedResumes);
        }
      }
      if (Array.isArray(parsed.applications)) {
        safeSave(STORAGE_KEYS.applications, parsed.applications);
        set({ applications: parsed.applications });
      }
      return { ok: true, message: 'Restored saved CVs and tracked jobs from backup!' };
    } catch {
      return { ok: false, message: 'Could not parse backup JSON.' };
    }
  },
}));
