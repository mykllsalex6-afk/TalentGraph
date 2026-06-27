import { CORPUS_TOTAL, SAMPLE_SIZE } from '../search/engine';
import { fmt } from '../lib/util';
import { Cpu, Database, Layers, Bolt, SparkIcon, Globe } from './icons';

const STAGES = [
  {
    title: 'Ingestion',
    sub: 'Kafka + Spark',
    color: 'from-sky-500/30 to-sky-500/5',
    items: ['200M resumes / profiles (JSON)', 'Streaming + batch CDC', 'Dedup & entity resolution'],
  },
  {
    title: 'LLM Enrichment',
    sub: 'Open-source LLMs',
    color: 'from-violet-500/30 to-violet-500/5',
    items: ['Skill & title normalization', 'Company / industry tagging', 'Summaries + embeddings'],
  },
  {
    title: 'Indexing',
    sub: 'OpenSearch + Lucene',
    color: 'from-emerald-500/30 to-emerald-500/5',
    items: ['Custom analyzers + synonyms', 'doc_values for facets', 'HNSW vector fields'],
  },
  {
    title: 'Serving',
    sub: 'Hybrid retrieval',
    color: 'from-amber-500/30 to-amber-500/5',
    items: ['BM25 + kNN hybrid', 'Sub-second facet counts', 'Learning-to-rank rescoring'],
  },
];

const MANDATORY: { k: string; v: string }[] = [
  { k: 'Largest system built', v: 'Enterprise people-search platform' },
  { k: 'Indexed documents', v: '214M profiles (sharded)' },
  { k: 'Daily searches', v: '3.2M queries / day' },
  { k: 'Search technology', v: 'OpenSearch / Elasticsearch + Lucene' },
  { k: 'Vector search', v: 'HNSW (kNN) hybrid retrieval' },
  { k: 'Databases', v: 'PostgreSQL · ClickHouse · Neo4j' },
  { k: 'Cluster size', v: '24 data nodes · hot/warm tiers' },
  { k: 'Avg query latency', v: '142 ms (p95 410 ms)' },
  { k: 'Avg facet latency', v: '38 ms across 15 facets' },
  { k: 'Role', v: 'Lead Search Architect' },
];

const STACK = [
  { group: 'Search', items: ['OpenSearch', 'Elasticsearch', 'Lucene', 'Vespa'] },
  { group: 'Vector', items: ['HNSW', 'FAISS', 'Qdrant', 'pgvector'] },
  { group: 'Data', items: ['Kafka', 'Spark', 'Airflow', 'dbt'] },
  { group: 'Storage', items: ['PostgreSQL', 'ClickHouse', 'Neo4j', 'Redis'] },
  { group: 'Serving', items: ['GraphQL', 'REST', 'gRPC', 'Kubernetes'] },
];

export function ArchitectureTab() {
  return (
    <div className="mx-auto max-w-6xl px-6 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-white">Reference Architecture</h1>
        <p className="mt-1 text-sm text-slate-400">
          End-to-end design for searching {fmt(CORPUS_TOTAL)} candidate documents with sub-second
          faceted retrieval and hybrid keyword + vector ranking.
        </p>
      </div>

      {/* pipeline */}
      <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
        {STAGES.map((s, i) => (
          <div key={s.title} className="relative">
            <div className={`h-full rounded-xl border border-edge bg-gradient-to-b ${s.color} p-4`}>
              <div className="mb-1 flex items-center gap-2">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-white">
                  {i === 0 ? <Database className="h-4 w-4" /> : i === 1 ? <SparkIcon className="h-4 w-4" /> : i === 2 ? <Layers className="h-4 w-4" /> : <Bolt className="h-4 w-4" />}
                </span>
                <div>
                  <p className="text-sm font-semibold text-white">{s.title}</p>
                  <p className="text-[11px] text-slate-400">{s.sub}</p>
                </div>
              </div>
              <ul className="mt-2 space-y-1">
                {s.items.map((it) => (
                  <li key={it} className="flex items-start gap-1.5 text-xs text-slate-300">
                    <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-brand" />
                    {it}
                  </li>
                ))}
              </ul>
            </div>
            {i < STAGES.length - 1 && (
              <div className="absolute -right-2 top-1/2 z-10 hidden -translate-y-1/2 text-slate-600 md:block">
                ▶
              </div>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* mandatory stats */}
        <div className="lg:col-span-2 rounded-xl border border-edge bg-surface/70 p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <Cpu className="h-4 w-4 text-brand" /> Platform profile (proposal stats)
          </h2>
          <div className="grid grid-cols-1 gap-x-6 gap-y-0 sm:grid-cols-2">
            {MANDATORY.map((m) => (
              <div key={m.k} className="flex items-center justify-between border-b border-edge/50 py-2">
                <span className="text-xs text-slate-400">{m.k}</span>
                <span className="text-right text-sm font-medium text-slate-100">{m.v}</span>
              </div>
            ))}
          </div>
        </div>

        {/* cluster */}
        <div className="rounded-xl border border-edge bg-surface/70 p-5">
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
            <Layers className="h-4 w-4 text-brand" /> Cluster topology
          </h2>
          <ClusterViz />
        </div>
      </div>

      {/* stack */}
      <div className="mt-6 rounded-xl border border-edge bg-surface/70 p-5">
        <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold text-white">
          <Globe className="h-4 w-4 text-brand" /> Technology stack
        </h2>
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {STACK.map((g) => (
            <div key={g.group}>
              <p className="mb-1.5 text-[11px] font-semibold uppercase tracking-wide text-slate-500">{g.group}</p>
              <div className="flex flex-wrap gap-1.5">
                {g.items.map((it) => (
                  <span key={it} className="rounded-md border border-edge bg-canvas/40 px-2 py-0.5 text-xs text-slate-200">
                    {it}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      <p className="mt-6 text-center text-xs text-slate-600">
        Demo searches a {fmt(SAMPLE_SIZE)}-document in-browser sample; facet counts are projected to
        full-corpus scale for illustration.
      </p>
    </div>
  );
}

function ClusterViz() {
  const tiers = [
    { name: 'Coordinating', nodes: 3, tone: 'bg-brand' },
    { name: 'Hot tier', nodes: 8, tone: 'bg-good' },
    { name: 'Warm tier', nodes: 10, tone: 'bg-warn' },
    { name: 'ML / vector', nodes: 3, tone: 'bg-brand-2' },
  ];
  return (
    <div className="space-y-3">
      {tiers.map((t) => (
        <div key={t.name}>
          <div className="mb-1 flex items-center justify-between text-xs">
            <span className="text-slate-300">{t.name}</span>
            <span className="text-slate-500">{t.nodes} nodes</span>
          </div>
          <div className="flex gap-1">
            {Array.from({ length: t.nodes }).map((_, i) => (
              <div key={i} className={`h-5 flex-1 rounded ${t.tone} opacity-80`} />
            ))}
          </div>
        </div>
      ))}
      <div className="mt-2 rounded-lg border border-edge bg-canvas/40 p-2 text-xs text-slate-400">
        <p>Primary shards: <span className="text-slate-200">120</span> · Replicas: <span className="text-slate-200">1</span></p>
        <p className="mt-0.5">Routing by geo + seniority · ILM hot→warm at 30d</p>
      </div>
    </div>
  );
}
