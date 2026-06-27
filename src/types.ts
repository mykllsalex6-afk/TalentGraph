export interface ExperienceItem {
  title: string;
  titleFamily: string;
  company: string;
  industry: string;
  startYear: number;
  endYear: number | null; // null = current
  isCurrent: boolean;
  months: number;
}

export interface EducationItem {
  school: string;
  isIvy: boolean;
  degree: string; // Bachelor's, Master's, PhD, MBA, Associate
  field: string;
  endYear: number;
}

export interface Candidate {
  id: string;
  name: string;
  headline: string;
  avatarHue: number;
  // location
  city: string;
  state: string;
  stateCode: string;
  country: string;
  zip: string;
  lat: number;
  lng: number;
  remotePref: 'Remote' | 'Hybrid' | 'Onsite';
  // career
  currentTitle: string;
  currentTitleFamily: string;
  currentCompany: string;
  currentIndustry: string;
  seniority: string;
  managementLevel: string;
  employmentType: string;
  experience: ExperienceItem[];
  pastCompanies: string[];
  pastTitleFamilies: string[];
  totalYears: number;
  yearsAtCurrent: number;
  yearsInIndustry: number;
  // attributes
  skills: string[];
  education: EducationItem[];
  schools: string[];
  degrees: string[];
  hasIvy: boolean;
  certifications: string[];
  clearance: string; // 'None' | 'Confidential' | 'Secret' | 'Top Secret' | 'TS/SCI'
  languages: string[];
  workAuth: string;
  // derived
  openToWork: boolean;
  connections: number;
  // search aids
  summary: string;
  vector: number[]; // pseudo semantic embedding
  blob: string; // lowercased searchable text
}

export type IncludeExclude<T = string> = {
  include: T[];
  exclude: T[];
};

export interface SearchState {
  query: string; // keyword / boolean
  semantic: string; // natural language semantic query
  mode: 'keyword' | 'hybrid' | 'semantic';
  currentCompanies: IncludeExclude;
  pastCompanies: IncludeExclude;
  currentTitles: IncludeExclude;
  pastTitles: IncludeExclude;
  skills: { required: string[]; nice: string[]; exclude: string[] };
  skillLogic: 'AND' | 'OR';
  locations: string[]; // "City, ST" tokens
  states: string[];
  countries: string[];
  radius: { city: string; miles: number } | null;
  schools: string[];
  ivyOnly: boolean;
  degrees: string[];
  industries: IncludeExclude;
  certifications: string[];
  clearances: string[];
  languages: string[];
  workAuth: string[];
  remote: string[];
  seniority: string[];
  managementLevels: string[];
  employmentTypes: string[];
  minTotalYears: number;
  maxTotalYears: number;
  minYearsAtCurrent: number;
  openToWorkOnly: boolean;
  sort: 'relevance' | 'experience' | 'tenure' | 'recent';
}

export interface FacetBucket {
  key: string;
  count: number; // scaled
}

export interface ScoredCandidate {
  c: Candidate;
  score: number; // 0..100 relevance
  matched: string[]; // matched skills/terms for highlight
  reasons: string[];
}

export interface SearchResult {
  total: number; // scaled estimated total
  rawTotal: number; // actual sample matches
  tookMs: number;
  facetMs: number;
  page: ScoredCandidate[];
  facets: Record<string, FacetBucket[]>;
}
