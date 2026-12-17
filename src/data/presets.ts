import type { ResumeData, SectionConfig } from '../types/resume';

export const DEFAULT_SECTION_ORDER: SectionConfig[] = [
  { id: 'summary', label: 'Professional Summary', visible: true },
  { id: 'experience', label: 'Work & Contract Experience', visible: true },
  { id: 'skills', label: 'Skills & Core Competencies', visible: true },
  { id: 'projects', label: 'Projects & Case Studies', visible: true },
  { id: 'education', label: 'Education', visible: true },
  { id: 'certifications', label: 'Certifications & Licenses', visible: true },
  { id: 'awards', label: 'Awards & Honors', visible: false },
  { id: 'publications', label: 'Publications & Patents', visible: false },
  { id: 'volunteering', label: 'Volunteering & Leadership', visible: false },
  { id: 'languages', label: 'Languages', visible: true },
  { id: 'references', label: 'References', visible: false },
  { id: 'declaration', label: 'Declaration & Signature', visible: false },
];

export const EMPTY_RESUME: ResumeData = {
  personal: {
    fullName: 'Your Full Name',
    targetRole: 'Target Role / Position Title',
    email: 'you@domain.com',
    phone: '+00 000 000 0000',
    location: 'City, Country (Open to Remote)',
    website: 'https://your-portfolio.example',
    availability: 'Availability / Engagement Status',
    clearanceOrId: '',
    fatherName: '',
    motherName: '',
    bloodGroup: '',
    dateOfBirth: '',
    nationality: '',
    photoDataUrl: '',
    signatureDataUrl: '',
    links: [
      { id: 'lnk-1', platform: 'LinkedIn', label: 'linkedin.com/in/your-handle', url: 'https://linkedin.com' },
      { id: 'lnk-2', platform: 'GitHub', label: 'github.com/your-handle', url: 'https://github.com' },
    ],
  },
  summary:
    'Concise overview of your core experience, domain expertise, and measurable achievements tailored to your target opportunity.',
  coverLetter: {
    enabled: false,
    recipientName: 'Hiring Team',
    recipientTitle: 'Recruitment / Selection Panel',
    companyName: 'Organization Name',
    date: 'YYYY-MM-DD',
    subject: 'Application for Target Position',
    greeting: 'Dear Hiring Team,',
    body:
      'State the position you are applying for and summarize how your background, key projects, and core skills align with the organization’s goals.\n\nHighlight one or two concrete outcomes from your prior experience and express interest in discussing next steps.',
    closing: 'Sincerely,',
  },
  experience: [
    {
      id: 'exp-1',
      company: 'Organization / Employer Name',
      role: 'Role / Position Title',
      employmentType: 'Full-Time',
      location: 'City / Remote',
      startDate: 'Start Date',
      endDate: 'Present',
      current: true,
      bullets: [
        'Describe a measurable project outcome, system delivered, or operational improvement you led.',
        'Highlight key tools, collaboration scope, and quantifiable impact achieved in this role.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'Degree / Diploma Title',
      field: 'Field of Study',
      institution: 'University / Institution Name',
      boardOrUniversity: 'Board / University',
      location: 'City, Country',
      startYear: 'Start Year',
      endYear: 'End Year',
      score: 'GPA / Percentage',
      honors: '',
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Core Competencies',
      items: ['Skill 1', 'Skill 2', 'Skill 3', 'Skill 4'],
    },
    {
      id: 'sk-2',
      category: 'Tools & Platforms',
      items: ['Tool 1', 'Tool 2', 'Tool 3'],
    },
  ],
  projects: [
    {
      id: 'prj-1',
      name: 'Project / Case Study Title',
      roleOrClient: 'Your Role or Client',
      url: 'https://project-link.example',
      date: 'Year',
      techStack: ['Stack A', 'Stack B'],
      bullets: [
        'Summarize the problem solved, architecture or deliverable built, and resulting outcome.',
      ],
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'Certification / License Name',
      issuer: 'Issuing Organization',
      date: 'Year',
      credentialId: 'Credential ID',
    },
  ],
  awards: [],
  publications: [],
  volunteering: [],
  languages: [
    { id: 'lang-1', name: 'Language 1', proficiency: 'Fluent' },
  ],
  references: [],
  referencesOnRequest: true,
  declaration: {
    text: 'I hereby declare that all information stated above is true and accurate to the best of my knowledge and belief.',
    place: 'City',
    date: 'YYYY-MM-DD',
  },
  customSections: [],
  sectionOrder: DEFAULT_SECTION_ORDER.map((s) => ({ ...s })),
  design: {
    templateId: 'swiss-precision',
    pageFormat: 'A4',
    fontFamily: 'sans',
    fontSizePt: 10,
    lineHeight: 1.32,
    marginMm: 14,
    accentColor: '#4f46e5',
    showPhoto: false,
    photoShape: 'rect',
    showSignature: false,
    showPersonalExtras: false,
    skillsStyle: 'tags',
  },
};

export interface ResumePreset {
  id: string;
  name: string;
  subtitle: string;
  data: ResumeData;
}

export const RESUME_PRESETS: ResumePreset[] = [
  {
    id: 'general-professional',
    name: 'Standard Professional',
    subtitle: 'Clean 1-column layout with experience, skills & projects',
    data: EMPTY_RESUME,
  },
  {
    id: 'freelance-consultant',
    name: 'Freelance & Contract',
    subtitle: 'Client deliverables, availability & engagement layout',
    data: {
      ...EMPTY_RESUME,
      personal: {
        ...EMPTY_RESUME.personal,
        availability: 'Availability • Contract / Retainer',
      },
      experience: [
        {
          ...EMPTY_RESUME.experience[0],
          company: 'Client / Contract Engagement',
          employmentType: 'Freelance',
        },
      ],
      design: {
        ...EMPTY_RESUME.design,
        templateId: 'freelance-portfolio',
        accentColor: '#b45309',
      },
    },
  },
  {
    id: 'government-civil',
    name: 'Government / Public Sector',
    subtitle: 'Clearances, pay grade, hours/week & signed declaration',
    data: {
      ...EMPTY_RESUME,
      personal: {
        ...EMPTY_RESUME.personal,
        clearanceOrId: 'Clearance / Exam / Registration ID',
      },
      experience: [
        {
          ...EMPTY_RESUME.experience[0],
          company: 'Department / Public Agency',
          employmentType: 'Government',
          hoursPerWeek: '40 hrs/week',
          gradeOrPayScale: 'Grade / Pay Level',
        },
      ],
      sectionOrder: DEFAULT_SECTION_ORDER.map((s) =>
        s.id === 'references' || s.id === 'declaration' || s.id === 'certifications'
          ? { ...s, visible: true }
          : { ...s }
      ),
      design: {
        ...EMPTY_RESUME.design,
        templateId: 'federal-gov',
        fontFamily: 'serif',
        accentColor: '#1e293b',
        showSignature: true,
        showPersonalExtras: true,
      },
    },
  },
  {
    id: 'academic-research',
    name: 'Academic / Editorial',
    subtitle: 'Publications, fellowships & typeset serif layout',
    data: {
      ...EMPTY_RESUME,
      publications: [
        {
          id: 'pub-1',
          title: 'Publication or Patent Title',
          venue: 'Journal / Conference / Office',
          date: 'Year',
          url: '',
          authors: 'Author List',
        },
      ],
      sectionOrder: DEFAULT_SECTION_ORDER.map((s) =>
        s.id === 'publications' || s.id === 'awards' ? { ...s, visible: true } : { ...s }
      ),
      design: {
        ...EMPTY_RESUME.design,
        templateId: 'rendercv-academic',
        fontFamily: 'editorial',
        accentColor: '#004f90',
      },
    },
  },
  {
    id: 'fresher-campus',
    name: 'Entry-Level / Graduate',
    subtitle: 'Photo + signature + education, projects & declaration',
    data: {
      ...EMPTY_RESUME,
      experience: [
        {
          ...EMPTY_RESUME.experience[0],
          company: 'Internship / Training Organization',
          employmentType: 'Internship',
        },
      ],
      sectionOrder: DEFAULT_SECTION_ORDER.map((s) =>
        s.id === 'declaration' || s.id === 'awards' ? { ...s, visible: true } : { ...s }
      ),
      design: {
        ...EMPTY_RESUME.design,
        templateId: 'classic-bordered',
        fontFamily: 'serif',
        accentColor: '#0f172a',
        showPersonalExtras: true,
        showSignature: true,
      },
    },
  },
];
