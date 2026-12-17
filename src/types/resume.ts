export type TemplateId =
  | 'swiss-precision'
  | 'classic-bordered'
  | 'modern-executive'
  | 'rendercv-academic'
  | 'deedy-two-col'
  | 'federal-gov'
  | 'freelance-portfolio'
  | 'minimal-ats-mono';

export type EmploymentType =
  | 'Full-Time'
  | 'Contract'
  | 'Freelance'
  | 'Government'
  | 'Internship'
  | 'Consulting';

export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'skills'
  | 'projects'
  | 'certifications'
  | 'awards'
  | 'publications'
  | 'volunteering'
  | 'languages'
  | 'references'
  | 'declaration';

export interface SectionConfig {
  id: SectionKey;
  label: string;
  visible: boolean;
}

export interface SocialLink {
  id: string;
  platform: 'LinkedIn' | 'GitHub' | 'Portfolio' | 'X' | 'ORCID' | 'Upwork' | 'Other';
  label: string;
  url: string;
}

export interface PersonalInfo {
  fullName: string;
  targetRole: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  availability: string; // e.g., "Immediate", "2 Weeks Notice", "Open to Contract/Govt"
  clearanceOrId: string; // e.g., "Veteran / Public Trust / Gate Qualified"
  fatherName: string; // Optional for regional/govt CVs (from CV Builder)
  motherName: string;
  bloodGroup: string;
  dateOfBirth: string;
  nationality: string;
  photoDataUrl: string;
  signatureDataUrl: string;
  links: SocialLink[];
}

export interface ExperienceItem {
  id: string;
  company: string;
  role: string;
  employmentType: EmploymentType;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  hoursPerWeek?: string;
  gradeOrPayScale?: string;
  bullets: string[];
}

export interface EducationItem {
  id: string;
  degree: string;
  field: string;
  institution: string;
  boardOrUniversity: string;
  location: string;
  startYear: string;
  endYear: string;
  score: string;
  honors: string;
}

export interface SkillGroup {
  id: string;
  category: string;
  items: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  roleOrClient: string;
  url: string;
  date: string;
  techStack: string[];
  bullets: string[];
}

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialId: string;
}

export interface AwardItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
}

export interface PublicationItem {
  id: string;
  title: string;
  venue: string;
  date: string;
  url: string;
  authors: string;
}

export interface VolunteeringItem {
  id: string;
  organization: string;
  role: string;
  date: string;
  description: string;
}

export interface LanguageItem {
  id: string;
  name: string;
  proficiency: 'Native' | 'Fluent' | 'Professional' | 'Conversational' | 'Basic';
}

export interface ReferenceItem {
  id: string;
  name: string;
  title: string;
  organization: string;
  contact: string;
}

export interface CustomSection {
  id: string;
  title: string;
  visible: boolean;
  items: Array<{
    id: string;
    heading: string;
    subHeading: string;
    date: string;
    detail: string;
  }>;
}

export interface DesignSettings {
  templateId: TemplateId;
  pageFormat: 'A4' | 'Letter';
  fontFamily: 'sans' | 'serif' | 'mono' | 'editorial';
  fontSizePt: number;
  lineHeight: number;
  marginMm: number;
  accentColor: string;
  showPhoto: boolean;
  photoShape: 'rect' | 'rounded' | 'circle';
  showSignature: boolean;
  showPersonalExtras: boolean;
  skillsStyle: 'tags' | 'inline' | 'categorized';
}

export interface CoverLetterData {
  enabled: boolean;
  recipientName: string;
  recipientTitle: string;
  companyName: string;
  date: string;
  subject: string;
  greeting: string;
  body: string;
  closing: string;
}

export interface ResumeData {
  personal: PersonalInfo;
  summary: string;
  coverLetter: CoverLetterData;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: SkillGroup[];
  projects: ProjectItem[];
  certifications: CertificationItem[];
  awards: AwardItem[];
  publications: PublicationItem[];
  volunteering: VolunteeringItem[];
  languages: LanguageItem[];
  references: ReferenceItem[];
  referencesOnRequest: boolean;
  declaration: {
    text: string;
    place: string;
    date: string;
  };
  customSections: CustomSection[];
  sectionOrder: SectionConfig[];
  design: DesignSettings;
}

export interface ResumeSuggestion {
  id: string;
  kind: 'enable_section' | 'add_skill' | 'rewrite_summary' | 'rewrite_bullet' | 'add_bullet' | 'add_extra';
  title: string;
  reason: string;
  targetPath: string;
  original?: string;
  suggested: string;
  sectionToEnable?: SectionKey;
  skillCategory?: string;
  grounded: boolean;
  warning?: string;
  status: 'pending' | 'accepted' | 'rejected';
}
