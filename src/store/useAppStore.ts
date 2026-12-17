import { create } from 'zustand';
import { produce } from 'immer';
import { DEFAULT_SLOTS } from '../lib/aiRouter';
import { EMPTY_RESUME, RESUME_PRESETS } from '../data/presets';
import type { AIProviderSlot, AITelemetryEntry } from '../types/ai';
import type { JobApiKeys, JobCategory, JobListing, JobSourceId, TrackedApplication } from '../types/jobs';
import type { ResumeData, ResumeSuggestion, SectionKey } from '../types/resume';

export type AppLayer = 'home' | 'builder' | 'tailor' | 'jobs' | 'ai-vault';

const STORAGE_KEYS = {
  resume: 'forge_cv_resume_v1',
  aiSlots: 'forge_cv_ai_slots_v1',
  jobKeys: 'forge_cv_job_keys_v1',
  applications: 'forge_cv_applications_v1',
  jdText: 'forge_cv_jd_text_v1',
};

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

const DEFAULT_JD = `Senior Full-Stack Engineer (TypeScript / React / Cloud)
We are looking for a Senior Full-Stack Engineer to architect customer-facing React and TypeScript applications and resilient Node.js / Python APIs on AWS and Kubernetes.
Requirements:
- 4+ years building production web apps with React, Next.js, TypeScript, and PostgreSQL/Redis.
- Experience with Docker, CI/CD (GitHub Actions), Terraform, and observability (OpenTelemetry).
- Bonus: AWS Certifications, open-source portfolio/GitHub projects, and strong technical communication.`;

const DEFAULT_JOB_KEYS: JobApiKeys = {
  usajobsKey: '',
  usajobsEmail: '',
  adzunaAppId: '',
  adzunaAppKey: '',
  adzunaCountry: 'us',
  rapidApiJSearchKey: '',
  customJsonFeedUrl: '',
};

interface AppState {
  activeLayer: AppLayer;
  setActiveLayer: (layer: AppLayer) => void;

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
  trackJob: (job: JobListing, status?: TrackedApplication['status']) => void;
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
}

export const useAppStore = create<AppState>((set, get) => ({
  activeLayer: 'home',
  setActiveLayer: (activeLayer) => set({ activeLayer }),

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

  applications: safeLoad<TrackedApplication[]>(STORAGE_KEYS.applications, []),
  trackJob: (job, status = 'Saved') =>
    set((state) => {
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
      return { applications: next };
    }),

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
}));
