import React, { useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Camera,
  Download,
  Eye,
  EyeOff,
  FileCode,
  FileText,
  Layers,
  Minimize2,
  Plus,
  Printer,
  Redo2,
  Sparkles,
  Trash2,
  Undo2,
  Upload,
} from 'lucide-react';
import { RESUME_PRESETS } from '../data/presets';
import { TEMPLATE_CATALOG } from '../data/templates';
import { improveSingleBulletWithAI } from '../lib/aiTailor';
import { computeResumeDensity } from '../lib/atsEngine';
import { exportResumeAsMarkdown, importFromJsonText, importFromLinkedInZip } from '../lib/importers';
import { useAppStore } from '../store/useAppStore';
import type { EmploymentType, LanguageItem } from '../types/resume';
import { PhotoCropModal, SignaturePadWidget } from './MediaCropModal';
import { ResumePreviewSheet } from './ResumePreviewSheet';

type EditorTab = 'identity' | 'experience' | 'skills-edu' | 'extras' | 'design';

const ACCENT_SWATCHES = ['#1d4ed8', '#0f172a', '#1e3a8a', '#0f4c81', '#127e3b', '#b45309', '#991b1b', '#4338ca'];

export const BuilderLayer: React.FC = () => {
  const {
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
  const [previewScale, setPreviewScale] = useState(0.66);
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);
  const [improvingBulletKey, setImprovingBulletKey] = useState<string | null>(null);

  const sheetRef = useRef<HTMLDivElement | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  const density = computeResumeDensity(resume);

  const showToast = (msg: string) => {
    setStatusBanner(msg);
    setTimeout(() => setStatusBanner((cur) => (cur === msg ? null : cur)), 4200);
  };

  /** Progressive 1-Page Auto-Fit Calibration (inspired by CV Builder's LayoutEngine.gs) */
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
      showToast(`Bullet refined via ${res.usedSlotLabel}: ${res.data.reason}`);
    } finally {
      setImprovingBulletKey(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Industrial Action Toolbar */}
      <div className="no-print swiss-card flex flex-wrap items-center justify-between gap-3 bg-[#f7f7f2] px-4 py-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <label className="font-mono-tech text-xs font-bold uppercase text-neutral-700">Preset:</label>
          <select
            className="border-1.5 border-black bg-white px-2.5 py-1 text-xs font-semibold"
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

          <button
            type="button"
            onClick={undo}
            disabled={undoStack.length === 0}
            title="Undo"
            className="swiss-btn bg-white px-2 py-1 text-xs font-bold"
          >
            <Undo2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={redoStack.length === 0}
            title="Redo"
            className="swiss-btn bg-white px-2 py-1 text-xs font-bold"
          >
            <Redo2 className="h-3.5 w-3.5" />
          </button>

          <span className="font-mono-tech border border-black bg-[#fff085] px-2 py-0.5 text-[11px] font-bold">
            DENSITY: {density.tier.toUpperCase()} ({density.itemCount})
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input ref={importRef} type="file" accept=".json,.zip" onChange={handleImportFile} className="hidden" />
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="swiss-btn flex items-center gap-1 bg-white px-2.5 py-1 text-xs font-bold"
          >
            <Upload className="h-3.5 w-3.5" /> Import JSON / LinkedIn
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
            className="swiss-btn flex items-center gap-1 bg-white px-2.5 py-1 text-xs font-bold"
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
            className="swiss-btn flex items-center gap-1 bg-white px-2.5 py-1 text-xs font-bold"
          >
            <FileText className="h-3.5 w-3.5" /> .MD
          </button>
          <button
            type="button"
            onClick={handleAutoFitOnePage}
            className="swiss-btn flex items-center gap-1 bg-amber-300 px-2.5 py-1 text-xs font-bold"
          >
            <Minimize2 className="h-3.5 w-3.5" /> Auto-Fit 1 Page
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="swiss-btn flex items-center gap-1.5 bg-blue-700 px-3 py-1 text-xs font-bold text-white"
          >
            <Printer className="h-3.5 w-3.5" /> Export PDF / Print
          </button>
        </div>
      </div>

      {statusBanner && (
        <div className="no-print border-2 border-black bg-[#eff6ff] px-3 py-2 text-xs font-bold text-blue-900">
          {statusBanner}
        </div>
      )}

      {/* Split-Pane Studio: Left Editor | Right Live A4 Preview */}
      <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[1.02fr_0.98fr]">
        {/* Left Editor Column */}
        <div className="no-print swiss-card p-4">
          {/* Sub-module Tabs */}
          <div className="mb-4 flex flex-wrap gap-1.5 border-b-2 border-black pb-3">
            {(
              [
                ['identity', '1. Identity & Media'],
                ['experience', '2. Experience & Projects'],
                ['skills-edu', '3. Skills & Education'],
                ['extras', '4. Certs, Gov & Custom'],
                ['design', '5. Templates & Sections'],
              ] as Array<[EditorTab, string]>
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setTab(id)}
                className={`border-1.5 border-black px-3 py-1.5 text-xs font-bold transition ${
                  tab === id ? 'bg-black text-white shadow-[2px_2px_0_#1d4ed8]' : 'bg-[#f7f7f2] hover:bg-[#e5e5dd]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* TAB 1: IDENTITY & MEDIA */}
          {tab === 'identity' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase">Full Name</label>
                  <input
                    className="swiss-input"
                    value={resume.personal.fullName}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.personal.fullName = e.target.value;
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase">Target Role / Headline</label>
                  <input
                    className="swiss-input"
                    value={resume.personal.targetRole}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.personal.targetRole = e.target.value;
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase">Email</label>
                  <input
                    className="swiss-input"
                    value={resume.personal.email}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.personal.email = e.target.value;
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase">Phone</label>
                  <input
                    className="swiss-input"
                    value={resume.personal.phone}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.personal.phone = e.target.value;
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase">Location / Remote Preference</label>
                  <input
                    className="swiss-input"
                    value={resume.personal.location}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.personal.location = e.target.value;
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase">Website / Portfolio</label>
                  <input
                    className="swiss-input"
                    value={resume.personal.website}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.personal.website = e.target.value;
                      })
                    }
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase">Availability / Rate Badge</label>
                  <input
                    className="swiss-input"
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
                  <label className="mb-1 block text-xs font-bold uppercase">Clearance / Gov Exam / License ID</label>
                  <input
                    className="swiss-input"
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
                <label className="mb-1 block text-xs font-bold uppercase">Professional Summary</label>
                <textarea
                  rows={3}
                  className="swiss-input"
                  value={resume.summary}
                  onChange={(e) =>
                    updateResume((d) => {
                      d.summary = e.target.value;
                    })
                  }
                />
              </div>

              {/* Social Links */}
              <div className="border-1.5 border-black bg-[#f7f7f2] p-3">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-bold uppercase">Links (LinkedIn, GitHub, Upwork, ORCID)</span>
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
                    className="swiss-btn bg-white px-2 py-0.5 text-xs font-bold"
                  >
                    <Plus className="mr-1 inline h-3 w-3" /> Add Link
                  </button>
                </div>
                <div className="space-y-2">
                  {resume.personal.links.map((lnk, i) => (
                    <div key={lnk.id} className="grid grid-cols-[115px_1fr_1fr_32px] gap-2">
                      <select
                        className="swiss-input text-xs"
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
                        className="swiss-input text-xs"
                        placeholder="Display label"
                        value={lnk.label}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.personal.links[i].label = e.target.value;
                          })
                        }
                      />
                      <input
                        className="swiss-input text-xs"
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
                        className="border border-black bg-white text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="mx-auto h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Photo Cropper + Signature Pad + Regional Extras */}
              <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                <div className="border-1.5 border-black bg-[#f7f7f2] p-3">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase">Passport Photo</span>
                    <label className="flex items-center gap-1 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={resume.design.showPhoto}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.design.showPhoto = e.target.checked;
                          })
                        }
                      />
                      Show on CV
                    </label>
                  </div>
                  <div className="flex items-center gap-3">
                    <label className="swiss-btn inline-flex cursor-pointer items-center gap-1.5 bg-white px-2.5 py-1.5 text-xs font-bold">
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
                        className="text-xs font-bold text-red-700 hover:underline"
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase">Digital Signature</span>
                    <label className="flex items-center gap-1 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={resume.design.showSignature}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.design.showSignature = e.target.checked;
                          })
                        }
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

              {/* Regional / Gov Personal Details Toggle */}
              <div className="border-1.5 border-black bg-[#f7f7f2] p-3">
                <label className="flex items-center gap-2 text-xs font-bold uppercase">
                  <input
                    type="checkbox"
                    checked={resume.design.showPersonalExtras}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.design.showPersonalExtras = e.target.checked;
                      })
                    }
                  />
                  Include Regional / Gov Personal Details (Father/Mother Name, DOB, Blood Group, Nationality)
                </label>
                {resume.design.showPersonalExtras && (
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                    <input
                      className="swiss-input text-xs"
                      placeholder="Father's Name"
                      value={resume.personal.fatherName}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.fatherName = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="Mother's Name"
                      value={resume.personal.motherName}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.motherName = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="DOB (DD/MM/YYYY)"
                      value={resume.personal.dateOfBirth}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.dateOfBirth = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="Blood Group"
                      value={resume.personal.bloodGroup}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.personal.bloodGroup = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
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
                <h3 className="text-xs font-bold uppercase tracking-wider">Work / Contract / Government Experience</h3>
                <button
                  type="button"
                  onClick={() =>
                    updateResume((d) => {
                      d.experience.unshift({
                        id: `exp-${Date.now()}`,
                        company: 'New Organization',
                        role: 'Role Title',
                        employmentType: 'Full-Time',
                        location: 'Remote',
                        startDate: 'Jan 2025',
                        endDate: 'Present',
                        current: true,
                        bullets: ['Delivered measurable project outcomes using modern tooling.'],
                      });
                    })
                  }
                  className="swiss-btn bg-blue-700 px-2.5 py-1 text-xs font-bold text-white"
                >
                  <Plus className="mr-1 inline h-3.5 w-3.5" /> Add Experience
                </button>
              </div>

              {resume.experience.map((exp, idx) => (
                <div key={exp.id} className="border-1.5 border-black bg-[#f7f7f2] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono-tech text-xs font-bold">#{idx + 1} — {exp.company || 'Company'}</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.experience.splice(idx, 1);
                        })
                      }
                      className="text-xs font-bold text-red-700 hover:underline"
                    >
                      Remove
                    </button>
                  </div>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    <input
                      className="swiss-input text-xs"
                      placeholder="Role / Title"
                      value={exp.role}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.experience[idx].role = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="Company / Ministry / Client"
                      value={exp.company}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.experience[idx].company = e.target.value;
                        })
                      }
                    />
                    <select
                      className="swiss-input text-xs"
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
                      className="swiss-input text-xs"
                      placeholder="Start (e.g. Jan 2023)"
                      value={exp.startDate}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.experience[idx].startDate = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="End (or Present)"
                      disabled={exp.current}
                      value={exp.current ? 'Present' : exp.endDate}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.experience[idx].endDate = e.target.value;
                        })
                      }
                    />
                    <label className="flex items-center gap-1.5 text-xs font-semibold">
                      <input
                        type="checkbox"
                        checked={exp.current}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.experience[idx].current = e.target.checked;
                          })
                        }
                      />
                      Current Role
                    </label>
                    <input
                      className="swiss-input text-xs"
                      placeholder="Location"
                      value={exp.location}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.experience[idx].location = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="Optional Pay Grade (GS-13 / Level 11)"
                      value={exp.gradeOrPayScale ?? ''}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.experience[idx].gradeOrPayScale = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="Optional Hrs/Week (40 hrs/wk)"
                      value={exp.hoursPerWeek ?? ''}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.experience[idx].hoursPerWeek = e.target.value;
                        })
                      }
                    />
                  </div>

                  {/* Bullets with Inline AI Rewrite */}
                  <div className="space-y-1.5 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase text-neutral-600">Achievement Bullets</span>
                      <button
                        type="button"
                        onClick={() =>
                          updateResume((d) => {
                            d.experience[idx].bullets.push('');
                          })
                        }
                        className="text-xs font-bold text-blue-700 hover:underline"
                      >
                        + Add Bullet
                      </button>
                    </div>
                    {exp.bullets.map((b, bIdx) => (
                      <div key={bIdx} className="flex items-start gap-1.5">
                        <textarea
                          rows={2}
                          className="swiss-input text-xs"
                          value={b}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.experience[idx].bullets[bIdx] = e.target.value;
                            })
                          }
                        />
                        <button
                          type="button"
                          title="AI Refine Bullet (with Multi-AI Failover)"
                          disabled={improvingBulletKey === `${idx}-${bIdx}` || !b.trim()}
                          onClick={() => handleImproveBullet(idx, bIdx, b)}
                          className="swiss-btn shrink-0 bg-[#fff085] px-2 py-1.5 text-[11px] font-bold"
                        >
                          <Sparkles className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            updateResume((d) => {
                              d.experience[idx].bullets.splice(bIdx, 1);
                            })
                          }
                          className="border border-black bg-white p-1.5 text-red-700"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              {/* Projects */}
              <div className="border-t-2 border-black pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider">Projects &amp; Case Studies</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateResume((d) => {
                        d.projects.push({
                          id: `prj-${Date.now()}`,
                          name: 'New Project',
                          roleOrClient: 'Lead Builder',
                          url: '',
                          date: '2026',
                          techStack: ['React', 'TypeScript'],
                          bullets: ['Built end-to-end solution with measurable performance gains.'],
                        });
                      })
                    }
                    className="swiss-btn bg-white px-2.5 py-1 text-xs font-bold"
                  >
                    <Plus className="mr-1 inline h-3.5 w-3.5" /> Add Project
                  </button>
                </div>
                {resume.projects.map((p, idx) => (
                  <div key={p.id} className="mb-2 border border-black bg-[#f7f7f2] p-2.5 space-y-2">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      <input
                        className="swiss-input text-xs"
                        placeholder="Project Name"
                        value={p.name}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.projects[idx].name = e.target.value;
                          })
                        }
                      />
                      <input
                        className="swiss-input text-xs"
                        placeholder="Client / Role"
                        value={p.roleOrClient}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.projects[idx].roleOrClient = e.target.value;
                          })
                        }
                      />
                      <input
                        className="swiss-input text-xs"
                        placeholder="URL"
                        value={p.url}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.projects[idx].url = e.target.value;
                          })
                        }
                      />
                      <input
                        className="swiss-input text-xs"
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
                      className="swiss-input text-xs"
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
                  <h3 className="text-xs font-bold uppercase tracking-wider">Skill Categories</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateResume((d) => {
                        d.skills.push({ id: `sk-${Date.now()}`, category: 'Tools & Domain', items: [] });
                      })
                    }
                    className="swiss-btn bg-white px-2.5 py-1 text-xs font-bold"
                  >
                    <Plus className="mr-1 inline h-3 w-3" /> Add Group
                  </button>
                </div>
                {resume.skills.map((grp, idx) => (
                  <div key={grp.id} className="mb-2 border border-black bg-[#f7f7f2] p-2.5 space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        className="swiss-input text-xs font-bold"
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
                        className="border border-black bg-white px-2 text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    <input
                      className="swiss-input text-xs"
                      placeholder="Comma-separated skills (TypeScript, React, SQL...)"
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

              <div className="border-t-2 border-black pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider">Education &amp; Academic Degrees</h3>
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
                    className="swiss-btn bg-white px-2.5 py-1 text-xs font-bold"
                  >
                    <Plus className="mr-1 inline h-3 w-3" /> Add Education
                  </button>
                </div>
                {resume.education.map((ed, idx) => (
                  <div key={ed.id} className="mb-2 grid grid-cols-2 gap-2 border border-black bg-[#f7f7f2] p-2.5 sm:grid-cols-3">
                    <input
                      className="swiss-input text-xs"
                      placeholder="Degree / 10th / 12th"
                      value={ed.degree}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.education[idx].degree = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="Institution"
                      value={ed.institution}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.education[idx].institution = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="University / Board"
                      value={ed.boardOrUniversity}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.education[idx].boardOrUniversity = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="Start Year"
                      value={ed.startYear}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.education[idx].startYear = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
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
                        className="swiss-input text-xs"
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
                        className="border border-black bg-white px-2 text-red-700"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>

              {/* Languages */}
              <div className="border-t-2 border-black pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider">Languages</h3>
                  <button
                    type="button"
                    onClick={() =>
                      updateResume((d) => {
                        d.languages.push({ id: `lang-${Date.now()}`, name: 'Spanish', proficiency: 'Conversational' });
                      })
                    }
                    className="swiss-btn bg-white px-2 py-0.5 text-xs font-bold"
                  >
                    + Add Language
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {resume.languages.map((l, idx) => (
                    <div key={l.id} className="flex gap-1.5">
                      <input
                        className="swiss-input text-xs"
                        value={l.name}
                        onChange={(e) =>
                          updateResume((d) => {
                            d.languages[idx].name = e.target.value;
                          })
                        }
                      />
                      <select
                        className="swiss-input text-xs"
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
                        className="border border-black bg-white px-2 text-red-700"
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
              {/* Certifications */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider">Certifications &amp; Licenses</h3>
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
                    className="swiss-btn bg-white px-2 py-0.5 text-xs font-bold"
                  >
                    + Add Cert
                  </button>
                </div>
                {resume.certifications.map((c, idx) => (
                  <div key={c.id} className="mb-1.5 grid grid-cols-[1fr_1fr_70px_32px] gap-1.5">
                    <input
                      className="swiss-input text-xs"
                      placeholder="Name"
                      value={c.name}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.certifications[idx].name = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
                      placeholder="Issuer"
                      value={c.issuer}
                      onChange={(e) =>
                        updateResume((d) => {
                          d.certifications[idx].issuer = e.target.value;
                        })
                      }
                    />
                    <input
                      className="swiss-input text-xs"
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
                      className="border border-black bg-white text-red-700"
                    >
                      <Trash2 className="mx-auto h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>

              {/* Publications & Awards */}
              <div className="grid grid-cols-1 gap-3 border-t border-black pt-3 sm:grid-cols-2">
                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase">Awards &amp; Honors</span>
                    <button
                      type="button"
                      onClick={() =>
                        updateResume((d) => {
                          d.awards.push({ id: `aw-${Date.now()}`, title: 'Award', issuer: '', date: '2026', description: '' });
                        })
                      }
                      className="text-xs font-bold text-blue-700"
                    >
                      + Add
                    </button>
                  </div>
                  {resume.awards.map((a, idx) => (
                    <div key={a.id} className="mb-1.5 flex gap-1">
                      <input
                        className="swiss-input text-xs"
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
                        className="border border-black px-2 text-red-700"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-bold uppercase">Publications / Patents</span>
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
                      className="text-xs font-bold text-blue-700"
                    >
                      + Add
                    </button>
                  </div>
                  {resume.publications.map((p, idx) => (
                    <div key={p.id} className="mb-1.5 flex gap-1">
                      <input
                        className="swiss-input text-xs"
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
                        className="border border-black px-2 text-red-700"
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {/* Declaration */}
              <div className="border-t border-black pt-3">
                <h3 className="mb-1.5 text-xs font-bold uppercase">Declaration (Optional / Gov &amp; Campus CVs)</h3>
                <textarea
                  rows={2}
                  className="swiss-input mb-2 text-xs"
                  value={resume.declaration.text}
                  onChange={(e) =>
                    updateResume((d) => {
                      d.declaration.text = e.target.value;
                    })
                  }
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    className="swiss-input text-xs"
                    placeholder="Place"
                    value={resume.declaration.place}
                    onChange={(e) =>
                      updateResume((d) => {
                        d.declaration.place = e.target.value;
                      })
                    }
                  />
                  <input
                    className="swiss-input text-xs"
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

              {/* Unlimited Custom Dynamic Sections */}
              <div className="border-t-2 border-black pt-3">
                <div className="mb-2 flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider">Custom Universal Sections</h3>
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
                    className="swiss-btn bg-black px-2.5 py-1 text-xs font-bold text-white"
                  >
                    + New Custom Section
                  </button>
                </div>
                {resume.customSections.map((cs, csIdx) => (
                  <div key={cs.id} className="mb-2 border border-black bg-[#f7f7f2] p-2.5 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        className="swiss-input text-xs font-bold"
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
                        className="border border-black bg-white px-2 py-1 text-xs font-bold text-red-700"
                      >
                        Delete
                      </button>
                    </div>
                    {cs.items.map((item, iIdx) => (
                      <div key={item.id} className="grid grid-cols-3 gap-1.5">
                        <input
                          className="swiss-input text-xs"
                          placeholder="Heading"
                          value={item.heading}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.customSections[csIdx].items[iIdx].heading = e.target.value;
                            })
                          }
                        />
                        <input
                          className="swiss-input text-xs"
                          placeholder="Date"
                          value={item.date}
                          onChange={(e) =>
                            updateResume((d) => {
                              d.customSections[csIdx].items[iIdx].date = e.target.value;
                            })
                          }
                        />
                        <input
                          className="swiss-input text-xs"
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

          {/* TAB 5: TEMPLATES, TYPOGRAPHY & SECTION CONTROLS */}
          {tab === 'design' && (
            <div className="space-y-4">
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider">
                  <Layers className="h-3.5 w-3.5" /> Choose From 8 Industrial &amp; ATS Templates
                </h3>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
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
                        className={`border-1.5 border-black p-2.5 text-left transition ${
                          active ? 'bg-[#eff6ff] shadow-[3px_3px_0_#1d4ed8]' : 'bg-[#f7f7f2] hover:bg-white'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-extrabold">{tpl.name}</span>
                          <span className="font-mono-tech border border-black bg-white px-1.5 text-[10px] font-bold">
                            {tpl.columns}
                          </span>
                        </div>
                        <div className="mt-1 text-[11px] text-neutral-600">{tpl.bestFor}</div>
                        <div className="mt-1 font-mono-tech text-[10px] text-blue-800">{tpl.originNote}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Typography & Page Controls */}
              <div className="grid grid-cols-2 gap-3 border-t-2 border-black pt-3 sm:grid-cols-4">
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase">Paper Size</label>
                  <select
                    className="swiss-input text-xs"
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
                  <label className="mb-1 block text-[11px] font-bold uppercase">Typography</label>
                  <select
                    className="swiss-input text-xs"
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
                  <label className="mb-1 block text-[11px] font-bold uppercase">Font ({resume.design.fontSizePt}pt)</label>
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
                    className="w-full accent-blue-700"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-[11px] font-bold uppercase">Margin ({resume.design.marginMm}mm)</label>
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
                    className="w-full accent-blue-700"
                  />
                </div>
              </div>

              {/* Accent Swatches */}
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-bold uppercase">Accent:</span>
                {ACCENT_SWATCHES.map((hex) => (
                  <button
                    key={hex}
                    type="button"
                    onClick={() =>
                      updateResume((d) => {
                        d.design.accentColor = hex;
                      })
                    }
                    className={`h-6 w-6 border-2 ${resume.design.accentColor === hex ? 'border-black scale-110' : 'border-neutral-400'}`}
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
                  className="h-6 w-8 cursor-pointer border border-black"
                />
                <label className="ml-4 flex items-center gap-1.5 text-xs font-bold">
                  Skills Style:
                  <select
                    className="border border-black bg-white px-2 py-0.5 text-xs"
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

              {/* Section Visibility & Ordering */}
              <div className="border-t-2 border-black pt-3">
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wider">
                  Universal Section Visibility &amp; Order
                </h3>
                <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {resume.sectionOrder.map((sec, idx) => (
                    <div
                      key={sec.id}
                      className={`flex items-center justify-between border border-black px-2.5 py-1.5 text-xs ${
                        sec.visible ? 'bg-white font-semibold' : 'bg-[#e5e5dd] text-neutral-500'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSection(sec.id)}
                        className="flex items-center gap-2 text-left"
                      >
                        {sec.visible ? <Eye className="h-3.5 w-3.5 text-blue-700" /> : <EyeOff className="h-3.5 w-3.5" />}
                        <span>{sec.label}</span>
                      </button>
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveSection(sec.id, -1)}
                          className="border border-black px-1 disabled:opacity-30"
                        >
                          <ArrowUp className="h-3 w-3" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === resume.sectionOrder.length - 1}
                          onClick={() => moveSection(sec.id, 1)}
                          className="border border-black px-1 disabled:opacity-30"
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

        {/* Right Live A4/Letter Preview Column */}
        <div className="xl:sticky xl:top-4">
          <div className="no-print mb-2 flex items-center justify-between border-1.5 border-black bg-white px-3 py-1.5">
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-xs font-bold uppercase">Live {resume.design.pageFormat} Preview</span>
              <span className="font-mono-tech text-[11px] text-neutral-500">
                ({TEMPLATE_CATALOG.find((t) => t.id === resume.design.templateId)?.name})
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-mono-tech text-xs font-bold">{Math.round(previewScale * 100)}%</span>
              <input
                type="range"
                min={0.45}
                max={0.95}
                step={0.05}
                value={previewScale}
                onChange={(e) => setPreviewScale(Number(e.target.value))}
                className="w-24 accent-blue-700"
              />
              <button
                type="button"
                onClick={() => window.print()}
                className="swiss-btn flex items-center gap-1 bg-black px-2 py-0.5 text-[11px] font-bold text-white"
              >
                <Download className="h-3 w-3" /> PDF
              </button>
            </div>
          </div>

          <div className="overflow-auto border-2 border-black bg-[#d8d8cf] p-3 print:border-0 print:bg-white print:p-0">
            <div
              className="print-only-sheet origin-top-left"
              style={{
                transform: `scale(${previewScale})`,
                width: resume.design.pageFormat === 'A4' ? '210mm' : '215.9mm',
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
