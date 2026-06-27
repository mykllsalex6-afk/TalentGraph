import type { FacetBucket, IncludeExclude, SearchState } from '../types';
import {
  CERTIFICATIONS,
  CLEARANCES,
  COMPANIES,
  DEGREES,
  EMPLOYMENT_TYPES,
  INDUSTRIES,
  LANGUAGES,
  LOCATIONS,
  MGMT_LEVELS,
  REMOTE_PREFS,
  SCHOOLS,
  SENIORITIES,
  SKILLS,
  TITLE_FAMILIES,
  WORK_AUTH,
} from '../data/taxonomies';
import { CheckRow, Section, Segmented, TokenInput, Toggle } from './ui';
import {
  Bolt,
  Briefcase,
  Building,
  GraduationCap,
  MapPin,
  Shield,
  XIcon,
} from './icons';
import { fmtCompact } from '../lib/util';

const companyNames = COMPANIES.map((c) => c.name).sort();
const titleFamilies = TITLE_FAMILIES.map((t) => t.family);
const skillNames = SKILLS.map((s) => s.canonical).sort();
const schoolNames = SCHOOLS.map((s) => s.name);
const stateNames = [...new Set(LOCATIONS.map((l) => l.state))].sort();
const cityTokens = LOCATIONS.map((l) => `${l.city}, ${l.stateCode}`);

type Patch = (p: Partial<SearchState>) => void;

function IncludeExcludeField({
  label,
  icon,
  value,
  onChange,
  suggestions,
  badge,
}: {
  label: string;
  icon: React.ReactNode;
  value: IncludeExclude;
  onChange: (v: IncludeExclude) => void;
  suggestions: string[];
  badge?: number;
}) {
  return (
    <Section title={label} icon={icon} badge={badge}>
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-good/80">Include</p>
        <TokenInput
          placeholder={`Add ${label.toLowerCase()}…`}
          tone="include"
          values={value.include}
          suggestions={suggestions}
          onAdd={(v) => onChange({ ...value, include: [...new Set([...value.include, v])] })}
          onRemove={(v) => onChange({ ...value, include: value.include.filter((x) => x !== v) })}
        />
      </div>
      <div className="space-y-1">
        <p className="text-[11px] font-semibold uppercase tracking-wide text-bad/80">Exclude</p>
        <TokenInput
          placeholder={`Exclude ${label.toLowerCase()}…`}
          tone="exclude"
          values={value.exclude}
          suggestions={suggestions}
          onAdd={(v) => onChange({ ...value, exclude: [...new Set([...value.exclude, v])] })}
          onRemove={(v) => onChange({ ...value, exclude: value.exclude.filter((x) => x !== v) })}
        />
      </div>
    </Section>
  );
}

function toggleIn(arr: string[], v: string): string[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

function facetCount(buckets: FacetBucket[] | undefined, key: string): number | undefined {
  return buckets?.find((b) => b.key === key)?.count;
}

export function FacetRail({
  state,
  patch,
  facets,
  onReset,
}: {
  state: SearchState;
  patch: Patch;
  facets: Record<string, FacetBucket[]>;
  onReset: () => void;
}) {
  const activeCount = countActive(state);

  return (
    <aside className="flex h-full w-[340px] shrink-0 flex-col border-r border-edge bg-surface/70 backdrop-blur">
      <div className="flex items-center justify-between border-b border-edge px-4 py-3">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-white">Filters</span>
          {activeCount > 0 && (
            <span className="rounded-full bg-brand px-2 py-0.5 text-[10px] font-bold text-white">
              {activeCount} active
            </span>
          )}
        </div>
        <button
          onClick={onReset}
          className="flex items-center gap-1 text-xs text-slate-400 hover:text-white"
        >
          <XIcon className="h-3.5 w-3.5" /> Clear all
        </button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-4 pb-24">
        {/* Skills */}
        <Section title="Skills" icon={<Bolt className="h-4 w-4" />} badge={state.skills.required.length + state.skills.exclude.length}>
          <div className="mb-2 flex items-center justify-between">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Match logic</span>
            <Segmented
              value={state.skillLogic}
              onChange={(v) => patch({ skillLogic: v })}
              options={[
                { value: 'AND', label: 'All (AND)' },
                { value: 'OR', label: 'Any (OR)' },
              ]}
            />
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-good/80">Required</p>
            <TokenInput
              placeholder="e.g. Elasticsearch, Kafka…"
              tone="include"
              values={state.skills.required}
              suggestions={skillNames}
              onAdd={(v) => patch({ skills: { ...state.skills, required: [...new Set([...state.skills.required, v])] } })}
              onRemove={(v) => patch({ skills: { ...state.skills, required: state.skills.required.filter((x) => x !== v) } })}
            />
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-brand/80">Nice to have</p>
            <TokenInput
              placeholder="Preferred skills…"
              tone="brand"
              values={state.skills.nice}
              suggestions={skillNames}
              onAdd={(v) => patch({ skills: { ...state.skills, nice: [...new Set([...state.skills.nice, v])] } })}
              onRemove={(v) => patch({ skills: { ...state.skills, nice: state.skills.nice.filter((x) => x !== v) } })}
            />
          </div>
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-bad/80">Exclude</p>
            <TokenInput
              placeholder="Exclude skills…"
              tone="exclude"
              values={state.skills.exclude}
              suggestions={skillNames}
              onAdd={(v) => patch({ skills: { ...state.skills, exclude: [...new Set([...state.skills.exclude, v])] } })}
              onRemove={(v) => patch({ skills: { ...state.skills, exclude: state.skills.exclude.filter((x) => x !== v) } })}
            />
          </div>
          {facets.skill && facets.skill.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {facets.skill.slice(0, 10).map((b) => {
                const on = state.skills.required.includes(b.key);
                return (
                  <button
                    key={b.key}
                    onClick={() =>
                      patch({ skills: { ...state.skills, required: toggleIn(state.skills.required, b.key) } })
                    }
                    className={`rounded-md border px-2 py-0.5 text-[11px] ${on ? 'border-good/40 bg-good/15 text-good' : 'border-edge bg-canvas/50 text-slate-300 hover:border-brand/50'}`}
                  >
                    {b.key} <span className="text-slate-500">{fmtCompact(b.count)}</span>
                  </button>
                );
              })}
            </div>
          )}
        </Section>

        {/* Companies */}
        <IncludeExcludeField
          label="Current Company"
          icon={<Building className="h-4 w-4" />}
          value={state.currentCompanies}
          onChange={(v) => patch({ currentCompanies: v })}
          suggestions={companyNames}
          badge={state.currentCompanies.include.length + state.currentCompanies.exclude.length}
        />
        <IncludeExcludeField
          label="Past Company"
          icon={<Building className="h-4 w-4" />}
          value={state.pastCompanies}
          onChange={(v) => patch({ pastCompanies: v })}
          suggestions={companyNames}
          badge={state.pastCompanies.include.length + state.pastCompanies.exclude.length}
        />

        {/* Titles */}
        <IncludeExcludeField
          label="Current Title"
          icon={<Briefcase className="h-4 w-4" />}
          value={state.currentTitles}
          onChange={(v) => patch({ currentTitles: v })}
          suggestions={titleFamilies}
          badge={state.currentTitles.include.length + state.currentTitles.exclude.length}
        />
        <IncludeExcludeField
          label="Past Title"
          icon={<Briefcase className="h-4 w-4" />}
          value={state.pastTitles}
          onChange={(v) => patch({ pastTitles: v })}
          suggestions={titleFamilies}
          badge={state.pastTitles.include.length + state.pastTitles.exclude.length}
        />

        {/* Location */}
        <Section title="Location" icon={<MapPin className="h-4 w-4" />} badge={state.states.length + state.locations.length + (state.radius ? 1 : 0)}>
          <TokenInput
            placeholder="Add city (e.g. San Francisco, CA)…"
            values={state.locations}
            suggestions={cityTokens}
            onAdd={(v) => patch({ locations: [...new Set([...state.locations, v])] })}
            onRemove={(v) => patch({ locations: state.locations.filter((x) => x !== v) })}
          />
          <TokenInput
            placeholder="Add state…"
            values={state.states}
            suggestions={stateNames}
            onAdd={(v) => patch({ states: [...new Set([...state.states, v])] })}
            onRemove={(v) => patch({ states: state.states.filter((x) => x !== v) })}
          />
          <div className="rounded-lg border border-edge bg-canvas/50 p-2.5">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-xs font-medium text-slate-300">Radius search</span>
              <Toggle
                label=""
                checked={!!state.radius}
                onChange={(on) =>
                  patch({ radius: on ? { city: cityTokens[0], miles: 25 } : null })
                }
              />
            </div>
            {state.radius && (
              <div className="space-y-2">
                <select
                  value={state.radius.city}
                  onChange={(e) => patch({ radius: { ...state.radius!, city: e.target.value } })}
                  className="w-full rounded-md border border-edge bg-surface-2 px-2 py-1 text-sm text-slate-200"
                >
                  {cityTokens.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <div className="flex items-center gap-2">
                  <input
                    type="range"
                    min={5}
                    max={100}
                    step={5}
                    value={state.radius.miles}
                    onChange={(e) => patch({ radius: { ...state.radius!, miles: +e.target.value } })}
                    className="flex-1 accent-[var(--color-brand)]"
                  />
                  <span className="w-16 text-right text-xs tabular-nums text-slate-300">
                    {state.radius.miles} mi
                  </span>
                </div>
              </div>
            )}
          </div>
        </Section>

        {/* Experience */}
        <Section title="Experience" icon={<Briefcase className="h-4 w-4" />} defaultOpen={false}>
          <RangeRow
            label="Total years"
            min={0}
            max={30}
            lo={state.minTotalYears}
            hi={state.maxTotalYears}
            onLo={(v) => patch({ minTotalYears: v })}
            onHi={(v) => patch({ maxTotalYears: v })}
          />
          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
              <span>Min years at current company</span>
              <span className="tabular-nums text-slate-200">{state.minYearsAtCurrent}+</span>
            </div>
            <input
              type="range"
              min={0}
              max={15}
              value={state.minYearsAtCurrent}
              onChange={(e) => patch({ minYearsAtCurrent: +e.target.value })}
              className="w-full accent-[var(--color-brand)]"
            />
          </div>
        </Section>

        {/* Education */}
        <Section title="Education" icon={<GraduationCap className="h-4 w-4" />} defaultOpen={false} badge={state.schools.length + state.degrees.length + (state.ivyOnly ? 1 : 0)}>
          <Toggle label="Ivy League only" checked={state.ivyOnly} onChange={(v) => patch({ ivyOnly: v })} />
          <TokenInput
            placeholder="Add school / university…"
            values={state.schools}
            suggestions={schoolNames}
            onAdd={(v) => patch({ schools: [...new Set([...state.schools, v])] })}
            onRemove={(v) => patch({ schools: state.schools.filter((x) => x !== v) })}
          />
          <div className="flex flex-wrap gap-1.5">
            {DEGREES.map((d) => (
              <button
                key={d}
                onClick={() => patch({ degrees: toggleIn(state.degrees, d) })}
                className={`rounded-md border px-2 py-1 text-xs ${state.degrees.includes(d) ? 'border-brand bg-brand/15 text-brand' : 'border-edge text-slate-300 hover:border-brand/50'}`}
              >
                {d} {facetCount(facets.degree, d) != null && <span className="text-slate-500">{fmtCompact(facetCount(facets.degree, d)!)}</span>}
              </button>
            ))}
          </div>
        </Section>

        {/* Industry */}
        <Section title="Industry" icon={<Building className="h-4 w-4" />} defaultOpen={false} badge={state.industries.include.length + state.industries.exclude.length}>
          <div className="flex flex-wrap gap-1.5">
            {INDUSTRIES.map((ind) => {
              const inc = state.industries.include.includes(ind);
              return (
                <button
                  key={ind}
                  onClick={() =>
                    patch({ industries: { ...state.industries, include: toggleIn(state.industries.include, ind) } })
                  }
                  className={`rounded-md border px-2 py-1 text-xs ${inc ? 'border-good/40 bg-good/15 text-good' : 'border-edge text-slate-300 hover:border-brand/50'}`}
                >
                  {ind} {facetCount(facets.industry, ind) != null && <span className="text-slate-500">{fmtCompact(facetCount(facets.industry, ind)!)}</span>}
                </button>
              );
            })}
          </div>
        </Section>

        {/* Seniority & Management */}
        <Section title="Seniority & Level" icon={<Briefcase className="h-4 w-4" />} defaultOpen={false} badge={state.seniority.length + state.managementLevels.length}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Seniority</p>
          {SENIORITIES.map((s) => (
            <CheckRow
              key={s}
              label={s}
              count={facetCount(facets.seniority, s)}
              checked={state.seniority.includes(s)}
              onChange={() => patch({ seniority: toggleIn(state.seniority, s) })}
            />
          ))}
          <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Management level</p>
          {MGMT_LEVELS.map((m) => (
            <CheckRow
              key={m}
              label={m}
              count={facetCount(facets.mgmt, m)}
              checked={state.managementLevels.includes(m)}
              onChange={() => patch({ managementLevels: toggleIn(state.managementLevels, m) })}
            />
          ))}
        </Section>

        {/* Work preferences */}
        <Section title="Work Preferences" icon={<MapPin className="h-4 w-4" />} defaultOpen={false} badge={state.remote.length + state.employmentTypes.length + (state.openToWorkOnly ? 1 : 0)}>
          <Toggle label="Open to work only" checked={state.openToWorkOnly} onChange={(v) => patch({ openToWorkOnly: v })} />
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Work model</p>
          <div className="flex flex-wrap gap-1.5">
            {REMOTE_PREFS.map((r) => (
              <button
                key={r}
                onClick={() => patch({ remote: toggleIn(state.remote, r) })}
                className={`rounded-md border px-2 py-1 text-xs ${state.remote.includes(r) ? 'border-brand bg-brand/15 text-brand' : 'border-edge text-slate-300 hover:border-brand/50'}`}
              >
                {r}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Employment type</p>
          <div className="flex flex-wrap gap-1.5">
            {EMPLOYMENT_TYPES.map((r) => (
              <button
                key={r}
                onClick={() => patch({ employmentTypes: toggleIn(state.employmentTypes, r) })}
                className={`rounded-md border px-2 py-1 text-xs ${state.employmentTypes.includes(r) ? 'border-brand bg-brand/15 text-brand' : 'border-edge text-slate-300 hover:border-brand/50'}`}
              >
                {r}
              </button>
            ))}
          </div>
        </Section>

        {/* Compliance */}
        <Section title="Clearance & Compliance" icon={<Shield className="h-4 w-4" />} defaultOpen={false} badge={state.clearances.length + state.workAuth.length + state.languages.length + state.certifications.length}>
          <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">Security clearance</p>
          <div className="flex flex-wrap gap-1.5">
            {CLEARANCES.map((c) => (
              <button
                key={c}
                onClick={() => patch({ clearances: toggleIn(state.clearances, c) })}
                className={`rounded-md border px-2 py-1 text-xs ${state.clearances.includes(c) ? 'border-warn/40 bg-warn/15 text-warn' : 'border-edge text-slate-300 hover:border-brand/50'}`}
              >
                {c}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Work authorization</p>
          <div className="flex flex-wrap gap-1.5">
            {WORK_AUTH.map((c) => (
              <button
                key={c}
                onClick={() => patch({ workAuth: toggleIn(state.workAuth, c) })}
                className={`rounded-md border px-2 py-1 text-xs ${state.workAuth.includes(c) ? 'border-brand bg-brand/15 text-brand' : 'border-edge text-slate-300 hover:border-brand/50'}`}
              >
                {c}
              </button>
            ))}
          </div>
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Languages</p>
          <TokenInput
            placeholder="Add language…"
            values={state.languages}
            suggestions={LANGUAGES}
            onAdd={(v) => patch({ languages: [...new Set([...state.languages, v])] })}
            onRemove={(v) => patch({ languages: state.languages.filter((x) => x !== v) })}
          />
          <p className="mt-1 text-[11px] font-semibold uppercase tracking-wide text-slate-400">Certifications</p>
          <TokenInput
            placeholder="Add certification…"
            values={state.certifications}
            suggestions={CERTIFICATIONS}
            onAdd={(v) => patch({ certifications: [...new Set([...state.certifications, v])] })}
            onRemove={(v) => patch({ certifications: state.certifications.filter((x) => x !== v) })}
          />
        </Section>
      </div>
    </aside>
  );
}

function RangeRow({
  label,
  min,
  max,
  lo,
  hi,
  onLo,
  onHi,
}: {
  label: string;
  min: number;
  max: number;
  lo: number;
  hi: number;
  onLo: (v: number) => void;
  onHi: (v: number) => void;
}) {
  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
        <span>{label}</span>
        <span className="tabular-nums text-slate-200">
          {lo} – {hi >= max ? `${max}+` : hi} yrs
        </span>
      </div>
      <div className="flex items-center gap-2">
        <input
          type="range"
          min={min}
          max={max}
          value={lo}
          onChange={(e) => onLo(Math.min(+e.target.value, hi))}
          className="flex-1 accent-[var(--color-brand)]"
        />
        <input
          type="range"
          min={min}
          max={max}
          value={hi}
          onChange={(e) => onHi(Math.max(+e.target.value, lo))}
          className="flex-1 accent-[var(--color-brand)]"
        />
      </div>
    </div>
  );
}

function countActive(s: SearchState): number {
  let n = 0;
  n += s.skills.required.length + s.skills.nice.length + s.skills.exclude.length;
  n += s.currentCompanies.include.length + s.currentCompanies.exclude.length;
  n += s.pastCompanies.include.length + s.pastCompanies.exclude.length;
  n += s.currentTitles.include.length + s.currentTitles.exclude.length;
  n += s.pastTitles.include.length + s.pastTitles.exclude.length;
  n += s.locations.length + s.states.length + (s.radius ? 1 : 0);
  n += s.schools.length + s.degrees.length + (s.ivyOnly ? 1 : 0);
  n += s.industries.include.length + s.industries.exclude.length;
  n += s.certifications.length + s.clearances.length + s.languages.length + s.workAuth.length;
  n += s.remote.length + s.seniority.length + s.managementLevels.length + s.employmentTypes.length;
  if (s.minTotalYears > 0 || s.maxTotalYears < 30) n += 1;
  if (s.minYearsAtCurrent > 0) n += 1;
  if (s.openToWorkOnly) n += 1;
  return n;
}
