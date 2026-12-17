export type JobCategory = 'All' | 'Full-Time' | 'Contract' | 'Freelance' | 'Government' | 'Internship';

export type JobRegion = 'All' | 'India' | 'International' | 'Remote Worldwide';

export type ExperienceLevel = 'All' | 'Entry / Fresher' | 'Mid-Level' | 'Senior' | 'Lead / Executive';

export type JobDomain =
  | 'All'
  | 'Software & Cloud'
  | 'Data & AI'
  | 'Product & Design'
  | 'Operations & Policy'
  | 'Marketing & Growth'
  | 'Consulting'
  | 'General';

export type JobSourceId =
  | 'remotive'
  | 'arbeitnow'
  | 'jobicy'
  | 'himalayas'
  | 'themuse'
  | 'usajobs'
  | 'adzuna'
  | 'jsearch'
  | 'custom-feed';

export interface JobListing {
  id: string;
  title: string;
  company: string;
  location: string;
  region: Exclude<JobRegion, 'All'>;
  experienceLevel: Exclude<ExperienceLevel, 'All'>;
  category: Exclude<JobCategory, 'All'>;
  domain: Exclude<JobDomain, 'All'>;
  remote: boolean;
  salary?: string;
  publishedAt: string;
  source: JobSourceId;
  sourceLabel: string;
  url: string;
  tags: string[];
  descriptionText: string;
  matchScore?: number;
}

export interface JobApiKeys {
  usajobsKey: string;
  usajobsEmail: string;
  adzunaAppId: string;
  adzunaAppKey: string;
  adzunaCountry: string;
  rapidApiJSearchKey: string;
  customJsonFeedUrl: string;
}

export interface TrackedApplication {
  id: string;
  title: string;
  company: string;
  location: string;
  category: Exclude<JobCategory, 'All'>;
  sourceLabel: string;
  url: string;
  status: 'Saved' | 'Tailored' | 'Applied' | 'Interview' | 'Offer';
  matchScore: number;
  notes: string;
  descriptionText: string;
  updatedAt: string;
}
