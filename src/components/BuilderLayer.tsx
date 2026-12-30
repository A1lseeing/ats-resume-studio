import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Award,
  Briefcase,
  Camera,
  Download,
  Eye,
  EyeOff,
  FileCode,
  FileText,
  GraduationCap,
  HelpCircle,
  Layers,
  Mail,
  Minimize2,
  Palette,
  Plus,
  Printer,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
  User,
} from 'lucide-react';
import { EMPTY_RESUME, RESUME_PRESETS } from '../data/presets';
import { TEMPLATE_CATALOG } from '../data/templates';
import { draftCoverLetterWithAI, improveSingleBulletWithAI } from '../lib/aiTailor';
import { computeResumeDensity } from '../lib/atsEngine';
import { exportResumeAsMarkdown, importFromJsonText, importFromLinkedInZip } from '../lib/importers';
import { useAppStore } from '../store/useAppStore';
import type { EmploymentType, LanguageItem } from '../types/resume';
import { PhotoCropModal, SignaturePadWidget } from './MediaCropModal';
import { ResumePreviewSheet } from './ResumePreviewSheet';

type EditorTab = 'identity' | 'experience' | 'skills-edu' | 'extras' | 'cover-letter' | 'design';

const ACCENT_SWATCHES = ['#0f766e', '#0369a1', '#0f172a', '#059669', '#b45309', '#991b1b', '#1e3a8a', '#334155'];

export const BuilderLayer: React.FC = () => {
  const {
    currentUser,
    saveCurrentResumeAs,
    setActiveLayer,
    resume,
    updateResume,
    setFullResume,
    loadPreset,
    undo,
    redo,
    undoStack,
    redoStack,
    toggleSection,
    moveSection,
    aiSlots,
    updateAISlot,
    pushTelemetry,
    jobDescription,
  } = useAppStore();

  const [tab, setTab] = useState<EditorTab>('identity');
  const [previewScale, setPreviewScale] = useState(0.62);
  const [showToolbarGuide, setShowToolbarGuide] = useState(false);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [improvingBulletKey, setImprovingBulletKey] = useState<string | null>(null);
  const [draftingCover, setDraftingCover] = useState(false);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const density = computeResumeDensity(resume);

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner((cur) => (cur === msg ? null : cur)), 4200);
  };

  const handleAutoFitOnePage = () => {
    const el = sheetRef.current;
    if (!el) return;
    const targetPx = resume.design.pageFormat === 'A4' ? 1123 : 1056;
    const currentH = el.scrollHeight;
    if (currentH <= targetPx + 4) {
      showToast('Already fits cleanly on 1 page!');
      return;
    }

    const ratio = targetPx / currentH;
    updateResume((draft) => {
      draft.design.marginMm = Math.max(9, Math.round(draft.design.marginMm * Math.max(0.7, ratio)));
      draft.design.lineHeight = Number(Math.max(1.12, draft.design.lineHeight - 0.1).toFixed(2));
      draft.design.fontSizePt = Number(Math.max(8.6, draft.design.fontSizePt * Math.max(0.86, ratio)).toFixed(1));
    });
    showToast('Calibrated margins, line-height, and font scale toward 1-page fit.');
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      if (file.name.toLowerCase().endsWith('.zip')) {
        const buf = new Uint8Array(await file.arrayBuffer());
        const imported = importFromLinkedInZip(buf);
        setFullResume(imported);
        showToast('Imported LinkedIn data export (.zip) cleanly.');
      } else {
        const txt = await file.text();
        const imported = importFromJsonText(txt);
        setFullResume(imported);
        showToast('Imported JSON resume cleanly.');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Import failed.');
    } finally {
      e.target.value = '';
    }
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImproveBullet = async (expIdx: number, bulletIdx: number, bulletText: string) => {
    if (!currentUser) {
      showToast('Sign in to folioAI to use AI bullet tailoring.');
      setActiveLayer('auth');
      return;
    }
    const key = `${expIdx}-${bulletIdx}`;
    setImprovingBulletKey(key);
    try {
      const res = await improveSingleBulletWithAI({
        bullet: bulletText,
        action: 'impact',
        jdText: jobDescription,
        slots: aiSlots,
        onSlotUpdate: updateAISlot,
      });
      pushTelemetry(res.telemetry);
      updateResume((draft) => {
        if (draft.experience[expIdx]?.bullets[bulletIdx] !== undefined) {
          draft.experience[expIdx].bullets[bulletIdx] = res.data.rewritten;
        }
      });
      showToast(`Bullet refined: ${res.data.reason}`);
    } finally {
      setImprovingBulletKey(null);
    }
  };

  const tabs: Array<{ id: EditorTab; label: string; icon: React.ReactNode }> = [
    { id: 'identity', label: 'Identity & Media', icon: <User className="h-3.5 w-3.5" /> },
    { id: 'experience', label: 'Experience & Projects', icon: <Briefcase className="h-3.5 w-3.5" /> },
    { id: 'skills-edu', label: 'Skills & Education', icon: <GraduationCap className="h-3.5 w-3.5" /> },
    { id: 'extras', label: 'Certs, Gov & Custom', icon: <Award className="h-3.5 w-3.5" /> },
    { id: 'cover-letter', label: 'Cover Page', icon: <Mail className="h-3.5 w-3.5" /> },
    { id: 'design', label: 'Templates & Layout', icon: <Palette className="h-3.5 w-3.5" /> },
  ];

  return (
    <div className="space-y-4 animate-layer-enter">
      {/* Modern Studio Action Bar */}
      <div className="no-print studio-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <select
            className="studio-input w-auto py-1.5 text-xs font-semibold"
            value=""
            onChange={(e) => {
              if (e.target.value) {
                loadPreset(e.target.value);
                showToast(`Loaded preset: ${RESUME_PRESETS.find((p) => p.id === e.target.value)?.name}`);
              }
            }}
          >
            <option value="">Switch Industry Preset...</option>
            {RESUME_PRESETS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {p.subtitle}
              </option>
            ))}
          </select>

          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={undo}
              disabled={undoStack.length === 0}
              title="Undo"
              className="rounded-md p-1.5 text-slate-700 hover:bg-white disabled:opacity-35"
            >
              <Undo2 className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={redo}
              disabled={redoStack.length === 0}
              title="Redo"
              className="rounded-md p-1.5 text-slate-700 hover:bg-white disabled:opacity-35"
            >
              <Redo2 className="h-3.5 w-3.5" />
            </button>
          </div>

          <span className="font-mono-tech rounded-full bg-teal-50 px-2.5 py-1 text-[11px] font-bold text-teal-800">
            Density: {density.tier} ({density.itemCount})
          </span>
          <button
            type="button"
            onClick={() => {
              setFullResume(structuredClone(EMPTY_RESUME));
              showToast('Reset CV fields to clean XXX / 000 template.');
            }}
            title="Reset CV fields to blank XXX / 000"
            className="studio-btn border border-slate-200 bg-white px-2.5 py-1 text-[11px] text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="h-3 w-3" /> Reset (XXX)
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input ref={importRef} type="file" accept=".json,.zip" onChange={handleImportFile} className="hidden" />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            title="Import a saved folioAI .json resume file or a LinkedIn data export .zip"
            className="studio-btn border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
          >
            <Upload className="h-3.5 w-3.5" /> Import
          </button>
          <button
            type="button"
            onClick={() =>
              downloadFile(
                JSON.stringify(resume, null, 2),
                `${(resume.personal.fullName || 'resume').replace(/\s+/g, '_')}.json`,
                'application/json'
              )
            }
            title="Download full CV structure as editable .json data so you can re-import it later"
            className="studio-btn border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
          >
            <FileCode className="h-3.5 w-3.5" /> JSON
          </button>
          <button
            type="button"
            onClick={() =>
              downloadFile(
                exportResumeAsMarkdown(resume),
                `${(resume.personal.fullName || 'resume').replace(/\s+/g, '_')}.md`,
                'text/markdown'
              )
            }
            title="Download your CV formatted as clean Markdown (.md) text for GitHub or docs"
            className="studio-btn border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
          >
            <FileText className="h-3.5 w-3.5" /> .MD
          </button>
          <button
            type="button"
            onClick={handleAutoFitOnePage}
            title="Automatically adjust margins, line spacing, and font size to fit 1 page"
            className="studio-btn border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs text-amber-800 hover:bg-amber-100"
          >
            <Minimize2 className="h-3.5 w-3.5" /> Auto-Fit 1 Page
          </button>
          <button
            type="button"
            onClick={() => {
              if (!currentUser) {
                setActiveLayer('auth');
                return;
              }
              saveCurrentResumeAs('');
              showToast('CV saved to your folioAI account vault!');
            }}
            title="Save this CV version to your folioAI account vault"
            className="studio-btn border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs text-emerald-800 hover:bg-emerald-100"
          >
            <Save className="h-3.5 w-3.5" /> {currentUser ? 'Save CV' : 'Sign In to Save'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            title="Print or save your formatted resume (and cover letter) as a PDF"
            className="studio-btn btn-sheen bg-teal-700 px-3.5 py-1.5 text-xs text-white shadow-sm hover:bg-teal-800"
          >
            <Printer className="h-3.5 w-3.5" /> Export PDF
          </button>
          <button
            type="button"
            onClick={() => setShowToolbarGuide((v) => !v)}
            title="Explain what each Studio toolbar button does"
            className={`studio-btn border px-2.5 py-1.5 text-xs ${
              showToolbarGuide
                ? 'border-teal-500 bg-teal-50 text-teal-800'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <HelpCircle className="h-3.5 w-3.5" /> Guide
          </button>
        </div>
      </div>

      {showToolbarGuide && (
        <div className="no-print studio-card animate-modal-enter grid grid-cols-1 gap-2.5 p-4 text-xs sm:grid-cols-2 lg:grid-cols-4">
          <div className="studio-panel p-2.5">
            <strong className="text-slate-900">Import</strong>
            <p className="mt-0.5 text-[11px] text-slate-600">
              Upload a previously exported <code className="font-mono-tech">.json</code> resume or a LinkedIn data export <code className="font-mono-tech">.zip</code> to fill Studio automatically.
            </p>
          </div>
          <div className="studio-panel p-2.5">
            <strong className="text-slate-900">JSON</strong>
            <p className="mt-0.5 text-[11px] text-slate-600">
              Downloads your editable resume data as a portable <code className="font-mono-tech">.json</code> file you can back up or re-import later.
            </p>
          </div>
          <div className="studio-panel p-2.5">
            <strong className="text-slate-900">.MD (Markdown)</strong>
            <p className="mt-0.5 text-[11px] text-slate-600">
              Downloads your resume as clean Markdown (<code className="font-mono-tech">.md</code>) plain text—great for GitHub READMEs, Notion, or docs.
            </p>
          </div>
          <div className="studio-panel p-2.5">
            <strong className="text-slate-900">Auto-Fit 1 Page &amp; Export PDF</strong>
            <p className="mt-0.5 text-[11px] text-slate-600">
              <strong>Auto-Fit</strong> compresses margins &amp; font size to fit 1 page; <strong>Save CV</strong> stores in your account; <strong>Export PDF</strong> prints to PDF.
            </p>
          </div>
        </div>
      )}

      {statusBanner && (
        <div className="no-print animate-modal-enter rounded-xl border border-teal-200 bg-teal-50 px-4 py-2.5 text-xs font-semibold text-teal-900 shadow-xs">
          {statusBanner}
        </div>
      )}

      {/* Split-Pane Studio — 60% Builder (left) / 40% Live Preview (right) */}
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        {/* Left Editor Panel (60% width, generous vertical height) */}
        <div className="no-print studio-card min-h-[calc(100vh-11rem)] p-5 sm:p-6">
          <div className="mb-5 flex flex-wrap gap-1.5 rounded-xl bg-slate-100 p-1.5">
            {tabs.map((t) => {
              const active = tab === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold transition-all ${
                    active ? 'bg-white text-teal-700 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {t.icon}
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          <div key={tab} className="animate-layer-enter">
            {/* TAB 1: IDENTITY & MEDIA */}
            {tab === 'identity' && (
              <div className="space-y-4">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Full Name</label>
                    <input
                      className="studio-input"
                      value={resume.personal.fullName}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.fullName = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Target Role / Headline</label>
                    <input
                      className="studio-input"
                      value={resume.personal.targetRole}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.targetRole = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Email</label>
                    <input
                      className="studio-input"
                      value={resume.personal.email}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.email = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Phone</label>
                    <input
                      className="studio-input"
                      value={resume.personal.phone}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.phone = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Location / Remote Preference</label>
                    <input
                      className="studio-input"
                      value={resume.personal.location}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.location = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Website / Portfolio</label>
                    <input
                      className="studio-input"
                      value={resume.personal.website}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.website = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Availability / Rate Badge</label>
                    <input
                      className="studio-input"
                      placeholder="e.g., Immediate • Contract/Full-Time"
                      value={resume.personal.availability}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.availability = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Clearance / Exam / License ID</label>
                    <input
                      className="studio-input"
                      placeholder="e.g., Public Trust / GATE / Security Clearance"
                      value={resume.personal.clearanceOrId}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.clearanceOrId = e.target.value;
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Professional Summary</label>
                  <textarea
                    rows={3}
                    className="studio-input"
                    value={resume.summary}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.summary = e.target.value;
                      })
                    }
                  />
                </div>

                <div className="studio-panel p-3.5">
                  <div className="mb-2.5 flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-700">Links (LinkedIn, GitHub, Upwork, ORCID)</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.personal.links.push({
                            id: `lnk-${Date.now()}`,
                            platform: 'LinkedIn',
                            label: '',
                            url: '',
                          });
                        })
                      }
                      className="studio-btn border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" /> Add Link
                    </button>
                  </div>
                  <div className="space-y-2">
                    {resume.personal.links.map((lnk, i) => (
                      <div key={lnk.id} className="grid grid-cols-[115px_1fr_1fr_34px] gap-2">
                        <select
                          className="studio-input text-xs"
                          value={lnk.platform}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.personal.links[i].platform = e.target.value as typeof lnk.platform;
                            })
                          }
                        >
                          <option>LinkedIn</option>
                          <option>GitHub</option>
                          <option>Portfolio</option>
                          <option>Upwork</option>
                          <option>ORCID</option>
                          <option>X</option>
                          <option>Other</option>
                        </select>
                        <input
                          className="studio-input text-xs"
                          placeholder="Display label"
                          value={lnk.label}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.personal.links[i].label = e.target.value;
                            })
                          }
                        />
                        <input
                          className="studio-input text-xs"
                          placeholder="https://..."
                          value={lnk.url}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.personal.links[i].url = e.target.value;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.personal.links.splice(i, 1);
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="mx-auto h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                  <div className="studio-panel p-3.5">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Passport Photo</span>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <input
                          type="checkbox"
                          checked={resume.design.showPhoto}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.design.showPhoto = e.target.checked;
                            })
                          }
                          className="accent-teal-600"
                        />
                        Show on CV
                      </label>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="studio-btn cursor-pointer border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-700 hover:bg-slate-50">
                        <Camera className="h-3.5 w-3.5" /> Upload &amp; Crop
                        <input
                          type="file"
                          accept="image/*"
                          className="hidden"
                          onChange={(e) => {
                            const f = e.target.files?.[0];
                            if (!f) return;
                            const reader = new FileReader();
                            reader.onload = () => setCropSrc(String(reader.result));
                            reader.readAsDataURL(f);
                            e.target.value = '';
                          }}
                        />
                      </label>
                      {resume.personal.photoDataUrl && (
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.personal.photoDataUrl = '';
                            })
                          }
                          className="text-xs font-semibold text-rose-600 hover:underline"
                        >
                          Remove
                        </button>
                      )}
                    </div>
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold text-slate-700">Digital Signature</span>
                      <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
                        <input
                          type="checkbox"
                          checked={resume.design.showSignature}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.design.showSignature = e.target.checked;
                            })
                          }
                          className="accent-teal-600"
                        />
                        Show on CV
                      </label>
                    </div>
                    <SignaturePadWidget
                      value={resume.personal.signatureDataUrl}
                      onChange={(url) =>
                        updateResume((d) => {
                          d.personal.signatureDataUrl = url;
                        })
                      }
                    />
                  </div>
                </div>

                <div className="studio-panel p-3.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-700">
                    <input
                      type="checkbox"
                      checked={resume.design.showPersonalExtras}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.design.showPersonalExtras = e.target.checked;
                        })
                      }
                      className="accent-teal-600"
                    />
                    Include Regional / Gov Personal Details (Father/Mother Name, DOB, Blood Group, Nationality)
                  </label>
                  {resume.design.showPersonalExtras && (
                    <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
                      <input
                        className="studio-input text-xs"
                        placeholder="Father's Name"
                        value={resume.personal.fatherName}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.personal.fatherName = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Mother's Name"
                        value={resume.personal.motherName}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.personal.motherName = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="DOB (DD/MM/YYYY)"
                        value={resume.personal.dateOfBirth}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.personal.dateOfBirth = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Blood Group"
                        value={resume.personal.bloodGroup}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.personal.bloodGroup = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Nationality"
                        value={resume.personal.nationality}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.personal.nationality = e.target.value;
                          })
                        }
                      />
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: EXPERIENCE & PROJECTS */}
            {tab === 'experience' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Work / Contract / Government Experience
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateResume((d) => {
                        d.experience.unshift({
                          id: `exp-${Date.now()}`,
                          company: 'Organization Name',
                          role: 'Role Title',
                          employmentType: 'Full-Time',
                          location: 'City / Remote',
                          startDate: 'Start Date',
                          endDate: 'Present',
                          current: true,
                          bullets: ['Describe a measurable project outcome or improvement you led.'],
                        });
                      })
                    }
                    className="studio-btn bg-teal-700 px-3 py-1.5 text-xs text-white hover:bg-teal-800"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Experience
                  </button>
                </div>

                {resume.experience.map((exp, idx) => (
                  <div key={exp.id} className="studio-panel p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono-tech text-xs font-bold text-slate-800">
                        #{idx + 1} — {exp.company || 'Company'}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateResume((d) => {
                            d.experience.splice(idx, 1);
                          })
                        }
                        className="text-xs font-semibold text-rose-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        className="studio-input text-xs"
                        placeholder="Role / Title"
                        value={exp.role}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].role = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Company / Ministry / Client"
                        value={exp.company}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].company = e.target.value;
                          })
                        }
                      />
                      <select
                        className="studio-input text-xs"
                        value={exp.employmentType}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].employmentType = e.target.value as EmploymentType;
                          })
                        }
                      >
                        <option value="Full-Time">Full-Time</option>
                        <option value="Contract">Contract</option>
                        <option value="Freelance">Freelance</option>
                        <option value="Government">Government</option>
                        <option value="Consulting">Consulting</option>
                        <option value="Internship">Internship</option>
                      </select>
                      <input
                        className="studio-input text-xs"
                        placeholder="Start (e.g. Jan 2023)"
                        value={exp.startDate}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].startDate = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="End (or Present)"
                        disabled={exp.current}
                        value={exp.current ? 'Present' : exp.endDate}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].endDate = e.target.value;
                          })
                        }
                      />
                      <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                        <input
                          type="checkbox"
                          checked={exp.current}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.experience[idx].current = e.target.checked;
                            })
                          }
                          className="accent-teal-600"
                        />
                        Current Role
                      </label>
                      <input
                        className="studio-input text-xs"
                        placeholder="Location"
                        value={exp.location}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].location = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Optional Grade / Pay Scale"
                        value={exp.gradeOrPayScale ?? ''}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].gradeOrPayScale = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Optional Hrs/Week (40 hrs/wk)"
                        value={exp.hoursPerWeek ?? ''}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].hoursPerWeek = e.target.value;
                          })
                        }
                      />
                    </div>

                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase text-slate-500">Achievement Bullets</span>
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.experience[idx].bullets.push('');
                            })
                          }
                          className="text-xs font-bold text-teal-700 hover:underline"
                        >
                          + Add Bullet
                        </button>
                      </div>
                      {exp.bullets.map((b, bIdx) => (
                        <div key={bIdx} className="flex items-start gap-1.5">
                          <textarea
                            rows={2}
                            className="studio-input text-xs"
                            value={b}
                            onChange={(e) =>
                              updateResume((d) => {
                                d.experience[idx].bullets[bIdx] = e.target.value;
                              })
                            }
                          />
                          <button
                            type="button"
                            title="Refine Bullet with Smart Writing Assistant"
                            disabled={improvingBulletKey === `${idx}-${bIdx}` || !b.trim()}
                            onClick={() => handleImproveBullet(idx, bIdx, b)}
                            className="studio-btn shrink-0 border border-amber-200 bg-amber-50 p-2 text-amber-700 hover:bg-amber-100"
                          >
                            <Sparkles className={`h-3.5 w-3.5 ${improvingBulletKey === `${idx}-${bIdx}` ? 'animate-spin' : ''}`} />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              updateResume((d) => {
                                d.experience[idx].bullets.splice(bIdx, 1);
                              })
                            }
                            className="rounded-lg border border-slate-200 bg-white p-2 text-rose-600 hover:bg-rose-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}

                <div className="border-t border-slate-200 pt-4">
                  <div className="mb-2.5 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Projects &amp; Case Studies</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.projects.push({
                            id: `prj-${Date.now()}`,
                            name: 'Project Title',
                            roleOrClient: 'Your Role',
                            url: '',
                            date: 'Year',
                            techStack: ['Tool A', 'Tool B'],
                            bullets: ['Describe the problem solved and measurable outcome.'],
                          });
                        })
                      }
                      className="studio-btn border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3.5 w-3.5" /> Add Project
                    </button>
                  </div>
                  {resume.projects.map((p, idx) => (
                    <div key={p.id} className="studio-panel mb-2 p-3 space-y-2">
                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <input
                          className="studio-input text-xs"
                          placeholder="Project Name"
                          value={p.name}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.projects[idx].name = e.target.value;
                            })
                          }
                        />
                        <input
                          className="studio-input text-xs"
                          placeholder="Client / Role"
                          value={p.roleOrClient}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.projects[idx].roleOrClient = e.target.value;
                            })
                          }
                        />
                        <input
                          className="studio-input text-xs"
                          placeholder="URL"
                          value={p.url}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.projects[idx].url = e.target.value;
                            })
                          }
                        />
                        <input
                          className="studio-input text-xs"
                          placeholder="Stack (comma-separated)"
                          value={p.techStack.join(', ')}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.projects[idx].techStack = e.target.value
                                .split(',')
                                .map((s) => s.trim())
                                .filter(Boolean);
                            })
                          }
                        />
                      </div>
                      <textarea
                        rows={2}
                        className="studio-input text-xs"
                        placeholder="Summary / bullets (one per line)"
                        value={p.bullets.join('\n')}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.projects[idx].bullets = e.target.value.split('\n');
                          })
                        }
                      />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: SKILLS & EDUCATION */}
            {tab === 'skills-edu' && (
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Skill Categories</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.skills.push({ id: `sk-${Date.now()}`, category: 'Tools & Domain', items: [] });
                        })
                      }
                      className="studio-btn border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" /> Add Group
                    </button>
                  </div>
                  {resume.skills.map((grp, idx) => (
                    <div key={grp.id} className="studio-panel mb-2 p-3 space-y-2">
                      <div className="flex gap-2">
                        <input
                          className="studio-input text-xs font-bold"
                          value={grp.category}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.skills[idx].category = e.target.value;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.skills.splice(idx, 1);
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <input
                        className="studio-input text-xs"
                        placeholder="Comma-separated skills (Skill A, Skill B, Skill C...)"
                        value={grp.items.join(', ')}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.skills[idx].items = e.target.value
                              .split(',')
                              .map((s) => s.trim())
                              .filter(Boolean);
                          })
                        }
                      />
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Education &amp; Academic Degrees</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.education.push({
                            id: `edu-${Date.now()}`,
                            degree: 'Degree / Diploma',
                            field: '',
                            institution: 'University / Board',
                            boardOrUniversity: '',
                            location: '',
                            startYear: '2020',
                            endYear: '2024',
                            score: '',
                            honors: '',
                          });
                        })
                      }
                      className="studio-btn border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700 hover:bg-slate-50"
                    >
                      <Plus className="h-3 w-3" /> Add Education
                    </button>
                  </div>
                  {resume.education.map((ed, idx) => (
                    <div key={ed.id} className="studio-panel mb-2 grid grid-cols-2 gap-2 p-3 sm:grid-cols-3">
                      <input
                        className="studio-input text-xs"
                        placeholder="Degree / 10th / 12th"
                        value={ed.degree}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.education[idx].degree = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Institution"
                        value={ed.institution}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.education[idx].institution = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="University / Board"
                        value={ed.boardOrUniversity}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.education[idx].boardOrUniversity = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Start Year"
                        value={ed.startYear}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.education[idx].startYear = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="End Year"
                        value={ed.endYear}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.education[idx].endYear = e.target.value;
                          })
                        }
                      />
                      <div className="flex gap-1">
                        <input
                          className="studio-input text-xs"
                          placeholder="GPA / %"
                          value={ed.score}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.education[idx].score = e.target.value;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.education.splice(idx, 1);
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Languages</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.languages.push({ id: `lang-${Date.now()}`, name: 'Language Name', proficiency: 'Conversational' });
                        })
                      }
                      className="studio-btn border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                    >
                      + Add Language
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {resume.languages.map((l, idx) => (
                      <div key={l.id} className="flex gap-1.5">
                        <input
                          className="studio-input text-xs"
                          value={l.name}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.languages[idx].name = e.target.value;
                            })
                          }
                        />
                        <select
                          className="studio-input text-xs"
                          value={l.proficiency}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.languages[idx].proficiency = e.target.value as LanguageItem['proficiency'];
                            })
                          }
                        >
                          <option>Native</option>
                          <option>Fluent</option>
                          <option>Professional</option>
                          <option>Conversational</option>
                          <option>Basic</option>
                        </select>
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.languages.splice(idx, 1);
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2 text-rose-600"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 4: CREDENTIALS, GOV, ACADEMIC & CUSTOM SECTIONS */}
            {tab === 'extras' && (
              <div className="space-y-4">
                <div>
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Certifications &amp; Licenses</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.certifications.push({
                            id: `cert-${Date.now()}`,
                            name: 'Certification Name',
                            issuer: 'Issuing Body',
                            date: '2026',
                            credentialId: '',
                          });
                        })
                      }
                      className="studio-btn border border-slate-200 bg-white px-2.5 py-1 text-xs text-slate-700"
                    >
                      + Add Cert
                    </button>
                  </div>
                  {resume.certifications.map((c, idx) => (
                    <div key={c.id} className="mb-1.5 grid grid-cols-[1fr_1fr_70px_34px] gap-1.5">
                      <input
                        className="studio-input text-xs"
                        placeholder="Name"
                        value={c.name}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.certifications[idx].name = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Issuer"
                        value={c.issuer}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.certifications[idx].issuer = e.target.value;
                          })
                        }
                      />
                      <input
                        className="studio-input text-xs"
                        placeholder="Year"
                        value={c.date}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.certifications[idx].date = e.target.value;
                          })
                        }
                      />
                      <button
                        type="button"
                        onClick={() =>
                          updateResume((d) => {
                            d.certifications.splice(idx, 1);
                          })
                        }
                        className="rounded-lg border border-slate-200 bg-white text-rose-600"
                      >
                        <Trash2 className="mx-auto h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-2">
                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-700">Awards &amp; Honors</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateResume((d) => {
                            d.awards.push({ id: `aw-${Date.now()}`, title: 'Award', issuer: '', date: '2026', description: '' });
                          })
                        }
                        className="text-xs font-bold text-teal-700"
                      >
                        + Add
                      </button>
                    </div>
                    {resume.awards.map((a, idx) => (
                      <div key={a.id} className="mb-1.5 flex gap-1">
                        <input
                          className="studio-input text-xs"
                          value={a.title}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.awards[idx].title = e.target.value;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.awards.splice(idx, 1);
                            })
                          }
                          className="rounded-lg border border-slate-200 px-2.5 text-rose-600"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>

                  <div>
                    <div className="mb-1.5 flex items-center justify-between">
                      <span className="text-xs font-bold uppercase text-slate-700">Publications / Patents</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateResume((d) => {
                            d.publications.push({
                              id: `pub-${Date.now()}`,
                              title: 'Paper or Patent Title',
                              venue: 'Journal / Patent Office',
                              date: '2026',
                              url: '',
                              authors: '',
                            });
                          })
                        }
                        className="text-xs font-bold text-teal-700"
                      >
                        + Add
                      </button>
                    </div>
                    {resume.publications.map((p, idx) => (
                      <div key={p.id} className="mb-1.5 flex gap-1">
                        <input
                          className="studio-input text-xs"
                          value={p.title}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.publications[idx].title = e.target.value;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.publications.splice(idx, 1);
                            })
                          }
                          className="rounded-lg border border-slate-200 px-2.5 text-rose-600"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <h3 className="mb-1.5 text-xs font-bold uppercase text-slate-700">Declaration (Gov &amp; Campus CVs)</h3>
                  <textarea
                    rows={2}
                    className="studio-input mb-2 text-xs"
                    value={resume.declaration.text}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.declaration.text = e.target.value;
                      })
                    }
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      className="studio-input text-xs"
                      placeholder="Place"
                      value={resume.declaration.place}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.declaration.place = e.target.value;
                        })
                      }
                    />
                    <input
                      className="studio-input text-xs"
                      placeholder="Date"
                      value={resume.declaration.date}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.declaration.date = e.target.value;
                        })
                      }
                    />
                  </div>
                </div>

                <div className="border-t border-slate-200 pt-3">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">Custom Universal Sections</h3>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.customSections.push({
                            id: `cs-${Date.now()}`,
                            title: 'Security Clearances / Exam Ranks',
                            visible: true,
                            items: [{ id: `csi-${Date.now()}`, heading: 'Item Title', subHeading: '', date: '2026', detail: 'Details...' }],
                          });
                        })
                      }
                      className="studio-btn bg-slate-900 px-3 py-1.5 text-xs text-white"
                    >
                      + New Custom Section
                    </button>
                  </div>
                  {resume.customSections.map((cs, csIdx) => (
                    <div key={cs.id} className="studio-panel mb-2 p-3 space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          className="studio-input text-xs font-bold"
                          value={cs.title}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.customSections[csIdx].title = e.target.value;
                            })
                          }
                        />
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.customSections.splice(csIdx, 1);
                            })
                          }
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-rose-600"
                        >
                          Delete
                        </button>
                      </div>
                      {cs.items.map((item, iIdx) => (
                        <div key={item.id} className="grid grid-cols-3 gap-1.5">
                          <input
                            className="studio-input text-xs"
                            placeholder="Heading"
                            value={item.heading}
                            onChange={(e) =>
                              updateResume((d) => {
                                d.customSections[csIdx].items[iIdx].heading = e.target.value;
                              })
                            }
                          />
                          <input
                            className="studio-input text-xs"
                            placeholder="Date"
                            value={item.date}
                            onChange={(e) =>
                              updateResume((d) => {
                                d.customSections[csIdx].items[iIdx].date = e.target.value;
                              })
                            }
                          />
                          <input
                            className="studio-input text-xs"
                            placeholder="Details"
                            value={item.detail}
                            onChange={(e) =>
                              updateResume((d) => {
                                d.customSections[csIdx].items[iIdx].detail = e.target.value;
                              })
                            }
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 5: COVER PAGE / COVER LETTER */}
            {tab === 'cover-letter' && (
              <div className="space-y-4">
                <div className="studio-panel flex flex-wrap items-center justify-between gap-3 p-3.5">
                  <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                    <input
                      type="checkbox"
                      checked={resume.coverLetter.enabled}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.coverLetter.enabled = e.target.checked;
                        })
                      }
                      className="h-4 w-4 accent-teal-600"
                    />
                    Include Cover Letter Page Before Resume (Shown in Preview &amp; PDF)
                  </label>
                  <button
                    type="button"
                    disabled={draftingCover}
                    onClick={async () => {
                      if (!currentUser) {
                        setActiveLayer('auth');
                        return;
                      }
                      setDraftingCover(true);
                      try {
                        const res = await draftCoverLetterWithAI({
                          resume,
                          jdText: jobDescription,
                          companyName: resume.coverLetter.companyName,
                          slots: aiSlots,
                          onSlotUpdate: updateAISlot,
                        });
                        pushTelemetry(res.telemetry);
                        updateResume((d) => {
                          d.coverLetter.enabled = true;
                          d.coverLetter.subject = res.data.subject;
                          d.coverLetter.body = res.data.body;
                        });
                        showToast('Cover page drafted from your resume and JD.');
                      } finally {
                        setDraftingCover(false);
                      }
                    }}
                    className="studio-btn btn-sheen bg-teal-700 px-3 py-1.5 text-xs text-white hover:bg-teal-800"
                  >
                    <Sparkles className={`h-3.5 w-3.5 ${draftingCover ? 'animate-spin' : ''}`} />
                    {draftingCover ? 'Drafting...' : 'Auto-Draft From Resume & JD'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Recipient Name</label>
                    <input
                      className="studio-input text-xs"
                      value={resume.coverLetter.recipientName}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.coverLetter.recipientName = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Recipient Title / Department</label>
                    <input
                      className="studio-input text-xs"
                      value={resume.coverLetter.recipientTitle}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.coverLetter.recipientTitle = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Company / Organization</label>
                    <input
                      className="studio-input text-xs"
                      value={resume.coverLetter.companyName}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.coverLetter.companyName = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Date</label>
                    <input
                      className="studio-input text-xs"
                      value={resume.coverLetter.date}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.coverLetter.date = e.target.value;
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Subject / Re: Line</label>
                  <input
                    className="studio-input text-xs"
                    value={resume.coverLetter.subject}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.coverLetter.subject = e.target.value;
                      })
                    }
                  />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Greeting</label>
                    <input
                      className="studio-input text-xs"
                      value={resume.coverLetter.greeting}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.coverLetter.greeting = e.target.value;
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">Sign-Off Closing</label>
                    <input
                      className="studio-input text-xs"
                      value={resume.coverLetter.closing}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.coverLetter.closing = e.target.value;
                        })
                      }
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-semibold text-slate-600">Letter Body (Separate paragraphs with blank lines)</label>
                  <textarea
                    rows={7}
                    className="studio-input text-xs leading-relaxed"
                    value={resume.coverLetter.body}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.coverLetter.body = e.target.value;
                      })
                    }
                  />
                </div>
              </div>
            )}

            {/* TAB 6: TEMPLATES & LAYOUT */}
            {tab === 'design' && (
              <div className="space-y-5">
                <div>
                  <h3 className="mb-2.5 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-slate-700">
                    <Layers className="h-3.5 w-3.5 text-teal-600" /> Choose From 8 Templates
                  </h3>
                  <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    {TEMPLATE_CATALOG.map((tpl) => {
                      const active = resume.design.templateId === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.design.templateId = tpl.id;
                              d.design.accentColor = tpl.defaultAccent;
                              d.design.fontFamily = tpl.defaultFont;
                            })
                          }
                          className={`group flex gap-3 rounded-xl border p-3 text-left transition-all ${
                            active
                              ? 'border-teal-600 bg-teal-50/70 ring-2 ring-teal-500/20'
                              : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                          }`}
                        >
                          {/* Mini wireframe preview */}
                          <div
                            className="flex h-14 w-11 shrink-0 flex-col gap-1 rounded border bg-white p-1.5 shadow-2xs"
                            style={{ borderColor: tpl.defaultAccent }}
                          >
                            <div className="h-1.5 w-full rounded-xs" style={{ backgroundColor: tpl.defaultAccent }} />
                            {tpl.columns === '2-Column' ? (
                              <div className="grid flex-1 grid-cols-[1.4fr_1fr] gap-1">
                                <div className="space-y-1">
                                  <div className="h-1 w-full bg-slate-300" />
                                  <div className="h-1 w-4/5 bg-slate-200" />
                                  <div className="h-1 w-full bg-slate-200" />
                                </div>
                                <div className="space-y-1 border-l border-slate-200 pl-1">
                                  <div className="h-1 w-full bg-slate-300" />
                                  <div className="h-1 w-3/4 bg-slate-200" />
                                </div>
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <div className="h-1 w-4/5 bg-slate-300" />
                                <div className="h-1 w-full bg-slate-200" />
                                <div className="h-1 w-3/4 bg-slate-200" />
                                <div className="h-1 w-full bg-slate-200" />
                              </div>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-1">
                              <span className="text-xs font-bold text-slate-900">{tpl.name}</span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.2 font-mono-tech text-[10px] font-semibold text-slate-600">
                                {tpl.columns}
                              </span>
                            </div>
                            <div className="mt-0.5 text-[11px] text-slate-500">{tpl.bestFor}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-t border-slate-200 pt-4 sm:grid-cols-4">
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Paper Size</label>
                    <select
                      className="studio-input text-xs"
                      value={resume.design.pageFormat}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.design.pageFormat = e.target.value as 'A4' | 'Letter';
                        })
                      }
                    >
                      <option value="A4">A4 (210×297mm)</option>
                      <option value="Letter">US Letter</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Typography</label>
                    <select
                      className="studio-input text-xs"
                      value={resume.design.fontFamily}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.design.fontFamily = e.target.value as typeof resume.design.fontFamily;
                        })
                      }
                    >
                      <option value="sans">IBM Plex Sans</option>
                      <option value="serif">Classic Serif</option>
                      <option value="editorial">Source Serif Editorial</option>
                      <option value="mono">ATS Monospace</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Font ({resume.design.fontSizePt}pt)</label>
                    <input
                      type="range"
                      min={8.5}
                      max={12}
                      step={0.2}
                      value={resume.design.fontSizePt}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.design.fontSizePt = Number(e.target.value);
                        })
                      }
                      className="w-full accent-teal-600"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-[11px] font-bold uppercase text-slate-500">Margin ({resume.design.marginMm}mm)</label>
                    <input
                      type="range"
                      min={8}
                      max={22}
                      step={1}
                      value={resume.design.marginMm}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.design.marginMm = Number(e.target.value);
                        })
                      }
                      className="w-full accent-teal-600"
                    />
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold uppercase text-slate-600">Accent:</span>
                  {ACCENT_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.design.accentColor = hex;
                        })
                      }
                      className={`h-6 w-6 rounded-full border-2 transition ${
                        resume.design.accentColor === hex ? 'scale-110 border-slate-900 ring-2 ring-teal-300' : 'border-white shadow-xs'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  ))}
                  <input
                    type="color"
                    value={resume.design.accentColor}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.design.accentColor = e.target.value;
                      })
                    }
                    className="h-6 w-8 cursor-pointer rounded border border-slate-300"
                  />
                  <label className="ml-4 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                    Skills Style:
                    <select
                      className="studio-input w-auto py-1 text-xs"
                      value={resume.design.skillsStyle}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.design.skillsStyle = e.target.value as 'tags' | 'inline';
                        })
                      }
                    >
                      <option value="tags">Chips / Tags</option>
                      <option value="inline">Inline Plaintext</option>
                    </select>
                  </label>
                </div>

                <div className="border-t border-slate-200 pt-4">
                  <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-700">
                    Section Visibility &amp; Ordering
                  </h3>
                  <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                    {resume.sectionOrder.map((sec, idx) => (
                      <div
                        key={sec.id}
                        className={`flex items-center justify-between rounded-lg border px-3 py-2 text-xs transition ${
                          sec.visible ? 'border-slate-200 bg-white font-semibold text-slate-800' : 'border-slate-200 bg-slate-50 text-slate-400'
                        }`}
                      >
                        <button type="button" onClick={() => toggleSection(sec.id)} className="flex items-center gap-2 text-left">
                          {sec.visible ? <Eye className="h-3.5 w-3.5 text-teal-600" /> : <EyeOff className="h-3.5 w-3.5" />}
                          <span>{sec.label}</span>
                        </button>
                        <div className="flex gap-1">
                          <button
                            type="button"
                            disabled={idx === 0}
                            onClick={() => moveSection(sec.id, -1)}
                            className="rounded border border-slate-200 px-1 py-0.5 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowUp className="h-3 w-3" />
                          </button>
                          <button
                            type="button"
                            disabled={idx === resume.sectionOrder.length - 1}
                            onClick={() => moveSection(sec.id, 1)}
                            className="rounded border border-slate-200 px-1 py-0.5 hover:bg-slate-100 disabled:opacity-30"
                          >
                            <ArrowDown className="h-3 w-3" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right Live A4/Letter Preview (40% width) */}
        <div className="flex flex-col lg:sticky lg:top-20 lg:h-[calc(100vh-6.25rem)]">
          <div className="no-print studio-card mb-2.5 flex shrink-0 items-center justify-between px-4 py-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-800">Live {resume.design.pageFormat} Preview</span>
              <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {TEMPLATE_CATALOG.find((t) => t.id === resume.design.templateId)?.name}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-xs font-bold text-slate-600">{Math.round(previewScale * 100)}%</span>
              <input
                type="range"
                min={0.45}
                max={0.95}
                step={0.05}
                value={previewScale}
                onChange={(e) => setPreviewScale(Number(e.target.value))}
                className="w-24 accent-teal-600"
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="studio-btn bg-slate-900 px-2.5 py-1 text-[11px] text-white hover:bg-slate-800"
              >
                <Download className="h-3 w-3" /> PDF
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-auto rounded-2xl border border-slate-200 bg-slate-200/70 p-4 print:overflow-visible print:border-0 print:bg-white print:p-0">
            <div
              className="print-only-sheet origin-top-left transition-transform duration-200"
              style={{
                transform: `scale(${previewScale})`,
                width: resume.design.pageFormat === 'A4' ? '210mm' : '215.9mm',
                marginRight: `calc((${previewScale} - 1) * ${resume.design.pageFormat === 'A4' ? '210mm' : '215.9mm'})`,
                marginBottom: `calc((${previewScale} - 1) * 297mm)`,
              }}
            >
              <ResumePreviewSheet resume={resume} sheetRef={sheetRef} />
            </div>
          </div>
        </div>
      </div>

      {cropSrc && (
        <PhotoCropModal
          imageSrc={cropSrc}
          onClose={() => setCropSrc(null)}
          onSave={(dataUrl) => {
            updateResume((d) => {
              d.personal.photoDataUrl = dataUrl;
              d.design.showPhoto = true;
            });
            setCropSrc(null);
            showToast('Passport photo cropped & applied.');
          }}
        />
      )}
    </div>
  );
};
