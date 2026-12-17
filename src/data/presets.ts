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
    fullName: 'Aarav Mehta',
    targetRole: 'Senior Full-Stack & Cloud Systems Engineer',
    email: 'aarav.mehta@example.com',
    phone: '+91 98765 43210',
    location: 'Bengaluru, India (Open to Remote)',
    website: 'https://aaravmehta.dev',
    availability: 'Immediate / Open to Full-Time & Contract',
    clearanceOrId: '',
    fatherName: '',
    motherName: '',
    bloodGroup: '',
    dateOfBirth: '',
    nationality: '',
    photoDataUrl: '',
    signatureDataUrl: '',
    links: [
      { id: 'lnk-1', platform: 'LinkedIn', label: 'linkedin.com/in/aaravmehta', url: 'https://linkedin.com/in/aaravmehta' },
      { id: 'lnk-2', platform: 'GitHub', label: 'github.com/aaravmehta', url: 'https://github.com/aaravmehta' },
    ],
  },
  summary:
    'Full-stack systems engineer with 6+ years building high-throughput TypeScript, React, Node.js, and Python microservices on AWS and Kubernetes. Reduced API p95 latency by 42% and shipped zero-downtime billing pipelines serving 1.4M monthly users.',
  coverLetter: {
    enabled: false,
    recipientName: 'Hiring Committee',
    recipientTitle: 'Engineering & Talent Acquisition',
    companyName: 'Target Organization',
    date: 'December 17, 2026',
    subject: 'Application for Senior Full-Stack & Cloud Systems Engineer',
    greeting: 'Dear Hiring Manager,',
    body:
      'I am writing to express strong interest in joining your team. Over the past 6+ years, I have architected high-throughput TypeScript, React, Node.js, and Python systems on AWS and Kubernetes, cutting API p95 latency by 42% and scaling billing pipelines to 1.4M monthly users.\n\nWith hands-on ownership across architecture, observability, and mentoring, I can contribute immediately to your roadmap while maintaining rigorous reliability and clean engineering standards.',
    closing: 'Sincerely,',
  },
  experience: [
    {
      id: 'exp-1',
      company: 'FinStack Cloud Systems',
      role: 'Senior Software Engineer',
      employmentType: 'Full-Time',
      location: 'Bengaluru, India',
      startDate: 'Jan 2023',
      endDate: 'Present',
      current: true,
      bullets: [
        'Architected event-driven invoice settlement pipeline using Node.js, PostgreSQL, and Redis, cutting processing latency from 840ms to 190ms.',
        'Led migration of 14 legacy REST services to typed OpenAPI/RPC contracts, eliminating 65% of integration regressions in CI.',
        'Mentored 5 engineers through code reviews, load-testing drills, and automated observability runbooks.',
      ],
    },
    {
      id: 'exp-2',
      company: 'NorthStar Analytics (Contract)',
      role: 'Full-Stack React & Python Consultant',
      employmentType: 'Contract',
      location: 'Remote (US Client)',
      startDate: 'Mar 2021',
      endDate: 'Dec 2022',
      current: false,
      bullets: [
        'Built real-time warehouse telemetry dashboard in React, TypeScript, and FastAPI processing 120K events/minute.',
        'Reduced AWS ECS compute spend by 28% by introducing multi-stage container builds and Redis query caching.',
      ],
    },
  ],
  education: [
    {
      id: 'edu-1',
      degree: 'B.Tech in Computer Science & Engineering',
      field: 'Computer Science',
      institution: 'National Institute of Technology',
      boardOrUniversity: 'NIT Autonomous',
      location: 'Surathkal, India',
      startYear: '2016',
      endYear: '2020',
      score: '8.9 / 10 CGPA',
      honors: 'First Class with Distinction',
    },
  ],
  skills: [
    {
      id: 'sk-1',
      category: 'Languages & Frameworks',
      items: ['TypeScript', 'JavaScript', 'Python', 'React', 'Next.js', 'Node.js', 'FastAPI'],
    },
    {
      id: 'sk-2',
      category: 'Cloud, Data & DevOps',
      items: ['PostgreSQL', 'Redis', 'Docker', 'Kubernetes', 'AWS', 'GitHub Actions', 'Terraform'],
    },
  ],
  projects: [
    {
      id: 'prj-1',
      name: 'OpenTrace APM',
      roleOrClient: 'Open Source Maintainer',
      url: 'https://github.com/aaravmehta/opentrace',
      date: '2024',
      techStack: ['TypeScript', 'OpenTelemetry', 'SQLite'],
      bullets: [
        'Lightweight distributed trace viewer with 1.8K GitHub stars and zero-config Docker image.',
      ],
    },
  ],
  certifications: [
    {
      id: 'cert-1',
      name: 'AWS Certified Solutions Architect – Associate',
      issuer: 'Amazon Web Services',
      date: '2024',
      credentialId: 'AWS-SAA-90421',
    },
  ],
  awards: [
    {
      id: 'awd-1',
      title: 'Engineering Excellence Quarterly Award',
      issuer: 'FinStack Cloud Systems',
      date: '2024',
      description: 'Recognized for zero-downtime database shard cutover across 3 regions.',
    },
  ],
  publications: [],
  volunteering: [],
  languages: [
    { id: 'lang-1', name: 'English', proficiency: 'Fluent' },
    { id: 'lang-2', name: 'Hindi', proficiency: 'Native' },
  ],
  references: [],
  referencesOnRequest: true,
  declaration: {
    text: 'I hereby declare that all information stated above is true and accurate to the best of my knowledge and belief.',
    place: 'Bengaluru',
    date: '2026-12-17',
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
    accentColor: '#1d4ed8',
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
    id: 'tech-fullstack',
    name: 'Senior Software / Cloud',
    subtitle: 'ATS-optimized tech + contract history',
    data: EMPTY_RESUME,
  },
  {
    id: 'freelance-consultant',
    name: 'Freelance & Contract',
    subtitle: 'Client deliverables, Upwork/Toptal & rate readiness',
    data: {
      ...EMPTY_RESUME,
      personal: {
        ...EMPTY_RESUME.personal,
        fullName: 'Elena Vance',
        targetRole: 'Principal Product & Growth Consultant (Contract / Fractional)',
        email: 'elena.vance@studio-vance.io',
        location: 'London, UK (Global Remote)',
        availability: 'Available 30 hrs/wk • $95/hr or Retainer',
        links: [
          { id: 'l1', platform: 'Portfolio', label: 'studio-vance.io', url: 'https://studio-vance.io' },
          { id: 'l2', platform: 'Upwork', label: 'Top Rated Plus', url: 'https://upwork.com' },
        ],
      },
      summary:
        'Independent full-stack product engineer and technical advisor helping B2B SaaS startups ship MVPs, rescue slow React/Next.js apps, and automate AI workflows. 18+ fixed-scope and retainer engagements delivered with 100% Job Success.',
      design: {
        ...EMPTY_RESUME.design,
        templateId: 'freelance-portfolio',
        accentColor: '#b45309',
      },
    },
  },
  {
    id: 'government-civil',
    name: 'Government / Federal / PSU',
    subtitle: 'Clearances, grade levels, hours/week & declaration',
    data: {
      ...EMPTY_RESUME,
      personal: {
        ...EMPTY_RESUME.personal,
        fullName: 'Rajeshwari Nair',
        targetRole: 'Program Operations & Policy Analyst (Civil / Public Sector)',
        email: 'r.nair@civicmail.org',
        location: 'New Delhi, India',
        availability: 'Permanent / Deputation / Public Sector',
        clearanceOrId: 'UPSC Mains Qualified (2022) • Public Trust Vetted',
        fatherName: 'Suresh Nair',
        nationality: 'Indian',
      },
      summary:
        'Public administration and compliance specialist with 7 years managing municipal digital governance programs, RFP procurement audits, and statutory reporting across multi-ministry stakeholders.',
      experience: [
        {
          id: 'g-1',
          company: 'National Digital Governance Directorate',
          role: 'Senior Program Officer (Grade Level 11)',
          employmentType: 'Government',
          location: 'New Delhi, India',
          startDate: 'Jun 2021',
          endDate: 'Present',
          current: true,
          hoursPerWeek: '40 hrs/week',
          gradeOrPayScale: 'Pay Level 11 / GS-13 Equivalent',
          bullets: [
            'Directed citizen grievance portal rollout across 18 districts, reducing average ticket SLA resolution from 14 days to 3.2 days.',
            'Authored procurement compliance checklists for ₹42 Cr vendor tenders under GFR guidelines with zero audit objections.',
          ],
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
    name: 'Academic / RenderCV Style',
    subtitle: 'Publications, fellowships & editorial serif layout',
    data: {
      ...EMPTY_RESUME,
      personal: {
        ...EMPTY_RESUME.personal,
        fullName: 'Dr. Maya Lin',
        targetRole: 'Applied ML Researcher & Computational Linguist',
        email: 'maya.lin@research-lab.edu',
        location: 'Boston, MA',
        availability: 'Research Scientist / Faculty / Industry R&D',
        links: [
          { id: 'a1', platform: 'ORCID', label: '0000-0002-1825-0097', url: 'https://orcid.org' },
          { id: 'a2', platform: 'GitHub', label: 'github.com/mayalin-ml', url: 'https://github.com' },
        ],
      },
      summary:
        'Machine learning researcher specializing in low-resource document parsing, deterministic structured decoding, and multilingual evaluation benchmarks. 6 peer-reviewed publications (ACL, EMNLP, NeurIPS).',
      publications: [
        {
          id: 'pub-1',
          title: 'Deterministic Schema Grounding for Small Open-Weight Language Models',
          venue: 'Findings of EMNLP 2025',
          date: '2025',
          url: 'https://aclanthology.org',
          authors: 'M. Lin, K. Patel, R. Chen',
        },
      ],
      sectionOrder: DEFAULT_SECTION_ORDER.map((s) =>
        s.id === 'publications' || s.id === 'awards' ? { ...s, visible: true } : { ...s }
      ),
      design: {
        ...EMPTY_RESUME.design,
        templateId: 'rendercv-academic',
        fontFamily: 'editorial',
        accentColor: '#0f4c81',
      },
    },
  },
  {
    id: 'fresher-campus',
    name: 'Fresher / Graduate CV',
    subtitle: 'Photo + signature + internships, projects & declaration',
    data: {
      ...EMPTY_RESUME,
      personal: {
        ...EMPTY_RESUME.personal,
        fullName: 'Rohan Sharma',
        targetRole: 'Junior Software Developer & Data Analyst',
        email: 'rohan.sharma@gradmail.in',
        location: 'Pune, India',
        availability: 'Immediate Joiner (2026 Graduate)',
        fatherName: 'Vikram Sharma',
        motherName: 'Anita Sharma',
        bloodGroup: 'O+',
      },
      summary:
        '2026 Computer Science graduate with hands-on internship experience in React, Python, and SQL. Solved 400+ algorithmic problems and built production-ready full-stack projects with automated CI/CD.',
      experience: [
        {
          id: 'f-1',
          company: 'PixelCraft Labs',
          role: 'Software Engineering Intern',
          employmentType: 'Internship',
          location: 'Pune, India',
          startDate: 'Jan 2026',
          endDate: 'Jun 2026',
          current: false,
          bullets: [
            'Built reusable React form validation components and REST API hooks, cutting onboarding bug reports by 35%.',
            'Automated CSV-to-PostgreSQL ETL validation scripts in Python for daily analytics jobs.',
          ],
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
