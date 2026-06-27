import type { Candidate, FacetBucket, ScoredCandidate, SearchResult, SearchState } from '../types';
import { cosine, queryEmbedding } from '../data/generate';
import { LOCATIONS, SKILLS } from '../data/taxonomies';

// ---- Scale: we search a representative in-memory sample but present
// counts as if querying the full ~214M document corpus. ----
export const SAMPLE_SIZE = 24000;
export const CORPUS_TOTAL = 214_372_000;
export const SCALE = CORPUS_TOTAL / SAMPLE_SIZE;

export const PAGE_SIZE = 12;

// Build synonym + alias maps for normalization
const ALIAS_TO_CANON = new Map<string, string>();
SKILLS.forEach((s) => {
  ALIAS_TO_CANON.set(s.canonical.toLowerCase(), s.canonical);
  s.aliases.forEach((a) => ALIAS_TO_CANON.set(a.toLowerCase(), s.canonical));
});

export function normalizeSkill(input: string): string {
  return ALIAS_TO_CANON.get(input.trim().toLowerCase()) ?? input.trim();
}

export const defaultSearchState = (): SearchState => ({
  query: '',
  semantic: '',
  mode: 'hybrid',
  currentCompanies: { include: [], exclude: [] },
  pastCompanies: { include: [], exclude: [] },
  currentTitles: { include: [], exclude: [] },
  pastTitles: { include: [], exclude: [] },
  skills: { required: [], nice: [], exclude: [] },
  skillLogic: 'AND',
  locations: [],
  states: [],
  countries: [],
  radius: null,
  schools: [],
  ivyOnly: false,
  degrees: [],
  industries: { include: [], exclude: [] },
  certifications: [],
  clearances: [],
  languages: [],
  workAuth: [],
  remote: [],
  seniority: [],
  managementLevels: [],
  employmentTypes: [],
  minTotalYears: 0,
  maxTotalYears: 30,
  minYearsAtCurrent: 0,
  openToWorkOnly: false,
  sort: 'relevance',
});

// haversine miles
function distanceMiles(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 3958.8;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// --- tiny boolean text query: supports AND, OR, NOT, "phrases", default OR ---
function matchTextQuery(blob: string, q: string): { ok: boolean; terms: string[] } {
  const trimmed = q.trim();
  if (!trimmed) return { ok: true, terms: [] };
  const lower = trimmed.toLowerCase();
  // tokenize keeping quoted phrases
  const tokens = lower.match(/"[^"]+"|\S+/g) ?? [];
  const terms: string[] = [];
  // operator-aware evaluation: split by OR at top level
  const orGroups: string[][] = [[]];
  let negate: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t === 'or') {
      orGroups.push([]);
      continue;
    }
    if (t === 'and') continue;
    if (t === 'not' || t === '-') {
      const nxt = tokens[++i];
      if (nxt) negate.push(nxt.replace(/"/g, ''));
      continue;
    }
    const clean = t.replace(/"/g, '');
    orGroups[orGroups.length - 1].push(clean);
    terms.push(clean);
  }
  // NOT terms must be absent
  for (const n of negate) if (blob.includes(n)) return { ok: false, terms };
  // any OR group fully satisfied (AND within group)
  const ok = orGroups.some((group) => group.length === 0 || group.every((g) => blob.includes(g)));
  return { ok, terms };
}

interface EngineInput {
  candidates: Candidate[];
  state: SearchState;
  page: number;
}

export function runSearch({ candidates, state, page }: EngineInput): SearchResult {
  const t0 = performance.now();
  const s = state;

  const reqSkills = s.skills.required.map(normalizeSkill);
  const niceSkills = s.skills.nice.map(normalizeSkill);
  const exclSkills = s.skills.exclude.map(normalizeSkill);

  const semQuery = s.mode !== 'keyword' ? (s.semantic || s.query) : '';
  const qVec = semQuery ? queryEmbedding(semQuery) : null;

  const radiusCenter = s.radius
    ? LOCATIONS.find((l) => `${l.city}, ${l.stateCode}` === s.radius!.city || l.city === s.radius!.city)
    : null;

  const matched: ScoredCandidate[] = [];

  for (const c of candidates) {
    // ---- hard filters ----
    if (s.currentCompanies.include.length && !s.currentCompanies.include.includes(c.currentCompany)) continue;
    if (s.currentCompanies.exclude.includes(c.currentCompany)) continue;

    if (s.pastCompanies.include.length && !s.pastCompanies.include.some((x) => c.pastCompanies.includes(x))) continue;
    if (s.pastCompanies.exclude.some((x) => c.pastCompanies.includes(x))) continue;

    if (s.currentTitles.include.length && !s.currentTitles.include.includes(c.currentTitleFamily)) continue;
    if (s.currentTitles.exclude.includes(c.currentTitleFamily)) continue;

    if (s.pastTitles.include.length && !s.pastTitles.include.some((x) => c.pastTitleFamilies.includes(x))) continue;
    if (s.pastTitles.exclude.some((x) => c.pastTitleFamilies.includes(x))) continue;

    // skills
    if (exclSkills.some((sk) => c.skills.includes(sk))) continue;
    if (reqSkills.length) {
      if (s.skillLogic === 'AND') {
        if (!reqSkills.every((sk) => c.skills.includes(sk))) continue;
      } else if (!reqSkills.some((sk) => c.skills.includes(sk))) continue;
    }

    // location
    if (s.states.length && !s.states.includes(c.state)) continue;
    if (s.locations.length && !s.locations.includes(`${c.city}, ${c.stateCode}`)) continue;
    if (radiusCenter && s.radius) {
      const d = distanceMiles(radiusCenter.lat, radiusCenter.lng, c.lat, c.lng);
      if (d > s.radius.miles) continue;
    }

    // education
    if (s.ivyOnly && !c.hasIvy) continue;
    if (s.schools.length && !s.schools.some((x) => c.schools.includes(x))) continue;
    if (s.degrees.length && !s.degrees.some((x) => c.degrees.includes(x))) continue;

    // industry
    if (s.industries.include.length && !s.industries.include.includes(c.currentIndustry)) continue;
    if (s.industries.exclude.includes(c.currentIndustry)) continue;

    // additional
    if (s.certifications.length && !s.certifications.some((x) => c.certifications.includes(x))) continue;
    if (s.clearances.length && !s.clearances.includes(c.clearance)) continue;
    if (s.languages.length && !s.languages.every((x) => c.languages.includes(x))) continue;
    if (s.workAuth.length && !s.workAuth.includes(c.workAuth)) continue;
    if (s.remote.length && !s.remote.includes(c.remotePref)) continue;
    if (s.seniority.length && !s.seniority.includes(c.seniority)) continue;
    if (s.managementLevels.length && !s.managementLevels.includes(c.managementLevel)) continue;
    if (s.employmentTypes.length && !s.employmentTypes.includes(c.employmentType)) continue;

    // experience ranges
    if (c.totalYears < s.minTotalYears || c.totalYears > s.maxTotalYears) continue;
    if (c.yearsAtCurrent < s.minYearsAtCurrent) continue;
    if (s.openToWorkOnly && !c.openToWork) continue;

    // keyword / boolean query — hard filter only in keyword mode
    const tq = matchTextQuery(c.blob, s.query);
    if (s.mode === 'keyword' && !tq.ok) continue;

    // ---- scoring ----
    let score = 0;
    const reasons: string[] = [];
    const matchedTerms: string[] = [];

    // base keyword relevance
    if (tq.terms.length) {
      const hits = tq.terms.filter((t) => c.blob.includes(t)).length;
      const kw = (hits / tq.terms.length) * 30;
      score += kw;
      if (kw > 0) reasons.push(`Keyword match (${hits}/${tq.terms.length})`);
    } else {
      score += 12;
    }

    // required skills coverage
    if (reqSkills.length) {
      const cov = reqSkills.filter((sk) => c.skills.includes(sk));
      const ratio = cov.length / reqSkills.length;
      score += ratio * 28;
      matchedTerms.push(...cov);
      if (cov.length) reasons.push(`${cov.length}/${reqSkills.length} required skills`);
    }
    // nice-to-have skills
    if (niceSkills.length) {
      const cov = niceSkills.filter((sk) => c.skills.includes(sk));
      score += (cov.length / niceSkills.length) * 10;
      matchedTerms.push(...cov);
      if (cov.length) reasons.push(`+${cov.length} preferred skills`);
    }

    // semantic / hybrid
    if (qVec) {
      const sim = Math.max(0, cosine(qVec, c.vector));
      const semWeight = s.mode === 'semantic' ? 55 : 30;
      score += sim * semWeight;
      if (sim > 0.25) reasons.push(`Semantic match ${(sim * 100).toFixed(0)}%`);
    }

    // light boosts
    if (c.openToWork) score += 4;
    if (['Senior', 'Staff', 'Principal', 'Lead'].includes(c.seniority)) score += 3;
    score += Math.min(6, c.totalYears * 0.2);

    // normalize to 0..100
    score = Math.max(2, Math.min(100, score));

    matched.push({ c, score, matched: [...new Set(matchedTerms)], reasons: reasons.slice(0, 3) });
  }

  const tq1 = performance.now();

  // ---- facets over the matched set ----
  const facets = computeFacets(matched.map((m) => m.c));
  const facetMs = performance.now() - tq1;

  // ---- sort ----
  matched.sort((a, b) => {
    switch (s.sort) {
      case 'experience':
        return b.c.totalYears - a.c.totalYears || b.score - a.score;
      case 'tenure':
        return b.c.yearsAtCurrent - a.c.yearsAtCurrent || b.score - a.score;
      case 'recent':
        return b.c.connections - a.c.connections || b.score - a.score;
      default:
        return b.score - a.score;
    }
  });

  const start = page * PAGE_SIZE;
  const pageItems = matched.slice(start, start + PAGE_SIZE);

  const rawTotal = matched.length;
  // realistic scaled estimate with a touch of jitter so it feels live
  const total = Math.round(rawTotal * SCALE);

  // simulate distributed query latency proportional to candidate set
  const realMs = tq1 - t0;
  const tookMs = Math.max(11, Math.round(realMs * 0.4 + 18 + (rawTotal > 0 ? Math.log10(total) * 9 : 0)));

  return { total, rawTotal, tookMs, facetMs: Math.max(4, Math.round(facetMs * 0.5 + 6)), page: pageItems, facets };
}

function bump(map: Map<string, number>, key: string) {
  map.set(key, (map.get(key) ?? 0) + 1);
}

function topBuckets(map: Map<string, number>, limit = 12): FacetBucket[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([key, count]) => ({ key, count: Math.round(count * SCALE) }));
}

function computeFacets(cands: Candidate[]): Record<string, FacetBucket[]> {
  const company = new Map<string, number>();
  const titleFamily = new Map<string, number>();
  const skill = new Map<string, number>();
  const state = new Map<string, number>();
  const industry = new Map<string, number>();
  const seniority = new Map<string, number>();
  const mgmt = new Map<string, number>();
  const degree = new Map<string, number>();
  const school = new Map<string, number>();
  const remote = new Map<string, number>();
  const clearance = new Map<string, number>();

  for (const c of cands) {
    bump(company, c.currentCompany);
    bump(titleFamily, c.currentTitleFamily);
    c.skills.forEach((sk) => bump(skill, sk));
    bump(state, c.state);
    bump(industry, c.currentIndustry);
    bump(seniority, c.seniority);
    bump(mgmt, c.managementLevel);
    c.degrees.forEach((d) => bump(degree, d));
    c.schools.forEach((sc) => bump(school, sc));
    bump(remote, c.remotePref);
    bump(clearance, c.clearance);
  }

  return {
    company: topBuckets(company, 12),
    titleFamily: topBuckets(titleFamily, 13),
    skill: topBuckets(skill, 16),
    state: topBuckets(state, 12),
    industry: topBuckets(industry, 16),
    seniority: topBuckets(seniority, 7),
    mgmt: topBuckets(mgmt, 6),
    degree: topBuckets(degree, 5),
    school: topBuckets(school, 12),
    remote: topBuckets(remote, 3),
    clearance: topBuckets(clearance, 5),
  };
}
