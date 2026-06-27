import type { Candidate, EducationItem, ExperienceItem } from '../types';
import {
  CERTIFICATIONS,
  COMPANIES,
  DEGREES,
  EMPLOYMENT_TYPES,
  FIELDS,
  FIRST_NAMES,
  INDUSTRIES,
  LANGUAGES,
  LAST_NAMES,
  LOCATIONS,
  REMOTE_PREFS,
  SCHOOLS,
  SKILLS,
  TITLE_FAMILIES,
  WORK_AUTH,
} from './taxonomies';

// ---- Seeded RNG (mulberry32) for deterministic, reproducible data ----
function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Embedding space: skill groups + title families + industries
const SKILL_GROUPS = Array.from(new Set(SKILLS.map((s) => s.group)));
const EMBED_DIM = SKILL_GROUPS.length + TITLE_FAMILIES.length + INDUSTRIES.length;

export function makeRng(seed: number) {
  return mulberry32(seed);
}

function pick<T>(rng: () => number, arr: T[]): T {
  return arr[Math.floor(rng() * arr.length)];
}

function weightedPickCompany(rng: () => number) {
  // bias toward higher tier occasionally
  const pool = COMPANIES;
  const r = rng();
  // tier weighting
  const tierTarget = r < 0.25 ? 3 : r < 0.6 ? 2 : 1;
  const candidates = pool.filter((c) => c.tier === tierTarget);
  return pick(rng, candidates.length ? candidates : pool);
}

function pickN<T>(rng: () => number, arr: T[], n: number): T[] {
  const copy = [...arr];
  const out: T[] = [];
  for (let i = 0; i < n && copy.length; i++) {
    const idx = Math.floor(rng() * copy.length);
    out.push(copy.splice(idx, 1)[0]);
  }
  return out;
}

function gauss(rng: () => number): number {
  // Box-Muller
  let u = 0;
  let v = 0;
  while (u === 0) u = rng();
  while (v === 0) v = rng();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

const NOW_YEAR = 2026;

function buildEmbedding(skillGroups: string[], titleFamily: string, industry: string): number[] {
  const vec = new Array(EMBED_DIM).fill(0);
  skillGroups.forEach((g) => {
    const idx = SKILL_GROUPS.indexOf(g);
    if (idx >= 0) vec[idx] += 1;
  });
  const tfIdx = TITLE_FAMILIES.findIndex((t) => t.family === titleFamily);
  if (tfIdx >= 0) vec[SKILL_GROUPS.length + tfIdx] += 1.5;
  const indIdx = INDUSTRIES.indexOf(industry);
  if (indIdx >= 0) vec[SKILL_GROUPS.length + TITLE_FAMILIES.length + indIdx] += 1.2;
  // normalize
  const mag = Math.sqrt(vec.reduce((s, x) => s + x * x, 0)) || 1;
  return vec.map((x) => x / mag);
}

function seniorityForYears(years: number, rng: () => number): { seniority: string; mgmt: string } {
  let seniority: string;
  let mgmt: string;
  if (years < 1) seniority = 'Intern';
  else if (years < 3) seniority = 'Junior';
  else if (years < 6) seniority = 'Mid-Level';
  else if (years < 10) seniority = 'Senior';
  else if (years < 14) seniority = rng() < 0.5 ? 'Staff' : 'Senior';
  else seniority = rng() < 0.5 ? 'Principal' : 'Lead';

  if (years >= 16 && rng() < 0.25) mgmt = 'VP';
  else if (years >= 12 && rng() < 0.35) mgmt = 'Director';
  else if (years >= 8 && rng() < 0.4) mgmt = 'Manager';
  else if (years >= 6 && rng() < 0.25) mgmt = 'Team Lead';
  else mgmt = 'Individual Contributor';
  if (years >= 20 && rng() < 0.12) mgmt = 'C-Level';
  return { seniority, mgmt };
}

function titleWithSeniority(base: string, seniority: string, mgmt: string): string {
  if (mgmt === 'Director') return `Director, ${base.replace(/^(Senior|Staff|Principal|Lead)\s/, '')}`;
  if (mgmt === 'VP') return `VP of ${base.replace(/ Engineer$/, ' Engineering')}`;
  if (mgmt === 'C-Level') return rngPickStatic(base);
  if (mgmt === 'Manager' && !base.includes('Manager')) return `Engineering Manager`;
  if (['Senior', 'Staff', 'Principal', 'Lead'].includes(seniority) && !/Manager|Director|VP|Architect/.test(base)) {
    return `${seniority} ${base}`;
  }
  return base;
}

function rngPickStatic(base: string): string {
  if (/Product/.test(base)) return 'Chief Product Officer';
  if (/Data|ML|Scientist/.test(base)) return 'Chief Data Officer';
  return 'Chief Technology Officer';
}

export function generateCandidates(count: number, seed = 42): Candidate[] {
  const rng = mulberry32(seed);
  const out: Candidate[] = [];

  for (let i = 0; i < count; i++) {
    const first = pick(rng, FIRST_NAMES);
    const last = pick(rng, LAST_NAMES);
    const name = `${first} ${last}`;

    // total experience years, skew toward mid/senior
    const totalYears = Math.max(0, Math.min(30, Math.round(6 + gauss(rng) * 5 + rng() * 4)));
    const { seniority, mgmt } = seniorityForYears(totalYears, rng);

    const family = pick(rng, TITLE_FAMILIES);
    const base = pick(rng, family.bases);
    const currentTitle = titleWithSeniority(base, seniority, mgmt);

    const loc = weightedLocation(rng);
    const zip = pick(rng, loc.zips);

    const currentCompanyObj = weightedPickCompany(rng);
    const currentCompany = currentCompanyObj.name;
    const currentIndustry = currentCompanyObj.industry;

    // build experience history
    const numJobs = Math.max(1, Math.min(6, 1 + Math.round(totalYears / 4 + gauss(rng))));
    const experience: ExperienceItem[] = [];
    let yearCursor = NOW_YEAR;
    let remainingYears = totalYears;
    const pastCompanies: string[] = [];
    const pastTitleFamilies: string[] = [];

    for (let j = 0; j < numJobs; j++) {
      const isCurrent = j === 0;
      const jobYears = isCurrent
        ? Math.max(1, Math.min(remainingYears, 1 + Math.round(rng() * 4)))
        : Math.max(1, Math.min(remainingYears, 1 + Math.round(rng() * 5)));
      const startYear = Math.max(NOW_YEAR - totalYears, yearCursor - jobYears);
      const endYear = isCurrent ? null : yearCursor;
      const comp = isCurrent ? currentCompanyObj : weightedPickCompany(rng);
      const jf = isCurrent ? family : pick(rng, TITLE_FAMILIES);
      const jbase = isCurrent ? currentTitle : pick(rng, jf.bases);
      experience.push({
        title: jbase,
        titleFamily: jf.family,
        company: comp.name,
        industry: comp.industry,
        startYear,
        endYear,
        isCurrent,
        months: (endYear ?? NOW_YEAR) * 12 - startYear * 12,
      });
      if (!isCurrent) {
        pastCompanies.push(comp.name);
        pastTitleFamilies.push(jf.family);
      }
      yearCursor = startYear;
      remainingYears -= jobYears;
      if (remainingYears <= 0) break;
    }

    const yearsAtCurrent = experience[0]
      ? (experience[0].endYear ?? NOW_YEAR) - experience[0].startYear
      : 0;
    const yearsInIndustry = Math.min(
      totalYears,
      experience.filter((e) => e.industry === currentIndustry).reduce((s, e) => s + Math.round(e.months / 12), 0) +
        Math.round(rng() * 2),
    );

    // skills: choose a primary group aligned with title family
    const groupBias = familyToGroups(family.family);
    const biasedSkills = SKILLS.filter((s) => groupBias.includes(s.group));
    const numSkills = 5 + Math.floor(rng() * 8);
    const chosen = new Set<string>();
    // 70% from biased groups, rest random
    const biasedCount = Math.round(numSkills * 0.7);
    pickN(rng, biasedSkills, biasedCount).forEach((s) => chosen.add(s.canonical));
    pickN(rng, SKILLS, numSkills - chosen.size).forEach((s) => chosen.add(s.canonical));
    const skills = [...chosen];
    const skillGroups = [...new Set(SKILLS.filter((s) => skills.includes(s.canonical)).map((s) => s.group))];

    // education
    const numEdu = rng() < 0.78 ? (rng() < 0.32 ? 2 : 1) : rng() < 0.5 ? 1 : 0;
    const education: EducationItem[] = [];
    const usedSchools = new Set<string>();
    for (let e = 0; e < numEdu; e++) {
      const school = pick(rng, SCHOOLS);
      if (usedSchools.has(school.name)) continue;
      usedSchools.add(school.name);
      const degree = e === 0 ? (rng() < 0.7 ? "Bachelor's" : pick(rng, DEGREES)) : pick(rng, ["Master's", 'MBA', 'PhD']);
      education.push({
        school: school.name,
        isIvy: school.ivy,
        degree,
        field: pick(rng, FIELDS),
        endYear: NOW_YEAR - totalYears - Math.floor(rng() * 2) + e * 2,
      });
    }
    const schools = education.map((e) => e.school);
    const degrees = [...new Set(education.map((e) => e.degree))];
    const hasIvy = education.some((e) => e.isIvy);

    // certifications
    const certifications = rng() < 0.55 ? pickN(rng, CERTIFICATIONS, 1 + Math.floor(rng() * 2)) : [];

    // clearance — mostly none, some defense
    let clearance = 'None';
    if (currentIndustry === 'Defense' || currentIndustry === 'Aerospace') {
      clearance = rng() < 0.6 ? pick(rng, ['Secret', 'Top Secret', 'TS/SCI']) : 'None';
    } else if (rng() < 0.06) {
      clearance = pick(rng, ['Confidential', 'Secret']);
    }

    // languages
    const langs = new Set<string>(['English']);
    if (rng() < 0.45) pickN(rng, LANGUAGES, 1 + Math.floor(rng() * 2)).forEach((l) => langs.add(l));
    const languages = [...langs];

    const workAuth = rng() < 0.62 ? 'US Citizen' : pick(rng, WORK_AUTH);
    const employmentType = rng() < 0.82 ? 'Full-time' : pick(rng, EMPLOYMENT_TYPES);
    const remotePref = pick(rng, REMOTE_PREFS) as Candidate['remotePref'];
    const openToWork = rng() < 0.34;

    const headline = `${currentTitle} @ ${currentCompany}`;
    const summary = buildSummary(currentTitle, currentCompany, totalYears, skills, loc.city, loc.stateCode);

    const vector = buildEmbedding(skillGroups, family.family, currentIndustry);

    const blob = [
      name,
      currentTitle,
      currentCompany,
      currentIndustry,
      ...pastCompanies,
      ...skills,
      ...schools,
      ...degrees,
      loc.city,
      loc.state,
      ...certifications,
      summary,
    ]
      .join(' ')
      .toLowerCase();

    out.push({
      id: `cand-${i}`,
      name,
      headline,
      avatarHue: Math.floor(rng() * 360),
      city: loc.city,
      state: loc.state,
      stateCode: loc.stateCode,
      country: 'United States',
      zip,
      lat: loc.lat + (rng() - 0.5) * 0.25,
      lng: loc.lng + (rng() - 0.5) * 0.25,
      remotePref,
      currentTitle,
      currentTitleFamily: family.family,
      currentCompany,
      currentIndustry,
      seniority,
      managementLevel: mgmt,
      employmentType,
      experience,
      pastCompanies: [...new Set(pastCompanies)],
      pastTitleFamilies: [...new Set(pastTitleFamilies)],
      totalYears,
      yearsAtCurrent,
      yearsInIndustry,
      skills,
      education,
      schools,
      degrees,
      hasIvy,
      certifications,
      clearance,
      languages,
      workAuth,
      openToWork,
      connections: 200 + Math.floor(rng() * 4800),
      summary,
      vector,
      blob,
    });
  }

  return out;
}

function weightedLocation(rng: () => number) {
  const total = LOCATIONS.reduce((s, l) => s + l.weight, 0);
  let r = rng() * total;
  for (const l of LOCATIONS) {
    r -= l.weight;
    if (r <= 0) return l;
  }
  return LOCATIONS[0];
}

function familyToGroups(family: string): string[] {
  switch (family) {
    case 'Software Engineering':
      return ['Languages', 'Backend', 'Frontend', 'Systems', 'Cloud'];
    case 'Data Engineering':
      return ['Data', 'Databases', 'Cloud', 'Languages'];
    case 'Machine Learning':
    case 'Data Science':
      return ['ML/AI', 'Data', 'Languages'];
    case 'DevOps / SRE':
    case 'Cloud Architecture':
      return ['Cloud', 'Systems', 'Languages'];
    case 'Security':
      return ['Systems', 'Cloud', 'Languages'];
    case 'Solutions / Sales Engineering':
      return ['Cloud', 'Backend', 'Search'];
    case 'Mobile':
      return ['Languages', 'Frontend'];
    default:
      return ['Languages', 'Backend', 'Frontend'];
  }
}

function buildSummary(
  title: string,
  company: string,
  years: number,
  skills: string[],
  city: string,
  st: string,
): string {
  const top = skills.slice(0, 4).join(', ');
  return `${title} with ${years}+ years of experience, currently at ${company} in ${city}, ${st}. Specializes in ${top}. Proven track record delivering production systems at scale.`;
}

// expose embedding helpers for the query side
export function queryEmbedding(text: string): number[] {
  const vec = new Array(EMBED_DIM).fill(0);
  const lower = text.toLowerCase();
  SKILLS.forEach((s) => {
    const hit = lower.includes(s.canonical.toLowerCase()) || s.aliases.some((a) => lower.includes(a));
    if (hit) {
      const gi = SKILL_GROUPS.indexOf(s.group);
      if (gi >= 0) vec[gi] += 1;
    }
  });
  TITLE_FAMILIES.forEach((t, idx) => {
    if (lower.includes(t.family.toLowerCase()) || t.bases.some((b) => lower.includes(b.toLowerCase()))) {
      vec[SKILL_GROUPS.length + idx] += 1.5;
    }
  });
  INDUSTRIES.forEach((ind, idx) => {
    if (lower.includes(ind.toLowerCase())) vec[SKILL_GROUPS.length + TITLE_FAMILIES.length + idx] += 1.2;
  });
  const mag = Math.sqrt(vec.reduce((s, x) => s + x * x, 0)) || 1;
  return vec.map((x) => x / mag);
}

export function cosine(a: number[], b: number[]): number {
  let dot = 0;
  for (let i = 0; i < a.length; i++) dot += a[i] * b[i];
  return dot; // both normalized
}
