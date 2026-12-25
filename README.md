<div align="center">

![NewsLens — Personalized News Aggregator Powered by Transparent NLP](docs/images/hero-banner.jpg)

# NewsLens

### Personalized News Aggregator Powered by Transparent, Dependency-Free NLP

[![Next.js](https://img.shields.io/badge/Next.js-16.2-000000?style=flat-square&logo=nextdotjs)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Drizzle_ORM-4169E1?style=flat-square&logo=postgresql&logoColor=white)](https://orm.drizzle.team/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Zero LLMs](https://img.shields.io/badge/NLP_Engine-100%25_Local_TypeScript-0D9488?style=flat-square)](#the-nlp-pipeline-in-detail)
[![License: MIT](https://img.shields.io/badge/License-MIT-F59E0B?style=flat-square)](LICENSE)

[Overview](#overview) · [Features](#key-capabilities) · [Architecture](#system-architecture) · [NLP Pipeline](#the-nlp-pipeline-in-detail) · [Quick Start](#quick-start) · [API Reference](#api-reference) · [Demo Script](#6-minute-demo-script)

</div>

---

## Overview

> **The Problem:** Readers are overwhelmed by high-volume news streams and cannot reliably surface stories relevant to their interests without manually scanning dozens of outlets. Simple keyword filters miss *topical similarity* and fail to consolidate syndicated coverage of the same event — the core challenge is **clustering, summarizing, and ranking articles transparently**.

**NewsLens** ingests articles from a curated set of **12 live RSS/Atom feeds**, **clusters them into topics using unsupervised NLP**, produces a **3-sentence extractive summary** for every story, and **ranks them against a customizable reader profile** with a fully explainable per-signal score breakdown.

Every NLP stage runs locally in **plain, dependency-free TypeScript** (`src/lib/nlp/*`) — no Python sidecar, no hosted LLM calls, and no API keys required. The entire pipeline is **deterministic, fast (~860 ms for 320 articles), auditable, and reproducible** (with an automatic 30-article offline fallback corpus when live feeds are unreachable).

---

## Product Preview

![NewsLens Interactive Dashboard Preview](docs/images/dashboard-preview.jpg)

### Four Interactive Views

| Screen | What You Can Do |
| --- | --- |
| **Your Feed** | Browse ranked, deduplicated story bundles with inline score-breakdown bars (`Interest`, `Keywords`, `Freshness`, `Quality`), matched terms, expandable *"N sources on this story"* groupings, and bookmark / dismiss feedback controls. |
| **Topic Clusters** | Inspect discovered topic clusters with live **cohesion** and **separation** meters, top TF-IDF cluster vocabulary, source mix chips, and a **source × topic coverage heatmap**. |
| **Reader Profile** | Tune 12 topic affinity sliders, custom keyword boosts, and ranking weight blends — or switch between 4 built-in reader presets and re-rank the feed live. |
| **Pipeline** | View run telemetry and timings, toggle individual RSS feeds on/off with per-source health indicators, read the pipeline breakdown, and test **TF-IDF semantic search**. |

### Key Capabilities

| Capability | Where to See It | How It Works |
| --- | --- | --- |
| **Multi-source ingest** | `Pipeline` tab | 12 RSS 2.0 & Atom feeds fetched in parallel (9 s timeout), HTML/CDATA stripped, GUID + normalized-title deduplication. |
| **Unsupervised topic clustering** | `Topic Clusters` tab | L2-normalized TF-IDF vectors clustered via agglomerative average-linkage clustering on cosine distance. |
| **Automatic topic labeling** | Cluster cards | Cluster centroids scored against a 12-topic stemmed seed taxonomy with sub-cluster disambiguation. |
| **Extractive summarization** | Story cards & Article Drawer | Sentences scored by TF-IDF salience, headline overlap, inverted-pyramid position, and length shape — zero hallucinations. |
| **Explainable personalized ranking** | `Your Feed` tab | Weighted blend of topic affinity, reader-vector & keyword affinity, exponential freshness decay, and source quality — followed by MMR diversity damping. |
| **Near-duplicate story bundling** | *"N sources on this story"* chip | Same-cluster articles collapse into a single story bundle so syndicated coverage does not flood the top of the feed. |
| **Semantic search** | `Pipeline` tab | Free-text queries are tokenized and projected into the corpus TF-IDF vector space, then ranked by cosine similarity. |
| **Transparent learning loop** | Bookmark / Dismiss buttons | Interactions persist in PostgreSQL and nudge that topic's affinity by `±0.03` on subsequent ranking passes. |
| **Automatic offline fallback** | Built-in | If live RSS feeds cannot be reached, NewsLens seamlessly loads a bundled 30-article sample corpus. |

---

## System Architecture

![NewsLens System Architecture](docs/images/system-architecture.jpg)

NewsLens follows a clean four-layer full-stack architecture built on **Next.js 16 (App Router)**, **React 19**, **PostgreSQL**, **Drizzle ORM**, and **Tailwind CSS v4**:

1. **Data Sources (`src/data/`, `src/lib/rss.ts`)** — Parallel RSS 2.0 / Atom fetcher across 12 outlets with polite headers and automatic fallback to `src/data/fallbackCorpus.ts` (30 articles).
2. **TypeScript NLP Engine (`src/lib/nlp/`, `src/lib/pipeline.ts`)** — Pure TypeScript implementation of tokenization, stemming, TF-IDF vectorization, agglomerative clustering, taxonomy labeling, extractive summarization, and MMR ranking.
3. **Data & API Layer (`src/db/`, `src/app/api/`)** — Drizzle ORM over PostgreSQL (7 normalized tables) exposed to the server-rendered entry page (`src/app/page.tsx`) and 8 JSON REST endpoints.
4. **Interactive Client Dashboard (`src/components/`)** — Tabbed UI (`Dashboard.tsx`, `panels.tsx`, `ArticleDrawer.tsx`, `ui.tsx`) featuring live re-ranking, cluster heatmaps, nearest-neighbor inspection, and semantic search.

---

## The NLP Pipeline in Detail

![NewsLens 6-Stage Transparent NLP Pipeline](docs/images/nlp-pipeline.jpg)

Everything inside `src/lib/nlp/` is **framework-free TypeScript** so every score on screen can be traced directly back to a few hundred lines of readable math.

### Stage 1 — Ingest & Deduplicate (`src/lib/rss.ts`)

- Fetches all enabled feeds in parallel with a **9-second timeout** and a polite `User-Agent`.
- Handles both **RSS 2.0** (`item`, `pubDate`, `link`) and **Atom** (`entry`, `published`, `link[@href]`), stripping CDATA wrappers, HTML tags, entities, and zero-width characters.
- Applies **two-level deduplication**:
  1. **GUID unique index** in PostgreSQL prevents re-inserting previously fetched items.
  2. **Normalized title fingerprint** (`title.toLowerCase().replace(/[^a-z0-9]+/g, "").slice(0, 90)`) removes cross-feed syndication duplicates with differing GUIDs.
- Caps the active corpus at the **320 most recent articles** (pruning older rows) to keep $O(n^2)$ clustering interactive.

### Stage 2 — Tokenize, Stem & Vectorize (`src/lib/nlp/tokenize.ts`, `tfidf.ts`)

Headlines carry stronger topical signal than body prose, so headlines are weighted twice before tokenization:

```text
doc = title + ". " + title + ". " + body
```

- **Stopword filtering:** ~250 English function words plus newsroom boilerplate (`read`, `watch`, `subscribe`, `newsletter`) that would otherwise skew cluster centroids.
- **Rule-based stemmer:** Porter-inspired suffix stripping (`ies → y`, `ves → f`, `ing`/`ed`/`ness`/`ly` with consonant de-doubling) plus domain-preserving exceptions (`crisis`, `species`, `president`, `government`).
- **Short-token whitelist:** Two-character tokens are dropped except high-signal acronyms (`ai`, `uk`, `eu`, `un`, `ev`).
- **Smoothed, log-scaled TF-IDF with L2 normalization:**

$$\text{tf}(t, d) = 1 + \ln(\text{count}(t, d)), \qquad \text{idf}(t) = \ln\!\left(\frac{1 + N}{1 + \text{df}(t)}\right) + 1$$

$$w(t, d) = \text{tf}(t, d) \cdot \text{idf}(t), \qquad \mathbf{v}(d) \leftarrow \frac{\mathbf{v}(d)}{\|\mathbf{v}(d)\|_2}$$

- **Vocabulary pruning:** Retains terms appearing in **≥ 2 documents** and **≤ 60%** of the corpus (typically ~1,600 terms across 320 articles). Because every document vector is L2-normalized, **dot product equals cosine similarity**.

### Stage 3 — Unsupervised Topic Clustering (`src/lib/nlp/cluster.ts`)

Uses **agglomerative hierarchical clustering** with **average linkage** over cosine distance $d = 1 - \cos(\mathbf{u}, \mathbf{v})$:

```text
1. Initialize one cluster per article
2. Repeatedly merge the cluster pair with minimum average pairwise distance while d ≤ 0.79 (sim ≥ 0.21)
3. If > 28 clusters remain, force-merge closest pairs down to ≤ 28 for dashboard readability
4. Attach remaining singletons to their nearest centroid when cos ≥ 0.06
```

**Why agglomerative average-linkage instead of $k$-means?**
- **No preset $k$:** Breaking news topics fluctuate hour by hour.
- **Handles uneven cluster shapes:** Large ongoing stories (e.g., policy coverage) coexist cleanly alongside tight 2-article events.
- **Deterministic:** Zero random initialization means identical inputs always yield identical clusters.

Each cluster exposes two live quality metrics in the UI:
- **Cohesion:** Mean pairwise cosine similarity among articles inside the cluster.
- **Separation:** $1 - \max_{j \neq i} \cos(\mathbf{c}_i, \mathbf{c}_j)$ relative to all other cluster centroids.

### Stage 4 — Automatic Topic Labeling (`src/lib/nlp/taxonomy.ts`)

Cluster centroids are scored against a **12-topic seed lexicon** (*AI, Climate, Conflict, Markets, Health, Science, Cyber, Politics, Tech, Culture, Sport, Society*). Seed words are stemmed at load time with a 5-character prefix fallback to catch irregular inflections.

- High confidence (`> 0.20`) yields the clean topic label (e.g., `Artificial Intelligence`).
- Lower confidence formats a descriptive hybrid label (`Topic · term1, term2`) from the cluster's top TF-IDF terms.
- Multiple sub-clusters sharing the same macro-topic automatically append a distinguishing term (e.g., `Politics & Policy · Netanyahu`).

### Stage 5 — Extractive Summarization (`src/lib/nlp/summarize.ts`)

Selects up to **3 sentences** per article without generating text outside the source:

$$\text{score}(s) = \Big(0.46 \cdot \text{salience}(s) + 0.22 \cdot \text{headlineOverlap}(s) + 0.22 \cdot e^{-i/3.2} + 0.10 \cdot \text{shape}(s)\Big) \times \text{shape}(s)$$

- **Salience:** Sum of TF-IDF weights of the sentence's terms divided by $\sqrt{\text{len}(s)}$.
- **Headline overlap:** Shared stemmed terms with the article headline.
- **Inverted-pyramid position:** Exponential lead bias $e^{-i/3.2}$ favoring early journalistic summaries.
- **Shape penalty:** Downweights short fragments and excessively long run-on sentences.

Selected sentences are re-ordered into their **original document sequence** for readability, and a word-compression `coverage` ratio is stored for inspection.

### Stage 6 — Explainable Personalized Ranking & MMR (`src/lib/nlp/rank.ts`)

Every article receives a transparent four-component score:

```text
interest(a)  = profile.interests[a.topic]                    # defaults to 0.30 for exploration
keyword(a)   = 0.65 * (|matched keywords| / |keywords|)
             + 0.35 * cos(v(a), v(reader))                   # reader pseudo-document cosine similarity
freshness(a) = exp(-age_hours / 52)
quality(a)   = 0.62 * source_trust + 0.38 * min(1, words / 320)

relevance    = 0.60 * interest + 0.40 * keyword
raw_score    = w_rel * relevance + w_fresh * freshness + w_qual * quality
```

- **Reader Pseudo-Document Vector (`v(reader)`):** Constructed by repeating each topic's seed lexicon proportionally to the reader's topic affinity and projecting it into the corpus TF-IDF space — making keyword affinity a real vector similarity signal rather than brittle substring matching.
- **Greedy MMR Diversity Pass:** Each time an article is selected from a cluster, remaining candidates in that cluster are damped by:

$$\text{multiplier} = 1 - (0.25 + w_{\text{div}}) \cdot \left(1 - 0.4^{\text{seen}}\right)$$

  This collapses duplicate coverage of the same story into a single expandable bundle while preserving genuine variety across the feed.

### Stage 7 — Feedback Learning Loop (`/api/feedback`)

Bookmarking an article (`save`) or hiding it (`dismiss`) records a row in `interactions`. On the next ranking pass, each interaction nudges that topic's affinity by **`+0.03`** (save) or **`-0.03`** (dismiss) — deliberately modest and transparent so the learning loop is visible without trapping the reader in an instant filter bubble.

---

## Quick Start

### Prerequisites

- **Node.js** 20+ and **npm**
- **PostgreSQL** 15+ (local installation, Docker, WSL2, or hosted Postgres such as Neon/Supabase)

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment Variables

Copy the example environment file and set `DATABASE_URL` to point at your PostgreSQL database:

```bash
# macOS / Linux
cp .env.example .env

# Windows (PowerShell)
Copy-Item .env.example .env
```

Default `.env`:

```env
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:5432/newslens
```

Make sure the `newslens` database exists in PostgreSQL before pushing the schema:

```bash
# Example using local psql
createdb -U postgres newslens
```

### 3. Push the Database Schema

Drizzle Kit reads [`drizzle.config.ts`](drizzle.config.ts) and [`src/db/schema.ts`](src/db/schema.ts) to create all 7 tables:

```bash
npx drizzle-kit push
```

### 4. Start the Application

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** in your browser.

> **First-Load Behavior:** When the database is empty, the first visit to `/` automatically runs the full pipeline (ingest → TF-IDF → cluster → summarize → rank) server-side while rendering `src/app/loading.tsx`, so you land directly on a populated dashboard. Subsequent loads read instantaneously from PostgreSQL; click **Re-ingest feeds** in the header to pull fresh articles.

### Optional: Run the Pipeline from the CLI

You can execute the full ingest + NLP + ranking pipeline headless from the terminal:

```bash
npx tsx --env-file=.env scripts/rebuild-corpus.ts
```

### Available npm Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Next.js development server on `http://localhost:3000` |
| `npm run build` | Build the production Next.js bundle |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint across the repository |
| `npm run typecheck` | Run TypeScript type checking (`tsc --noEmit`) |

> For an expanded beginner walkthrough covering Node/Postgres setup, GitHub publishing, and deployment across Windows, macOS, and Linux, see [`docs/STEP_BY_STEP.md`](docs/STEP_BY_STEP.md).

### Troubleshooting

- **`ECONNREFUSED 127.0.0.1:5432`:** Ensure your PostgreSQL service is running and matches `DATABASE_URL` in `.env`. On Windows with WSL2 PostgreSQL, keep a WSL session open (or start PostgreSQL in systemd) so localhost port forwarding stays active.
- **No internet / blocked RSS feeds:** NewsLens automatically detects failed feeds and falls back to the 30-article bundled dataset in `src/data/fallbackCorpus.ts` — no configuration needed.
- **Slow file reads on Windows inside OneDrive:** Avoid running `node_modules/` and `.next/` from a OneDrive Files On-Demand folder (cloud-only files stall builds and `drizzle-kit`). Move or clone the project to a local directory such as `C:\projects\nlp-news-aggregator-prototype` and run `npm install`.

---

## Data Model

NewsLens persists all sources, NLP artifacts, clusters, reader preferences, interactions, and audit logs in **7 PostgreSQL tables** defined in [`src/db/schema.ts`](src/db/schema.ts):

```mermaid
erDiagram
    sources ||--o{ articles : "publishes"
    clusters ||--o{ articles : "groups"
    profiles ||--o{ recommendations : "receives"
    articles ||--o{ recommendations : "ranked_in"
    profiles ||--o{ interactions : "records"
    articles ||--o{ interactions : "targeted_by"

    sources {
        int id PK
        text url UK
        float trustWeight
        boolean enabled
        text lastStatus
        int lastItems
    }
    articles {
        int id PK
        text guid UK
        int sourceId FK
        int clusterId FK
        text topic
        text summary
        jsonb keywords
        int wordCount
    }
    clusters {
        int id PK
        text label
        int size
        float cohesion
        float separation
        jsonb keywords
        jsonb sourceMix
        text headline
    }
    profiles {
        int id PK
        jsonb interests
        jsonb keywordBoosts
        jsonb rankingWeights
    }
    recommendations {
        int id PK
        int profileId FK
        int articleId FK
        int rank
        float score
        jsonb breakdown
        jsonb matchedTerms
    }
    interactions {
        int id PK
        int profileId FK
        int articleId FK
        text kind
        float weightDelta
    }
    runs {
        int id PK
        text mode
        float avgCohesion
        text notes
    }
```

| Table | Purpose | Key Columns |
| --- | --- | --- |
| `sources` | Curated RSS/Atom feed registry | `url` (unique), `trustWeight`, `enabled`, `lastStatus`, `lastItems` |
| `articles` | Normalized corpus + NLP outputs | `guid` (unique), `keywords` (jsonb), `summary`, `clusterId`, `topic`, `wordCount` |
| `clusters` | Discovered topic clusters | `label`, `size`, `cohesion`, `separation`, `keywords`, `sourceMix`, `headline` |
| `profiles` | Reader affinity & ranking settings | `interests` (jsonb), `keywordBoosts` (jsonb), `rankingWeights` (jsonb) |
| `interactions` | User feedback history | `kind` (`save`/`unsave`/`dismiss`/`read`), `weightDelta` |
| `recommendations` | Ranked feed output per profile | `rank`, `score`, `breakdown` (jsonb), `matchedTerms` (jsonb) |
| `runs` | Pipeline execution audit log | `mode`, timings, item/cluster counts, `avgCohesion`, `notes` |

Apply or update the schema at any time with `npx drizzle-kit push` (configured via [`drizzle.config.ts`](drizzle.config.ts)).

---

## API Reference

All endpoints live under `src/app/api/` and speak JSON:

| Method | Endpoint | Request Body | Description |
| --- | --- | --- | --- |
| `GET` | `/api/health` | — | Verifies PostgreSQL connectivity. |
| `GET` | `/api/state` | — | Returns the full dashboard snapshot (auto-runs the pipeline once if the corpus is empty). |
| `POST` | `/api/ingest` | — | Runs the full pipeline (fetch feeds → cluster → summarize → rank); returns `{ outcome, state }`. |
| `POST` | `/api/profile` | `{ interests?, keywordBoosts?, rankingWeights?, name?, blurb? }` | Updates the active reader profile and immediately re-ranks the corpus. |
| `POST` | `/api/feedback` | `{ articleId, kind }` (`save` \| `unsave` \| `dismiss` \| `read`) | Records a user interaction and re-ranks with updated topic affinities. |
| `POST` | `/api/search` | `{ q }` | Vectorizes `q` into the corpus TF-IDF space and returns cosine-ranked matches. |
| `GET` | `/api/articles/:id` | — | Fetches full article details, cluster metadata, and cosine nearest neighbors. |
| `PATCH` | `/api/sources/:id` | `{ enabled }` | Enables or disables a feed for future ingest runs. |

### Example Requests

```bash
# Check database health
curl http://localhost:3000/api/health

# Run semantic search over the TF-IDF vector space
curl -X POST http://localhost:3000/api/search \
  -H "Content-Type: application/json" \
  -d '{"q": "ships attacked near the strait"}'

# Record a bookmark interaction and re-rank
curl -X POST http://localhost:3000/api/feedback \
  -H "Content-Type: application/json" \
  -d '{"articleId": 1, "kind": "save"}'
```

---

## Project Structure

```text
nlp-news-aggregator-prototype/
├── docs/
│   ├── images/                     # Visual diagrams & UI assets embedded in this README
│   │   ├── hero-banner.jpg
│   │   ├── dashboard-preview.jpg
│   │   ├── nlp-pipeline.jpg
│   │   └── system-architecture.jpg
│   └── STEP_BY_STEP.md             # End-to-end build, GitHub & deployment guide
├── scripts/
│   └── rebuild-corpus.ts           # Headless CLI runner for the full NLP pipeline
├── src/
│   ├── app/
│   │   ├── layout.tsx              # Fonts, root layout & metadata
│   │   ├── globals.css             # Tailwind v4 @theme design tokens
│   │   ├── page.tsx                # Server Component entry → getState() → <Dashboard />
│   │   ├── loading.tsx             # Streaming skeleton during initial pipeline run
│   │   └── api/                    # 8 REST route handlers (health, state, ingest, etc.)
│   ├── components/
│   │   ├── Dashboard.tsx           # App shell, tabs, ranked feed, story bundles, toasts
│   │   ├── panels.tsx              # ClustersView · ProfileView · PipelineView
│   │   ├── ArticleDrawer.tsx       # Extractive summary, TF-IDF keywords, nearest neighbors
│   │   ├── ui.tsx                  # Panel, Stat, Meter, Chip, Slider, ScoreBreakdown
│   │   └── Icons.tsx               # Custom inline SVG icon set
│   ├── data/
│   │   ├── sources.ts              # 12 curated RSS/Atom feeds with trust weights
│   │   └── fallbackCorpus.ts       # Bundled 30-article offline sample corpus
│   ├── db/
│   │   ├── index.ts                # Drizzle ORM + pg connection pool singleton
│   │   └── schema.ts               # 7 PostgreSQL tables
│   └── lib/
│       ├── rss.ts                  # Parallel RSS/Atom fetcher, parser & deduplicator
│       ├── pipeline.ts             # End-to-end orchestrator (ingest → NLP → DB → rank)
│       ├── types.ts                # Shared server/client DTO types
│       └── nlp/
│           ├── tokenize.ts         # Text cleaner, stemmer, stopwords, sentence splitter
│           ├── tfidf.ts            # TF-IDF vectorizer, cosine similarity, centroids, search
│           ├── cluster.ts          # Agglomerative average-linkage clustering
│           ├── taxonomy.ts         # 12-topic seed lexicon & automatic cluster labeling
│           ├── summarize.ts        # Extractive sentence scorer & nearest neighbors
│           └── rank.ts             # Explainable ranker, reader vector & MMR diversity
├── drizzle.config.ts               # Drizzle Kit PostgreSQL configuration
├── next.config.ts                  # Next.js 16 configuration
├── package.json                    # Dependencies & npm scripts
└── .env.example                    # Environment variable template
```

---

## Results from a Real Run

Sample telemetry from a live ingest across all 12 feeds:

```text
run #2 · live · 12/12 feeds ok · 357 items parsed · 320 in corpus · 1,623 tf-idf terms · 860 ms

  discovered clusters
   • Politics & Policy                n=55  cohesion=0.041  [trump, china, president, court, state]
   • Politics & Policy · Netanyahu    n=31  cohesion=0.057  [netanyahu, israeli, speech, minister]
   • Artificial Intelligence          n=29  cohesion=0.085  [openai, agent, hack, meta, government]
   • Climate & Environment            n=27  cohesion=0.048  [climate, power, data, center, change]
   • Geopolitics & Conflict           n=20  cohesion=0.115  [iran, hormuz, plan, war, reopen]

  top recommendations (sample profile: AI & Data Lead)
   1. [0.600] OpenAI says agents leaked 53 images from ChatGPT users…   (Artificial Intelligence)
   2. [0.549] TikTok to pay Alabama $100m and limit teenage use…        (Artificial Intelligence)
   3. [0.494] Free the Strip! Melburnians fight back against…           (Climate & Environment)
   4. [0.443] Roku's first OLED TVs are up to $400 off…                 (Technology & Gadgets)
   5. [0.435] OpenAI bots meddled with multiple US government sites     (Artificial Intelligence)

  semantic search: "ships attacked near the strait" (zero direct headline overlap)
   → Iran to reopen Strait of Hormuz within a week if US agrees to plan   cos 0.206
   → Iran says it awaits US response on seven-day roadmap to end war      cos 0.147
```

---

## 6-Minute Demo Script

Use this time-boxed walkthrough to showcase NewsLens end to end:

1. **0:00–0:45 — Land on `Your Feed`:** Highlight how 320 live articles across 12 feeds collapse into ~25 ranked story bundles, pointing out the per-signal score breakdown panel on every card.
2. **0:45–1:30 — Expand a Story Bundle:** Click *N sources on this story* to show how unsupervised clustering grouped multi-outlet coverage without keyword rules, while MMR prevented duplicates from dominating the top slots.
3. **1:30–2:30 — Open the Article Drawer:** Inspect the 3-sentence extractive summary, document TF-IDF keywords, and *nearest neighbors in TF-IDF space* with cosine similarity scores. Click a neighbor to reveal the same event reported by a different outlet.
4. **2:30–3:30 — Explore `Topic Clusters`:** Walk through cohesion/separation meters, top cluster terms, and the source × topic coverage heatmap (noting that sparse TF-IDF vectors naturally yield ~0.06 mean cohesion, which is surfaced transparently rather than hidden).
5. **3:30–4:45 — Customize `Reader Profile`:** Boost *Sport* to `1.00`, click **Apply & re-rank** to watch the feed reorder live, then load the *Markets & macro* preset to generate a completely different front page from the same corpus.
6. **4:45–5:30 — Inspect `Pipeline` & Semantic Search:** Review per-source health and run timings, then query `"ships attacked near the strait"` to show cosine-space retrieval with zero headline keyword overlap.
7. **5:30–6:00 — Close on the Learning Loop:** Bookmark a story and re-ingest to show the `±0.03` topic affinity nudge — all powered by 7 PostgreSQL tables and ~1,500 lines of dependency-free TypeScript NLP.

---

## Design Decisions & Trade-offs

| Decision | Rationale | Trade-off |
| --- | --- | --- |
| **TF-IDF instead of neural embeddings** | Zero dependencies, sub-second runtime, fully inspectable term weights, strong topical signal. | Misses deeper semantic paraphrases that dense transformer embeddings capture. |
| **Agglomerative average-linkage clustering** | Does not require guessing $k$; deterministic; handles uneven news cluster sizes. | $O(n^2)$ memory/time complexity — intentionally capped at 320 articles. |
| **Extractive instead of abstractive summaries** | 100% faithful to source text (zero hallucinations), instant, free to run locally. | Less fluent transitions than an LLM-generated summary. |
| **Full corpus recomputation per run** | Global IDF and clustering avoid incremental centroid drift over time. | ~1 s compute per ingest run at current prototype scale. |
| **Cluster-based story bundling** | Directly solves news fatigue by collapsing syndicated coverage. | Distinct analytical angles on the same event are tucked inside one bundle. |
| **MMR damping instead of hard deduplication** | Allows a second exceptionally high-scoring source to surface when warranted. | Feed is softly diversified rather than strictly one-story-per-cluster. |

---

## Limitations & Roadmap

- **Language detection:** Currently assumes English feeds; adding `cld3` or a lightweight stopword language probe prior to tokenization would allow multilingual corpora.
- **Dynamic cluster naming:** Topic names are currently matched against a curated 12-topic seed lexicon; migrating to **c-TF-IDF** (à la BERTopic) would generate fully open-vocabulary labels.
- **Multi-user profiles:** Schema already models `profiles` separately; supporting multiple readers is a straightforward `WHERE` filter (`profiles.isActive`).
- **Scheduled background ingest:** In production, `scripts/rebuild-corpus.ts` can run on a cron/queue schedule writing to the same PostgreSQL tables.
- **Quantitative offline evaluation:** Hand-labeling a 100-article benchmark set would enable reporting pairwise **F1 / Adjusted Rand Index (ARI)** for clustering and **nDCG@10** for personalized ranking.
- **Drop-in embeddings upgrade path:** Swapping `src/lib/nlp/tfidf.ts` for a 384-dim sentence-transformer encoder (`Float32Array`) keeps clustering, labeling, ranking, and semantic search interfaces intact.

---

## License

Released under the [MIT License](LICENSE) — feel free to fork, study, and build on it.
