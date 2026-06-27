# TalentGraph — AI Recruiter Search Platform (Demo)

A LinkedIn Recruiter / Juicebox.ai–style talent search front end built in **React + TypeScript + Vite + Tailwind v4**. Built as a demonstration platform for recording a Loom walkthrough of a large-scale, AI-powered recruiter search experience.

It searches an in-browser corpus sample of **24,000 synthetic candidate profiles** and projects facet counts to a **214M-document** corpus scale, so the demo *feels* like an internet-scale system while running entirely in the browser (no backend, no API keys).

## Run it

```bash
npm install
npm run dev
```

Then open the printed URL (default `http://localhost:5173/`).

Production build:

```bash
npm run build && npm run preview
```

## What it demonstrates

- **Faceted recruiter search** — companies (current/past, include/exclude), titles (current/past), skills (required / nice-to-have / excluded + AND/OR logic), location (city, state, ZIP, radius 5–100mi), education (schools, Ivy League, degrees), experience ranges, industry, seniority, management level, clearance, work auth, languages, certifications, work model.
- **Three retrieval modes** — `Keyword` (boolean: AND/OR/NOT + "phrases"), `Hybrid` (BM25-style + vector), and `Semantic` (natural-language → vector cosine).
- **Live facet counts** with sub-second latency badges and a facet-latency readout.
- **Relevance ranking** with per-result match score + "why matched" explanations.
- **Autocomplete** on skills, companies, titles, schools, cities, languages.
- **Candidate profile drawer** — timeline, skills, education, certifications, embeddings metadata.
- **Architecture tab** — ingestion → LLM enrichment → indexing → serving pipeline, cluster topology, tech stack, and the mandatory proposal stats.

## Architecture of the demo (for the walkthrough)

- `src/data/taxonomies.ts` — realistic companies, titles, skills (+synonyms), locations w/ coords, schools, etc.
- `src/data/generate.ts` — seeded generator producing correlated profiles + pseudo embeddings.
- `src/search/engine.ts` — filtering, include/exclude, boolean text, synonym normalization, facet aggregation, hybrid scoring, scaled counts.
- `src/components/*` — facet rail, candidate cards, profile drawer, architecture view, UI primitives.

---

## Suggested 3–5 minute Loom script

> The client asked: scale (# of indexed docs), technologies, your role, key search capabilities. Hit each.

**0:00 – Intro (20s)**
> "This is TalentGraph, a recruiter search platform I built for searching ~214 million resumes and LinkedIn profiles. I led search architecture. Stack is OpenSearch/Elasticsearch on Lucene, with HNSW vector search for hybrid retrieval, fronted by this React app. Let me show the search experience, then the architecture."

**0:20 – Scale + speed (30s)**
> Point to the top bar: "214M indexed documents." Run a broad query, point at the latency badge: "sub-second response and sub-second facet counts across 15 facets."

**0:50 – Faceted recruiter search (90s)**
> Add a **required skill** (e.g. Elasticsearch), then **Kafka**, toggle AND/OR. Add a **current company** include and an **exclude**. Add a **title** (Software Engineering). Set **location** to San Francisco, CA, then enable **radius search**. Toggle **Ivy League**. Adjust **years of experience**. Narrate how each updates counts instantly and how include/exclude + boolean logic compose.

**2:20 – Relevance + ranking (40s)**
> Open a candidate. Walk through the match score, "why matched" reasons, skills coverage, experience timeline. Change Sort to show ranking strategies.

**3:00 – Semantic / hybrid (45s)**
> Switch to **Semantic**, paste: *"Senior backend engineers at fintech startups in NYC who know Go and Kafka."* Explain BM25 baseline → hybrid keyword + vector (HNSW) → semantic-only, and retrieval-augmented ranking.

**3:45 – Architecture tab (45s)**
> Open **Architecture**. Walk the ingestion → LLM enrichment → indexing → serving pipeline, the hot/warm cluster topology and shard plan, and the proposal stats (214M docs, 3.2M searches/day, 142ms avg query, 38ms facets, 24-node cluster, Postgres/ClickHouse/Neo4j).

**4:30 – Close (20s)**
> "Same core problems at scale: analyzers, synonyms, facets, ranking, latency, capacity planning. Happy to go deeper on indexing strategy and relevance tuning on a call."

> Tip: maximize the browser, hide bookmarks, and do a dry run once so counts/animations feel snappy on camera.
