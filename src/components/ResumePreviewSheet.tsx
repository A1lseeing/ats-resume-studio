import React from 'react';
import type { ResumeData, SectionKey } from '../types/resume';

interface ResumePreviewSheetProps {
  resume: ResumeData;
  sheetRef?: React.RefObject<HTMLDivElement | null>;
}

const FONT_STACKS: Record<ResumeData['design']['fontFamily'], string> = {
  sans: "'IBM Plex Sans', 'Inter', Arial, sans-serif",
  serif: "'Merriweather', 'Times New Roman', Georgia, serif",
  mono: "'IBM Plex Mono', ui-monospace, monospace",
  editorial: "'Source Serif 4', Georgia, serif",
};

export const ResumePreviewSheet: React.FC<ResumePreviewSheetProps> = ({ resume, sheetRef }) => {
  const { personal, design, sectionOrder } = resume;
  const tpl = design.templateId;
  const isTwoCol = tpl === 'modern-executive' || tpl === 'deedy-two-col';
  const isBordered = tpl === 'classic-bordered';
  const isMono = tpl === 'minimal-ats-mono';
  const isGov = tpl === 'federal-gov';
  const isFreelance = tpl === 'freelance-portfolio';
  const accent = isMono ? '#0a0a0a' : design.accentColor;

  const pageWidthMm = design.pageFormat === 'A4' ? 210 : 215.9;
  const pageMinHeightMm = design.pageFormat === 'A4' ? 297 : 279.4;

  const visibleSections = sectionOrder.filter((s) => s.visible);

  const photoRoundedClass =
    design.photoShape === 'circle'
      ? 'rounded-full'
      : design.photoShape === 'rounded'
        ? 'rounded-md'
        : 'rounded-none';

  const renderSectionHeading = (title: string) => {
    if (tpl === 'swiss-precision') {
      return (
        <div className="mb-1.5 flex items-baseline justify-between border-b-2 pb-0.5" style={{ borderColor: accent }}>
          <h2 className="text-[1.02em] font-extrabold uppercase tracking-[0.08em]" style={{ color: accent }}>
            {title}
          </h2>
        </div>
      );
    }
    if (tpl === 'classic-bordered') {
      return (
        <h2
          className="mb-1.5 border-b border-black pb-0.5 text-[1.05em] font-bold uppercase underline"
          style={{ color: '#000' }}
        >
          {title}
        </h2>
      );
    }
    if (tpl === 'rendercv-academic') {
      return (
        <h2
          className="mb-1.5 border-b pb-0.5 text-[1.08em] font-bold tracking-tight"
          style={{ color: accent, borderColor: accent }}
        >
          {title}
        </h2>
      );
    }
    return (
      <h2
        className="mb-1.5 border-b pb-0.5 text-[0.98em] font-bold uppercase tracking-wider"
        style={{ color: accent, borderColor: `${accent}55` }}
      >
        {title}
      </h2>
    );
  };

  const renderSectionContent = (key: SectionKey, label: string) => {
    switch (key) {
      case 'summary':
        if (!resume.summary.trim()) return null;
        return (
          <section key={key} data-no-break="true" className="mb-3">
            {renderSectionHeading(label)}
            <p className="text-[0.95em] leading-[inherit] text-neutral-800">{resume.summary}</p>
          </section>
        );

      case 'experience':
        if (resume.experience.length === 0) return null;
        return (
          <section key={key} className="mb-3">
            {renderSectionHeading(label)}
            <div className="space-y-2.5">
              {resume.experience.map((exp) => (
                <div key={exp.id} data-no-break="true">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <div className="font-bold text-neutral-950">
                      {exp.role}
                      {exp.company && <span className="font-semibold text-neutral-700"> — {exp.company}</span>}
                      {(isGov || isFreelance || exp.employmentType !== 'Full-Time') && (
                        <span
                          className="ml-1.5 inline-block border px-1 py-0 text-[0.75em] font-semibold uppercase"
                          style={{ borderColor: accent, color: accent }}
                        >
                          {exp.employmentType}
                        </span>
                      )}
                    </div>
                    <div className="text-[0.86em] font-medium text-neutral-600">
                      {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                      {exp.location ? ` | ${exp.location}` : ''}
                    </div>
                  </div>
                  {(exp.gradeOrPayScale || exp.hoursPerWeek) && (
                    <div className="text-[0.82em] font-medium text-neutral-600">
                      {[exp.gradeOrPayScale, exp.hoursPerWeek].filter(Boolean).join(' • ')}
                    </div>
                  )}
                  {exp.bullets.length > 0 && (
                    <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[0.93em] text-neutral-800">
                      {exp.bullets.filter(Boolean).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        );

      case 'skills':
        if (resume.skills.length === 0) return null;
        return (
          <section key={key} data-no-break="true" className="mb-3">
            {renderSectionHeading(label)}
            {design.skillsStyle === 'tags' ? (
              <div className="space-y-1.5">
                {resume.skills.map((grp) => (
                  <div key={grp.id} className="flex flex-wrap items-baseline gap-1.5 text-[0.9em]">
                    <span className="font-bold text-neutral-900">{grp.category}:</span>
                    <div className="flex flex-wrap gap-1">
                      {grp.items.map((item, idx) => (
                        <span
                          key={idx}
                          className="border px-1.5 py-0.2 text-[0.88em] font-medium"
                          style={{
                            borderColor: isMono ? '#404040' : `${accent}66`,
                            backgroundColor: isMono ? '#fff' : `${accent}0d`,
                          }}
                        >
                          {item}
                        </span>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-1 text-[0.92em]">
                {resume.skills.map((grp) => (
                  <div key={grp.id}>
                    <span className="font-bold text-neutral-900">{grp.category}: </span>
                    <span className="text-neutral-800">{grp.items.join(', ')}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case 'projects':
        if (resume.projects.length === 0) return null;
        return (
          <section key={key} className="mb-3">
            {renderSectionHeading(label)}
            <div className="space-y-2">
              {resume.projects.map((prj) => (
                <div key={prj.id} data-no-break="true">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <div className="font-bold text-neutral-950">
                      {prj.name}
                      {prj.roleOrClient && <span className="font-normal text-neutral-600"> ({prj.roleOrClient})</span>}
                    </div>
                    <div className="text-[0.85em] text-neutral-600">
                      {[prj.date, prj.url].filter(Boolean).join(' • ')}
                    </div>
                  </div>
                  {prj.techStack.length > 0 && (
                    <div className="text-[0.84em] font-medium" style={{ color: accent }}>
                      Stack: {prj.techStack.join(' · ')}
                    </div>
                  )}
                  {prj.bullets.length > 0 && (
                    <ul className="mt-0.5 list-disc space-y-0.5 pl-4 text-[0.92em] text-neutral-800">
                      {prj.bullets.filter(Boolean).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </section>
        );

      case 'education':
        if (resume.education.length === 0) return null;
        return (
          <section key={key} className="mb-3">
            {renderSectionHeading(label)}
            <div className="space-y-1.5">
              {resume.education.map((ed) => (
                <div key={ed.id} data-no-break="true" className="flex flex-wrap items-baseline justify-between gap-2">
                  <div>
                    <div className="font-bold text-neutral-950">
                      {ed.degree}
                      {ed.score ? ` — ${ed.score}` : ''}
                    </div>
                    <div className="text-[0.9em] text-neutral-700">
                      {[ed.institution, ed.boardOrUniversity, ed.location, ed.honors].filter(Boolean).join(' | ')}
                    </div>
                  </div>
                  <div className="text-[0.85em] font-medium text-neutral-600">
                    {[ed.startYear, ed.endYear].filter(Boolean).join(' – ')}
                  </div>
                </div>
              ))}
            </div>
          </section>
        );

      case 'certifications':
        if (resume.certifications.length === 0) return null;
        return (
          <section key={key} data-no-break="true" className="mb-3">
            {renderSectionHeading(label)}
            <ul className="space-y-1 text-[0.92em]">
              {resume.certifications.map((c) => (
                <li key={c.id} className="flex flex-wrap justify-between gap-2">
                  <span>
                    <strong className="text-neutral-950">{c.name}</strong>
                    {c.issuer ? ` — ${c.issuer}` : ''}
                    {c.credentialId ? ` (ID: ${c.credentialId})` : ''}
                  </span>
                  <span className="text-[0.88em] text-neutral-600">{c.date}</span>
                </li>
              ))}
            </ul>
          </section>
        );

      case 'awards':
        if (resume.awards.length === 0) return null;
        return (
          <section key={key} data-no-break="true" className="mb-3">
            {renderSectionHeading(label)}
            <ul className="space-y-1 text-[0.92em]">
              {resume.awards.map((a) => (
                <li key={a.id}>
                  <strong>{a.title}</strong> ({[a.issuer, a.date].filter(Boolean).join(', ')})
                  {a.description ? ` — ${a.description}` : ''}
                </li>
              ))}
            </ul>
          </section>
        );

      case 'publications':
        if (resume.publications.length === 0) return null;
        return (
          <section key={key} data-no-break="true" className="mb-3">
            {renderSectionHeading(label)}
            <ul className="space-y-1.5 text-[0.9em]">
              {resume.publications.map((p) => (
                <li key={p.id}>
                  <span className="font-bold">{p.title}</span> — {p.venue} ({p.date})
                  {p.authors ? <div className="text-[0.92em] text-neutral-700">Authors: {p.authors}</div> : null}
                </li>
              ))}
            </ul>
          </section>
        );

      case 'volunteering':
        if (resume.volunteering.length === 0) return null;
        return (
          <section key={key} data-no-break="true" className="mb-3">
            {renderSectionHeading(label)}
            <ul className="space-y-1 text-[0.92em]">
              {resume.volunteering.map((v) => (
                <li key={v.id}>
                  <strong>{v.role}</strong>, {v.organization} ({v.date})
                  {v.description ? ` — ${v.description}` : ''}
                </li>
              ))}
            </ul>
          </section>
        );

      case 'languages':
        if (resume.languages.length === 0) return null;
        return (
          <section key={key} data-no-break="true" className="mb-3">
            {renderSectionHeading(label)}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-[0.92em]">
              {resume.languages.map((l) => (
                <span key={l.id}>
                  <strong>{l.name}</strong> ({l.proficiency})
                </span>
              ))}
            </div>
          </section>
        );

      case 'references':
        return (
          <section key={key} data-no-break="true" className="mb-3">
            {renderSectionHeading(label)}
            {resume.referencesOnRequest || resume.references.length === 0 ? (
              <p className="text-[0.92em] italic text-neutral-700">Professional references available upon request.</p>
            ) : (
              <div className="grid grid-cols-2 gap-2 text-[0.9em]">
                {resume.references.map((r) => (
                  <div key={r.id}>
                    <div className="font-bold">{r.name}</div>
                    <div className="text-neutral-700">
                      {r.title}, {r.organization}
                    </div>
                    <div className="text-[0.9em] text-neutral-600">{r.contact}</div>
                  </div>
                ))}
              </div>
            )}
          </section>
        );

      case 'declaration':
        return (
          <section key={key} data-no-break="true" className="mt-4 border-t border-neutral-300 pt-2">
            {renderSectionHeading(label)}
            <p className="text-[0.9em] text-neutral-800">{resume.declaration.text}</p>
            <div className="mt-3 flex items-end justify-between text-[0.88em]">
              <div>
                <div>Place: {resume.declaration.place || '—'}</div>
                <div>Date: {resume.declaration.date || '—'}</div>
              </div>
              <div className="text-right">
                {design.showSignature && personal.signatureDataUrl && (
                  <img src={personal.signatureDataUrl} alt="Signature" className="mb-1 ml-auto h-10 object-contain" />
                )}
                <div className="border-t border-black px-4 pt-0.5 font-semibold">{personal.fullName}</div>
              </div>
            </div>
          </section>
        );
    }
  };

  const sidebarKeys = new Set<SectionKey>(['skills', 'education', 'certifications', 'languages', 'awards']);
  const mainSections = isTwoCol ? visibleSections.filter((s) => !sidebarKeys.has(s.id)) : visibleSections;
  const sideSections = isTwoCol ? visibleSections.filter((s) => sidebarKeys.has(s.id)) : [];

  return (
    <div id="resume-print-root" className="space-y-6 print:space-y-0">
      {resume.coverLetter?.enabled && (
        <div
          className="resume-page-sheet mx-auto bg-white text-neutral-900 shadow-[0_12px_36px_-8px_rgba(15,23,42,0.22)] ring-1 ring-slate-200 print:break-after-page"
          style={{
            width: `${pageWidthMm}mm`,
            minHeight: `${pageMinHeightMm}mm`,
            padding: `${design.marginMm}mm`,
            fontFamily: FONT_STACKS[design.fontFamily],
            fontSize: `${design.fontSizePt}pt`,
            lineHeight: Math.max(1.38, design.lineHeight),
          }}
        >
          <div className={isBordered ? 'border-[3px] border-black p-5 min-h-full' : ''}>
            <header className="mb-6 border-b-2 pb-3" style={{ borderColor: accent }}>
              <h1 className="text-[1.9em] font-extrabold tracking-tight" style={{ color: accent }}>
                {personal.fullName || 'Your Name'}
              </h1>
              {personal.targetRole && (
                <div className="mt-0.5 text-[1.05em] font-semibold text-neutral-700">{personal.targetRole}</div>
              )}
              <div className="mt-1.5 flex flex-wrap gap-x-3 text-[0.86em] text-neutral-600">
                {[personal.email, personal.phone, personal.location, personal.website?.replace(/^https?:\/\//, '')]
                  .filter(Boolean)
                  .join(' • ')}
              </div>
            </header>

            <div className="mb-5 flex justify-between text-[0.94em] text-neutral-700">
              <div>
                <div className="font-bold text-neutral-900">{resume.coverLetter.recipientName}</div>
                {resume.coverLetter.recipientTitle && <div>{resume.coverLetter.recipientTitle}</div>}
                {resume.coverLetter.companyName && <div className="font-semibold">{resume.coverLetter.companyName}</div>}
              </div>
              <div className="font-medium text-neutral-600">{resume.coverLetter.date}</div>
            </div>

            {resume.coverLetter.subject && (
              <div className="mb-4 font-bold text-neutral-900" style={{ color: accent }}>
                Re: {resume.coverLetter.subject}
              </div>
            )}

            <div className="space-y-3 text-[0.96em] leading-relaxed text-neutral-800">
              <p className="font-semibold">{resume.coverLetter.greeting}</p>
              {resume.coverLetter.body
                .split(/\n{2,}/)
                .filter((p) => p.trim())
                .map((para, i) => (
                  <p key={i} className="whitespace-pre-line">
                    {para}
                  </p>
                ))}
            </div>

            <div className="mt-8 text-[0.95em]">
              <p>{resume.coverLetter.closing}</p>
              {design.showSignature && personal.signatureDataUrl && (
                <img src={personal.signatureDataUrl} alt="Signature" className="my-2 h-10 object-contain" />
              )}
              <p className="mt-3 font-bold text-neutral-950">{personal.fullName}</p>
            </div>
          </div>
        </div>
      )}

      <div
        ref={sheetRef}
        className="resume-page-sheet mx-auto bg-white text-neutral-900 shadow-[0_12px_36px_-8px_rgba(15,23,42,0.22)] ring-1 ring-slate-200"
        style={{
          width: `${pageWidthMm}mm`,
          minHeight: `${pageMinHeightMm}mm`,
          padding: `${design.marginMm}mm`,
          fontFamily: FONT_STACKS[design.fontFamily],
          fontSize: `${design.fontSizePt}pt`,
          lineHeight: design.lineHeight,
        }}
      >
      <div className={isBordered ? 'border-[3px] border-black p-4 min-h-full' : ''}>
        {isBordered && (
          <div className="mb-2 text-center text-[1.15em] font-bold tracking-[0.2em] underline">RESUME</div>
        )}

        {/* Header */}
        <header
          className={`mb-3.5 flex items-start justify-between gap-4 border-b-2 pb-2.5`}
          style={{ borderColor: accent }}
        >
          <div className="min-w-0 flex-1">
            <h1 className="text-[1.95em] font-extrabold leading-tight tracking-tight" style={{ color: accent }}>
              {personal.fullName || 'Your Name'}
            </h1>
            {personal.targetRole && (
              <div className="mt-0.5 text-[1.08em] font-semibold text-neutral-700">{personal.targetRole}</div>
            )}
            <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[0.87em] text-neutral-700">
              {personal.email && <span>{personal.email}</span>}
              {personal.phone && <span>• {personal.phone}</span>}
              {personal.location && <span>• {personal.location}</span>}
              {personal.website && <span>• {personal.website.replace(/^https?:\/\//, '')}</span>}
            </div>
            {personal.links.length > 0 && (
              <div className="mt-0.5 flex flex-wrap gap-x-3 text-[0.84em] font-medium" style={{ color: accent }}>
                {personal.links.map((l) => (
                  <span key={l.id}>
                    {l.platform}: {l.label || l.url}
                  </span>
                ))}
              </div>
            )}
            {(personal.availability || personal.clearanceOrId) && (
              <div className="mt-1 flex flex-wrap gap-2 text-[0.8em] font-semibold">
                {personal.availability && (
                  <span className="border border-neutral-400 bg-neutral-100 px-1.5 py-0.5">
                    {personal.availability}
                  </span>
                )}
                {personal.clearanceOrId && (
                  <span className="border border-neutral-400 bg-neutral-100 px-1.5 py-0.5">
                    {personal.clearanceOrId}
                  </span>
                )}
              </div>
            )}
            {design.showPersonalExtras && (personal.fatherName || personal.dateOfBirth || personal.nationality) && (
              <div className="mt-1 text-[0.82em] text-neutral-600">
                {[
                  personal.fatherName && `Father: ${personal.fatherName}`,
                  personal.motherName && `Mother: ${personal.motherName}`,
                  personal.dateOfBirth && `DOB: ${personal.dateOfBirth}`,
                  personal.bloodGroup && `Blood Group: ${personal.bloodGroup}`,
                  personal.nationality && `Nationality: ${personal.nationality}`,
                ]
                  .filter(Boolean)
                  .join(' | ')}
              </div>
            )}
          </div>

          {design.showPhoto && (
            <div className="shrink-0">
              {personal.photoDataUrl ? (
                <img
                  src={personal.photoDataUrl}
                  alt="Candidate"
                  className={`h-[96px] w-[82px] border border-black object-cover ${photoRoundedClass}`}
                />
              ) : (
                <div
                  className={`flex h-[96px] w-[82px] items-center justify-center border border-dashed border-neutral-500 text-[0.75em] text-neutral-500 ${photoRoundedClass}`}
                >
                  PHOTO
                </div>
              )}
            </div>
          )}
        </header>

        {/* Body Layout */}
        {isTwoCol ? (
          <div className="grid grid-cols-[1.55fr_0.95fr] gap-5">
            <div>{mainSections.map((s) => renderSectionContent(s.id, s.label))}</div>
            <aside className="border-l border-neutral-300 pl-4">
              {sideSections.map((s) => renderSectionContent(s.id, s.label))}
            </aside>
          </div>
        ) : (
          <div>{visibleSections.map((s) => renderSectionContent(s.id, s.label))}</div>
        )}

        {/* Custom Dynamic Sections */}
        {resume.customSections
          .filter((cs) => cs.visible && cs.items.length > 0)
          .map((cs) => (
            <section key={cs.id} className="mb-3">
              {renderSectionHeading(cs.title)}
              <div className="space-y-1.5 text-[0.92em]">
                {cs.items.map((item) => (
                  <div key={item.id} data-no-break="true">
                    <div className="flex justify-between font-bold">
                      <span>
                        {item.heading}
                        {item.subHeading ? ` — ${item.subHeading}` : ''}
                      </span>
                      <span className="font-normal text-neutral-600">{item.date}</span>
                    </div>
                    {item.detail && <p className="text-neutral-800">{item.detail}</p>}
                  </div>
                ))}
              </div>
            </section>
          ))}

        {/* Standalone Signature footer if enabled without Declaration section */}
        {design.showSignature &&
          personal.signatureDataUrl &&
          !visibleSections.some((s) => s.id === 'declaration') && (
            <div className="mt-4 flex justify-end">
              <div className="text-right text-[0.85em]">
                <img src={personal.signatureDataUrl} alt="Signature" className="mb-1 ml-auto h-9 object-contain" />
                <div className="border-t border-black px-3 pt-0.5 font-semibold">{personal.fullName}</div>
              </div>
            </div>
          )}
      </div>
    </div>
    </div>
  );
};
