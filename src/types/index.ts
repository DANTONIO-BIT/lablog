export type Norm = 'GLP' | 'GMP' | 'ISO';
export type Lang = 'es' | 'en';

export interface UserProfile {
  name: string;
  title: string;
  institution: string;
  norms: Norm[];
  lang: Lang;
}

export interface Material {
  name: string;
  qty: string;
  lot: string;
  exp: string;
  supplier: string;
}

export interface Equipment {
  name: string;
  model: string;
  cal: string;
}

export interface EnvConditions {
  temp: string;
  hum: string;
  pressure: string;
}

export interface Project {
  id: number;
  name: string;
  norms: Norm[];
  description: string;
  createdAt: string;
}

export interface Entry {
  id: number;
  projectId: number;
  projectName: string;
  norms: Norm[];
  entryNum: string;
  date: string;
  author: string;
  authorTitle: string;
  title: string;
  objective: string;
  materials: Material[];
  equipment: Equipment[];
  env: EnvConditions;
  procedure: string;
  observations: string;
  deviations: string;
  conclusions: string;
  references: string;
  batch: string;
  productCode: string;
  operator: string;
  verifier: string;
  mfgStep: string;
  docNum: string;
  processRef: string;
  revision: string;
  ncRef: string;
  checklist: Record<string, boolean>;
  images: string[];
  signed: boolean;
  signedAt: string | null;
  hash: string;
  createdAt: string;
}

export type EntryDraft = Omit<Entry, 'id' | 'createdAt'>;

export interface ParsedOCR {
  title: string;
  objective: string;
  procedure: string;
  observations: string;
  conclusions: string;
  deviations: string;
}

export interface NormConfig {
  label: string;
  cls: string;
  full: Record<Lang, string>;
  desc: Record<Lang, string>;
  chk: Array<{ id: string; es: string; en: string }>;
}

export type OCREngine = 'ollama' | 'cloud';
export type OCRPreference = 'auto' | OCREngine;
