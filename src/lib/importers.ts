import { unzipSync, strFromU8 } from 'fflate';
import { DEFAULT_SECTION_ORDER, EMPTY_RESUME } from '../data/presets';
import type { ResumeData } from '../types/resume';

function parseCsvRows(csvText: string): Array<Record<string, string>> {
  const lines = csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const parseLine = (line: string): string[] => {
    const out: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseLine(lines[0]).map((h) => h.toLowerCase());
  return lines.slice(1).map((line) => {
    const cols = parseLine(line);
    const rec: Record<string, string> = {};
    headers.forEach((h, idx) => {
      rec[h] = cols[idx] ?? '';
    });
    return rec;
  });
}

/** Import FORGE.CV JSON or JSON Resume format */
export function importFromJsonText(jsonText: string): ResumeData {
  const raw = JSON.parse(jsonText);

  // Native FORGE.CV format
  if (raw && typeof raw === 'object' && 'personal' in raw && 'sectionOrder' in raw) {
    return {
      ...EMPTY_RESUME,
      ...raw,
      personal: { ...EMPTY_RESUME.personal, ...raw.personal },
      design: { ...EMPTY_RESUME.design, ...raw.design },
      sectionOrder: Array.isArray(raw.sectionOrder) ? raw.sectionOrder : DEFAULT_SECTION_ORDER,
    };
  }

  // Standard JSON Resume schema (jsonresume.org)
  if (raw && typeof raw === 'object' && 'basics' in raw) {
    const b = raw.basics ?? {};
    return {
      ...EMPTY_RESUME,
      personal: {
        ...EMPTY_RESUME.personal,
        fullName: b.name || EMPTY_RESUME.personal.fullName,
        targetRole: b.label || '',
        email: b.email || '',
        phone: b.phone || '',
        website: b.url || '',
        location: [b.location?.city, b.location?.region, b.location?.countryCode].filter(Boolean).join(', '),
        links: Array.isArray(b.profiles)
          ? b.profiles.map((p: { network?: string; username?: string; url?: string }, idx: number) => ({
              id: `imp-l-${idx}`,
              platform: 'Other' as const,
              label: p.network || p.username || 'Profile',
              url: p.url || '',
            }))
          : [],
      },
      summary: b.summary || '',
      experience: Array.isArray(raw.work)
        ? raw.work.map((w: Record<string, unknown>, idx: number) => ({
            id: `imp-w-${idx}`,
            company: String(w.name ?? w.company ?? ''),
            role: String(w.position ?? ''),
            employmentType: 'Full-Time' as const,
            location: String(w.location ?? ''),
            startDate: String(w.startDate ?? ''),
            endDate: String(w.endDate ?? 'Present'),
            current: !w.endDate,
            bullets: Array.isArray(w.highlights)
              ? w.highlights.map(String)
              : w.summary
                ? [String(w.summary)]
                : [],
          }))
        : [],
      education: Array.isArray(raw.education)
        ? raw.education.map((e: Record<string, unknown>, idx: number) => ({
            id: `imp-e-${idx}`,
            degree: `${e.studyType ?? ''} ${e.area ?? ''}`.trim(),
            field: String(e.area ?? ''),
            institution: String(e.institution ?? ''),
            boardOrUniversity: '',
            location: '',
            startYear: String(e.startDate ?? ''),
            endYear: String(e.endDate ?? ''),
            score: String(e.score ?? ''),
            honors: '',
          }))
        : [],
      skills: Array.isArray(raw.skills)
        ? raw.skills.map((s: Record<string, unknown>, idx: number) => ({
            id: `imp-s-${idx}`,
            category: String(s.name ?? 'Skills'),
            items: Array.isArray(s.keywords) ? s.keywords.map(String) : [],
          }))
        : [],
      projects: Array.isArray(raw.projects)
        ? raw.projects.map((p: Record<string, unknown>, idx: number) => ({
            id: `imp-p-${idx}`,
            name: String(p.name ?? ''),
            roleOrClient: '',
            url: String(p.url ?? ''),
            date: String(p.endDate ?? p.startDate ?? ''),
            techStack: Array.isArray(p.keywords) ? p.keywords.map(String) : [],
            bullets: Array.isArray(p.highlights) ? p.highlights.map(String) : p.description ? [String(p.description)] : [],
          }))
        : [],
    };
  }

  throw new Error('Unrecognized JSON schema. Expected FORGE.CV JSON or JSON Resume format.');
}

/** Selective LinkedIn Data Export .zip parser (adapted from Reactive Resume's linkedin.ts) */
export function importFromLinkedInZip(buffer: Uint8Array): ResumeData {
  const entries = unzipSync(buffer, {
    filter: (file) =>
      /(profile|positions|education|skills|languages|certifications)\.csv$/i.test(file.name) && file.originalSize < 5_000_000,
  });

  const readCsv = (pattern: RegExp): Array<Record<string, string>> => {
    const key = Object.keys(entries).find((k) => pattern.test(k));
    if (!key) return [];
    return parseCsvRows(strFromU8(entries[key]));
  };

  const profiles = readCsv(/profile\.csv$/i);
  const positions = readCsv(/positions\.csv$/i);
  const education = readCsv(/education\.csv$/i);
  const skills = readCsv(/skills\.csv$/i);
  const certs = readCsv(/certifications\.csv$/i);
  const langs = readCsv(/languages\.csv$/i);

  const p = profiles[0] ?? {};
  const fullName = [p['first name'], p['last name']].filter(Boolean).join(' ') || EMPTY_RESUME.personal.fullName;

  return {
    ...EMPTY_RESUME,
    personal: {
      ...EMPTY_RESUME.personal,
      fullName,
      targetRole: p['headline'] || EMPTY_RESUME.personal.targetRole,
      location: p['geo location'] || p['address'] || '',
      website: p['websites'] || '',
    },
    summary: p['summary'] || EMPTY_RESUME.summary,
    experience: positions.map((pos, idx) => ({
      id: `li-exp-${idx}`,
      company: pos['company name'] || '',
      role: pos['title'] || '',
      employmentType: 'Full-Time',
      location: pos['location'] || '',
      startDate: pos['started on'] || '',
      endDate: pos['finished on'] || 'Present',
      current: !pos['finished on'],
      bullets: (pos['description'] || '')
        .split(/\n+/)
        .map((s) => s.replace(/^[-•*]\s*/, '').trim())
        .filter(Boolean),
    })),
    education: education.map((ed, idx) => ({
      id: `li-edu-${idx}`,
      degree: ed['degree name'] || '',
      field: '',
      institution: ed['school name'] || '',
      boardOrUniversity: '',
      location: '',
      startYear: ed['start date'] || '',
      endYear: ed['end date'] || '',
      score: '',
      honors: ed['activities'] || '',
    })),
    skills:
      skills.length > 0
        ? [{ id: 'li-sk-1', category: 'Imported Skills', items: skills.map((s) => s['name']).filter(Boolean) }]
        : EMPTY_RESUME.skills,
    certifications: certs.map((c, idx) => ({
      id: `li-cert-${idx}`,
      name: c['name'] || '',
      issuer: c['authority'] || '',
      date: c['started on'] || '',
      credentialId: c['license number'] || '',
    })),
    languages: langs.map((l, idx) => ({
      id: `li-lang-${idx}`,
      name: l['name'] || '',
      proficiency: 'Professional',
    })),
  };
}

export function exportResumeAsMarkdown(resume: ResumeData): string {
  const lines: string[] = [
    `# ${resume.personal.fullName}`,
    `**${resume.personal.targetRole}**`,
    [resume.personal.email, resume.personal.phone, resume.personal.location, resume.personal.website]
      .filter(Boolean)
      .join(' | '),
    '',
  ];

  const visible = new Set(resume.sectionOrder.filter((s) => s.visible).map((s) => s.id));
  if (visible.has('summary') && resume.summary) {
    lines.push('## Summary', resume.summary, '');
  }
  if (visible.has('experience') && resume.experience.length) {
    lines.push('## Experience');
    for (const e of resume.experience) {
      lines.push(`### ${e.role} — ${e.company} (${e.employmentType})`, `*${e.startDate} – ${e.current ? 'Present' : e.endDate} | ${e.location}*`);
      e.bullets.forEach((b) => lines.push(`- ${b}`));
      lines.push('');
    }
  }
  if (visible.has('skills') && resume.skills.length) {
    lines.push('## Skills');
    resume.skills.forEach((s) => lines.push(`- **${s.category}:** ${s.items.join(', ')}`));
    lines.push('');
  }
  if (visible.has('projects') && resume.projects.length) {
    lines.push('## Projects');
    resume.projects.forEach((p) => {
      lines.push(`### ${p.name} (${p.date})`);
      p.bullets.forEach((b) => lines.push(`- ${b}`));
    });
    lines.push('');
  }
  if (visible.has('education') && resume.education.length) {
    lines.push('## Education');
    resume.education.forEach((ed) => lines.push(`- **${ed.degree}** — ${ed.institution} (${ed.startYear}–${ed.endYear}) ${ed.score}`));
    lines.push('');
  }
  if (visible.has('certifications') && resume.certifications.length) {
    lines.push('## Certifications');
    resume.certifications.forEach((c) => lines.push(`- ${c.name} — ${c.issuer} (${c.date})`));
    lines.push('');
  }
  return lines.join('\n');
}
