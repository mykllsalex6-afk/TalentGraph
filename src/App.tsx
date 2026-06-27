import { useEffect, useMemo, useState } from 'react';
import type { Candidate, SearchState } from './types';
import { generateCandidates } from './data/generate';
import { CORPUS_TOTAL, PAGE_SIZE, SAMPLE_SIZE, defaultSearchState, runSearch } from './search/engine';
import { FacetRail } from './components/FacetRail';
import { CandidateCard } from './components/CandidateCard';
import { CandidateDrawer } from './components/CandidateDrawer';
import { ArchitectureTab } from './components/ArchitectureTab';
import { Segmented } from './components/ui';
import { fmt, fmtCompact } from './lib/util';
import {
  Bolt,
  Bookmark,
  ChevronDown,
  Clock,
  Database,
  Filter,
  Layers,
  SearchIcon,
  SparkIcon,
  Users,
} from './components/icons';

const EXAMPLE_QUERIES = [
  'Senior backend engineers at fintech startups in NYC who know Go and Kafka',
  'Machine learning engineers with LLM and RAG experience, ex-FAANG',
  'Staff search infra engineers with Elasticsearch + Lucene at scale',
  'Security-cleared data engineers near Washington, DC',
];

export default function App() {
  const [candidates, setCandidates] = useState<Candidate[] | null>(null);
  const [state, setState] = useState<SearchState>(defaultSearchState());
  const [page, setPage] = useState(0);
  const [tab, setTab] = useState<'search' | 'architecture'>('search');
  const [selected, setSelected] = useState<Candidate | null>(null);
  const [saved, setSaved] = useState<Set<string>>(new Set());
  const [text, setText] = useState('');

  // generate the in-memory corpus sample after first paint
  useEffect(() => {
    const t = setTimeout(() => setCandidates(generateCandidates(SAMPLE_SIZE)), 30);
    return () => clearTimeout(t);
  }, []);

  const patch = (p: Partial<SearchState>) => {
    setState((s) => ({ ...s, ...p }));
    setPage(0);
  };

  const result = useMemo(() => {
    if (!candidates) return null;
    return runSearch({ candidates, state, page });
  }, [candidates, state, page]);

  const submitText = (v: string) => {
    setText(v);
    setState((s) => ({ ...s, query: v, semantic: v }));
    setPage(0);
  };

  const toggleSave = (id: string) =>
    setSaved((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const totalPages = result ? Math.ceil(result.rawTotal / PAGE_SIZE) : 0;

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {/* ===== Top bar ===== */}
      <header className="z-20 flex shrink-0 items-center gap-4 border-b border-edge bg-surface/80 px-5 py-2.5 backdrop-blur">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand to-brand-2 text-white">
            <Layers className="h-5 w-5" />
          </div>
          <div className="leading-tight">
            <p className="text-sm font-bold text-white">TalentGraph</p>
            <p className="text-[10px] text-slate-400">AI Recruiter Search</p>
          </div>
        </div>

        <nav className="ml-2 flex items-center gap-1">
          <TabButton active={tab === 'search'} onClick={() => setTab('search')} icon={<SearchIcon className="h-4 w-4" />}>
            Search
          </TabButton>
          <TabButton active={tab === 'architecture'} onClick={() => setTab('architecture')} icon={<Layers className="h-4 w-4" />}>
            Architecture
          </TabButton>
        </nav>

        <div className="ml-auto flex items-center gap-4">
          <Stat icon={<Database className="h-4 w-4" />} label="Indexed" value={fmt(CORPUS_TOTAL)} />
          <Stat icon={<Bookmark className="h-4 w-4" />} label="Pipeline" value={`${saved.size}`} />
          <div className="flex items-center gap-1.5 rounded-full bg-good/10 px-2.5 py-1 text-xs font-medium text-good">
            <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-good" /> Cluster healthy
          </div>
        </div>
      </header>

      {tab === 'architecture' ? (
        <main className="min-h-0 flex-1 overflow-y-auto">
          <ArchitectureTab />
        </main>
      ) : (
        <div className="flex min-h-0 flex-1">
          {/* ===== Filters ===== */}
          {candidates && (
            <FacetRail
              state={state}
              patch={patch}
              facets={result?.facets ?? {}}
              onReset={() => {
                setState(defaultSearchState());
                setText('');
                setPage(0);
              }}
            />
          )}

          {/* ===== Results column ===== */}
          <main className="flex min-h-0 flex-1 flex-col">
            {/* search bar */}
            <div className="shrink-0 border-b border-edge bg-surface/50 px-6 py-3">
              <div className="flex items-center gap-3">
                <div className="relative flex-1">
                  <SearchIcon className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    value={text}
                    onChange={(e) => submitText(e.target.value)}
                    placeholder="Search by skills, titles, companies — or describe your ideal candidate…"
                    className="w-full rounded-xl border border-edge bg-canvas/60 py-2.5 pl-10 pr-4 text-sm text-slate-100 outline-none placeholder:text-slate-500 focus:border-brand/60"
                  />
                </div>
                <Segmented
                  value={state.mode}
                  onChange={(v) => patch({ mode: v })}
                  options={[
                    { value: 'keyword', label: 'Keyword', icon: <SearchIcon className="h-3.5 w-3.5" /> },
                    { value: 'hybrid', label: 'Hybrid', icon: <Bolt className="h-3.5 w-3.5" /> },
                    { value: 'semantic', label: 'Semantic', icon: <SparkIcon className="h-3.5 w-3.5" /> },
                  ]}
                />
              </div>
              {/* example chips */}
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="text-[11px] text-slate-500">Try:</span>
                {EXAMPLE_QUERIES.map((q) => (
                  <button
                    key={q}
                    onClick={() => submitText(q)}
                    className="rounded-full border border-edge bg-canvas/50 px-2.5 py-0.5 text-[11px] text-slate-300 hover:border-brand/50 hover:text-white"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* results header */}
            <div className="flex shrink-0 items-center justify-between border-b border-edge px-6 py-2.5">
              {result ? (
                <div className="flex items-center gap-4">
                  <p className="text-sm text-slate-200">
                    <span className="font-bold text-white">{fmt(result.total)}</span> candidates
                  </p>
                  <span className="flex items-center gap-1 text-xs text-good">
                    <Clock className="h-3.5 w-3.5" /> {result.tookMs} ms
                  </span>
                  <span className="flex items-center gap-1 text-xs text-slate-400">
                    <Filter className="h-3.5 w-3.5" /> facets {result.facetMs} ms
                  </span>
                </div>
              ) : (
                <p className="text-sm text-slate-400">Building index…</p>
              )}
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <span>Sort</span>
                <div className="relative">
                  <select
                    value={state.sort}
                    onChange={(e) => patch({ sort: e.target.value as SearchState['sort'] })}
                    className="appearance-none rounded-lg border border-edge bg-surface-2 py-1.5 pl-3 pr-8 text-sm text-slate-200 outline-none"
                  >
                    <option value="relevance">Best match</option>
                    <option value="experience">Most experience</option>
                    <option value="tenure">Longest tenure</option>
                    <option value="recent">Network size</option>
                  </select>
                  <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                </div>
              </div>
            </div>

            {/* results list */}
            <div className="min-h-0 flex-1 overflow-y-auto px-6 py-4">
              {!candidates && <SkeletonList />}
              {candidates && result && result.page.length === 0 && (
                <div className="mt-20 text-center">
                  <Users className="mx-auto h-10 w-10 text-slate-600" />
                  <p className="mt-3 text-slate-300">No candidates match these filters.</p>
                  <p className="text-sm text-slate-500">Try relaxing skills or switching to Hybrid search.</p>
                </div>
              )}
              <div className="space-y-3">
                {result?.page.map((item) => (
                  <CandidateCard
                    key={item.c.id}
                    item={item}
                    requiredSkills={state.skills.required}
                    saved={saved.has(item.c.id)}
                    onToggleSave={() => toggleSave(item.c.id)}
                    onOpen={() => setSelected(item.c)}
                  />
                ))}
              </div>

              {/* pagination */}
              {result && totalPages > 1 && (
                <div className="mt-6 flex items-center justify-center gap-2 pb-6">
                  <PageBtn disabled={page === 0} onClick={() => setPage((p) => Math.max(0, p - 1))}>
                    Prev
                  </PageBtn>
                  <span className="px-2 text-sm text-slate-400">
                    Page {page + 1} of {fmt(Math.min(totalPages, 99999))}
                  </span>
                  <PageBtn disabled={page >= totalPages - 1} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </PageBtn>
                  <span className="ml-2 text-xs text-slate-600">
                    showing {page * PAGE_SIZE + 1}–{page * PAGE_SIZE + (result.page.length)} of {fmtCompact(result.total)}
                  </span>
                </div>
              )}
            </div>
          </main>
        </div>
      )}

      <CandidateDrawer
        c={selected}
        onClose={() => setSelected(null)}
        saved={selected ? saved.has(selected.id) : false}
        onToggleSave={() => selected && toggleSave(selected.id)}
      />

      {!candidates && <BootSplash />}
    </div>
  );
}

function TabButton({
  active,
  onClick,
  icon,
  children,
}: {
  active: boolean;
  onClick: () => void;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${active ? 'bg-brand/15 text-brand' : 'text-slate-400 hover:text-slate-200'}`}
    >
      {icon}
      {children}
    </button>
  );
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-slate-500">{icon}</span>
      <div className="leading-tight">
        <p className="text-[10px] uppercase tracking-wide text-slate-500">{label}</p>
        <p className="text-sm font-semibold tabular-nums text-slate-100">{value}</p>
      </div>
    </div>
  );
}

function PageBtn({
  disabled,
  onClick,
  children,
}: {
  disabled?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      disabled={disabled}
      onClick={onClick}
      className="rounded-lg border border-edge px-3 py-1.5 text-sm text-slate-200 enabled:hover:bg-white/5 disabled:opacity-40"
    >
      {children}
    </button>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="rounded-xl border border-edge bg-surface/60 p-4">
          <div className="flex gap-3">
            <div className="h-12 w-12 animate-pulse rounded-full bg-edge" />
            <div className="flex-1 space-y-2">
              <div className="h-4 w-1/3 animate-pulse rounded bg-edge" />
              <div className="h-3 w-1/2 animate-pulse rounded bg-edge/70" />
              <div className="h-3 w-2/3 animate-pulse rounded bg-edge/50" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function BootSplash() {
  return (
    <div className="fixed inset-0 z-[60] flex flex-col items-center justify-center bg-canvas">
      <div className="flex h-14 w-14 animate-pulse items-center justify-center rounded-2xl bg-gradient-to-br from-brand to-brand-2 text-white">
        <Layers className="h-7 w-7" />
      </div>
      <p className="mt-4 text-lg font-semibold text-white">TalentGraph</p>
      <p className="mt-1 text-sm text-slate-400">Building inverted index &amp; vector store…</p>
      <div className="mt-4 h-1 w-48 overflow-hidden rounded-full bg-edge">
        <div className="h-full w-1/2 animate-[shimmer_1s_ease-in-out_infinite] bg-gradient-to-r from-transparent via-brand to-transparent" />
      </div>
    </div>
  );
}
