import type { TemplateId } from '../types/resume';

export interface TemplateMeta {
  id: TemplateId;
  name: string;
  originNote: string;
  bestFor: string;
  columns: '1-Column' | '2-Column';
  atsRating: 'Maximum' | 'High';
  defaultAccent: string;
  defaultFont: 'sans' | 'serif' | 'mono' | 'editorial';
}

export const TEMPLATE_CATALOG: TemplateMeta[] = [
  {
    id: 'swiss-precision',
    name: 'Swiss Precision',
    originNote: 'Inspired by Resume-Matcher Swiss',
    bestFor: 'Engineering, Product, SaaS & ATS-first tech roles',
    columns: '1-Column',
    atsRating: 'Maximum',
    defaultAccent: '#1d4ed8',
    defaultFont: 'sans',
  },
  {
    id: 'classic-bordered',
    name: 'Classic Bordered',
    originNote: 'Inspired by CV Builder Reference',
    bestFor: 'Campus, Banking, Traditional & Photo/Signature CVs',
    columns: '1-Column',
    atsRating: 'High',
    defaultAccent: '#0f172a',
    defaultFont: 'serif',
  },
  {
    id: 'modern-executive',
    name: 'Modern Executive',
    originNote: 'Inspired by Reactive Resume',
    bestFor: 'Leadership, Design, Consulting & Sidebar Profiles',
    columns: '2-Column',
    atsRating: 'High',
    defaultAccent: '#1e3a8a',
    defaultFont: 'sans',
  },
  {
    id: 'rendercv-academic',
    name: 'Academic / RenderCV',
    originNote: 'Inspired by RenderCV Classic/Harvard',
    bestFor: 'Research, PhD, Medical, Law & Clean Editorial CVs',
    columns: '1-Column',
    atsRating: 'Maximum',
    defaultAccent: '#0f4c81',
    defaultFont: 'editorial',
  },
  {
    id: 'deedy-two-col',
    name: 'Deedy Two-Column',
    originNote: 'Inspired by Resume-Matcher Deedy',
    bestFor: 'Dense 1-page Software & Quantitative Engineering',
    columns: '2-Column',
    atsRating: 'High',
    defaultAccent: '#0369a1',
    defaultFont: 'sans',
  },
  {
    id: 'federal-gov',
    name: 'Government / Federal',
    originNote: 'Civil Service & PSU Standard',
    bestFor: 'Government, Defense, Clearances, PSU & Civil Exams',
    columns: '1-Column',
    atsRating: 'Maximum',
    defaultAccent: '#1e293b',
    defaultFont: 'serif',
  },
  {
    id: 'freelance-portfolio',
    name: 'Freelance & Contract',
    originNote: 'Independent Consultant Sheet',
    bestFor: 'Fractional, Contract, Upwork/Toptal & Agency Leads',
    columns: '1-Column',
    atsRating: 'Maximum',
    defaultAccent: '#b45309',
    defaultFont: 'sans',
  },
  {
    id: 'minimal-ats-mono',
    name: 'Minimal ATS Mono',
    originNote: 'Plaintext-First Parser Safe',
    bestFor: 'Workday, Taleo, Greenhouse & Strict Enterprise Parsers',
    columns: '1-Column',
    atsRating: 'Maximum',
    defaultAccent: '#0a0a0a',
    defaultFont: 'mono',
  },
];
