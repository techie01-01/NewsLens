"use client";

import { useEffect, useMemo, useState } from "react";
import {
  IconAlert,
  IconCheck,
  IconCluster,
  IconGlobe,
  IconLayers,
  IconPipeline,
  IconSearch,
  IconSliders,
  IconSpark,
  IconTag,
  IconUser,
} from "@/components/Icons";
import {
  Button,
  Chip,
  CompareBar,
  EmptyState,
  Meter,
  Panel,
  Slider,
  Stat,
  Toggle,
  TopicDot,
  timeAgo,
} from "@/components/ui";
import type {
  ArticleDTO,
  ClusterDTO,
  ProfileDTO,
  RunDTO,
  SimilarArticleDTO,
  SourceDTO,
  SourceMatrixDTO,
  TopicStatDTO,
} from "@/lib/types";

/* ================================================================== */
/*  Topic clusters                                                     */
/* ================================================================== */

export function ClustersView({
  clusters,
  articles,
  topicStats,
  sourceMatrix,
  onOpenArticle,
}: {
  clusters: ClusterDTO[];
  articles: ArticleDTO[];
  topicStats: TopicStatDTO[];
  sourceMatrix: SourceMatrixDTO;
  onOpenArticle: (id: number) => void;
}) {
  const [selected, setSelected] = useState<number | null>(null);
  const articleById = useMemo(() => new Map(articles.map((a) => [a.id, a])), [articles]);
  const avgCohesion =
    clusters.reduce((acc, c) => acc + c.cohesion, 0) / Math.max(1, clusters.length);
  const avgSeparation =
    clusters.reduce((acc, c) => acc + c.separation, 0) / Math.max(1, clusters.length);
  const active = clusters.find((c) => c.id === selected) ?? null;

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
      <div className="grid gap-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat
            label="clusters"
            value={clusters.length}
            hint="agglomerative, average linkage"
            icon={<IconCluster size={14} />}
          />
          <Stat
            label="avg cohesion"
            value={avgCohesion.toFixed(3)}
            hint="mean pairwise cosine similarity"
            accent="#5fd3c4"
            icon={<IconLayers size={14} />}
          />
          <Stat
            label="avg separation"
            value={avgSeparation.toFixed(3)}
            hint="distance to nearest other cluster"
            accent="#c6d94f"
            icon={<IconSpark size={14} />}
          />
          <Stat
            label="largest cluster"
            value={clusters[0]?.size ?? 0}
            hint={clusters[0]?.label ?? "—"}
            accent="#e5674e"
            icon={<IconTag size={14} />}
          />
        </div>

        <Panel
          title="Discovered topic clusters"
          subtitle="Clusters are found bottom-up from TF-IDF vectors; labels are then matched against a topic taxonomy. Select one to inspect its members."
          icon={<IconCluster size={15} />}
          action={
            <div className="flex gap-1.5">
              <Button active={selected === null} onClick={() => setSelected(null)}>
                All
              </Button>
              {active && (
                <Button onClick={() => setSelected(null)}>
                  Clear · {active.label.slice(0, 18)}
                </Button>
              )}
            </div>
          }
          bodyClassName="p-3"
        >
          <div className="grid gap-3 md:grid-cols-2">
            {(selected === null ? clusters : clusters.filter((c) => c.id === selected)).map(
              (cluster, index) => (
                <article
                  key={cluster.id}
                  className="animate-rise panel-inset flex flex-col p-3.5"
                  style={{ animationDelay: `${Math.min(index, 10) * 26}ms` }}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <TopicDot color={cluster.accent} size={8} />
                        <h3 className="truncate font-display text-[16px] font-semibold tracking-tight text-bone">
                          {cluster.label}
                        </h3>
                      </div>
                      <p className="num mt-1 text-[10.5px] text-faint">
                        #{cluster.id} · {cluster.size} articles · {(cluster.share * 100).toFixed(1)}% of
                        corpus
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSelected(selected === cluster.id ? null : cluster.id)}
                      className="shrink-0 rounded-md border border-line px-2 py-1 text-[10.5px] text-muted transition-colors hover:border-ember/50 hover:text-ember"
                    >
                      {selected === cluster.id ? "hide" : "focus"}
                    </button>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-2.5">
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="label-xs">cohesion</span>
                        <span className="num text-[10.5px] text-muted">
                          {cluster.cohesion.toFixed(3)}
                        </span>
                      </div>
                      <div className="mt-1">
                        <Meter
                          value={Math.min(1, cluster.cohesion * 2.2)}
                          color={cluster.accent}
                          height={3}
                        />
                      </div>
                    </div>
                    <div>
                      <div className="flex items-baseline justify-between">
                        <span className="label-xs">separation</span>
                        <span className="num text-[10.5px] text-muted">
                          {cluster.separation.toFixed(3)}
                        </span>
                      </div>
                      <div className="mt-1">
                        <Meter
                          value={Math.min(1, cluster.separation)}
                          color="#5fd3c4"
                          height={3}
                        />
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {cluster.keywords.slice(0, 7).map((keyword) => (
                      <Chip key={keyword.term} color={cluster.accent}>
                        {keyword.term}
                      </Chip>
                    ))}
                  </div>

                  <ul className="mt-3 space-y-1 border-t border-line-soft pt-2.5">
                    {cluster.articleIds.slice(0, 3).map((id) => {
                      const article = articleById.get(id);
                      if (!article) return null;
                      return (
                        <li key={id}>
                          <button
                            type="button"
                            onClick={() => onOpenArticle(id)}
                            className="group flex w-full items-start gap-2 text-left"
                          >
                            <span className="mt-[7px] h-[3px] w-[3px] shrink-0 rounded-full bg-faint" />
                            <span className="line-clamp-2 text-[12px] leading-snug text-muted transition-colors group-hover:text-bone">
                              {article.title}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                    {cluster.articleIds.length > 3 && (
                      <li className="num pl-[11px] text-[10.5px] text-faint">
                        + {cluster.articleIds.length - 3} more in this cluster
                      </li>
                    )}
                  </ul>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-line-soft pt-2.5">
                    <span className="label-xs">sources</span>
                    {cluster.sourceMix.map((source) => (
                      <span key={source.name} className="num text-[10.5px] text-faint">
                        {source.name}
                        <span className="text-muted">×{source.count}</span>
                      </span>
                    ))}
                  </div>
                </article>
              ),
            )}
          </div>
          {clusters.length === 0 && (
            <EmptyState
              title="No clusters yet"
              body="Run an ingest to build the TF-IDF matrix and cluster the corpus."
              icon={<IconCluster size={22} />}
            />
          )}
        </Panel>

        <Panel
          title="Coverage matrix — source × topic"
          subtitle="How the fixed set of feeds distributes across the discovered topics. Dark cells mean a source contributes little to that topic."
          icon={<IconGlobe size={15} />}
          bodyClassName="overflow-x-auto p-3"
        >
          <table className="w-full border-separate border-spacing-[2px] text-[10.5px]">
            <thead>
              <tr>
                <th className="sticky left-0 bg-ink-900 px-2 py-1 text-left font-normal">
                  <span className="label-xs">source</span>
                </th>
                {sourceMatrix.topics.map((topic) => (
                  <th
                    key={topic.topic}
                    className="px-1 py-1 align-bottom font-normal"
                    title={topic.topic}
                  >
                    <span
                      className="mx-auto block h-2.5 w-2.5 rounded-[3px]"
                      style={{ background: topic.accent }}
                    />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sourceMatrix.rows.map((row) => (
                <tr key={row.id}>
                  <td className="sticky left-0 max-w-[190px] truncate bg-ink-900 px-2 py-1 text-left text-muted">
                    {row.name}
                  </td>
                  {row.counts.map((count, i) => (
                    <td
                      key={i}
                      className="num h-[22px] min-w-[26px] rounded-[4px] text-center"
                      style={{
                        background: sourceMatrix.topics[i].accent,
                        opacity: count === 0 ? 0.05 : 0.16 + 0.74 * (count / sourceMatrix.maxCell),
                        color: count / sourceMatrix.maxCell > 0.55 ? "#14120f" : "#c9c0b1",
                      }}
                      title={`${row.name} · ${sourceMatrix.topics[i].topic}: ${count}`}
                    >
                      {count || ""}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </Panel>
      </div>

      <div className="grid gap-4">
        <Panel
          title="Corpus topic mix"
          subtitle="Volume discovered per topic across all feeds."
          icon={<IconLayers size={15} />}
          bodyClassName="p-4"
        >
          <div className="space-y-2.5">
            {topicStats.map((topic) => (
              <div key={topic.topic}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <TopicDot color={topic.accent} size={6} />
                    <span className="truncate text-[11.5px] text-bone/85">{topic.topic}</span>
                  </span>
                  <span className="num shrink-0 text-[11px] text-muted">{topic.count}</span>
                </div>
                <div className="mt-1">
                  <Meter value={topic.share} color={topic.accent} height={5} />
                </div>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          title="Why clustering, not keywords"
          icon={<IconSpark size={15} />}
          bodyClassName="p-4"
        >
          <ul className="space-y-3 text-[12px] leading-relaxed text-muted">
            <li className="flex gap-2.5">
              <span className="num mt-[1px] shrink-0 text-ember">01</span>
              <span>
                A keyword filter would need you to guess the vocabulary in advance.{" "}
                <span className="text-bone">“Hormuz”, “tanker”, “war-risk premium”</span> never
                share a keyword, yet they land in the same cluster because their TF-IDF vectors
                point the same way.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="num mt-[1px] shrink-0 text-ember">02</span>
              <span>
                Average linkage stops one runaway article from chaining the whole corpus together —
                that is what the <span className="text-bone">cohesion</span> meter measures.
              </span>
            </li>
            <li className="flex gap-2.5">
              <span className="num mt-[1px] shrink-0 text-ember">03</span>
              <span>
                Labels are matched against a taxonomy *after* clustering, so the algorithm is never
                told how many topics exist.
              </span>
            </li>
          </ul>
        </Panel>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Reader profile                                                     */
/* ================================================================== */

const PRESETS: {
  name: string;
  hint: string;
  interests: Record<string, number>;
  keywords: string[];
}[] = [
  {
    name: "AI & data lead",
    hint: "default sample reader",
    interests: {
      "Artificial Intelligence": 0.95,
      "Technology & Gadgets": 0.5,
      "Cybersecurity & Privacy": 0.58,
      "Climate & Environment": 0.7,
      "Business & Markets": 0.62,
      "Science & Space": 0.45,
    },
    keywords: ["chip", "regulation", "emissions", "open source", "privacy", "startup"],
  },
  {
    name: "Markets & macro",
    hint: "trader briefing",
    interests: {
      "Business & Markets": 0.95,
      "Geopolitics & Conflict": 0.7,
      "Politics & Policy": 0.62,
      "Climate & Environment": 0.4,
      "Artificial Intelligence": 0.3,
    },
    keywords: ["tariff", "inflation", "rate", "oil", "sanction", "earnings"],
  },
  {
    name: "Science desk",
    hint: "research reader",
    interests: {
      "Science & Space": 0.95,
      "Health & Medicine": 0.8,
      "Climate & Environment": 0.72,
      "Artificial Intelligence": 0.55,
    },
    keywords: ["quantum", "genome", "telescope", "trial", "emissions"],
  },
  {
    name: "Generalist",
    hint: "flat interests",
    interests: {},
    keywords: [],
  },
];

export function ProfileView({
  profile,
  topicStats,
  busy,
  onSave,
}: {
  profile: ProfileDTO | null;
  topicStats: TopicStatDTO[];
  busy: boolean;
  onSave: (patch: Partial<ProfileDTO>) => Promise<void>;
}) {
  const [interests, setInterests] = useState<Record<string, number>>({});
  const [keywords, setKeywords] = useState<string[]>([]);
  const [weights, setWeights] = useState({ relevance: 0.5, freshness: 0.2, quality: 0.15, diversity: 0.15 });
  const [draftKeyword, setDraftKeyword] = useState("");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setInterests(profile.interests);
    setKeywords(profile.keywordBoosts);
    setWeights(profile.rankingWeights);
    setDirty(false);
  }, [profile?.id, profile?.feedbackCount]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!profile) return null;

  const topics = topicStats.map((t) => t.topic);
  const allTopics = [...new Set([...topics, ...Object.keys(interests)])].sort();

  const mark = () => setDirty(true);

  const applyPreset = (preset: (typeof PRESETS)[number]) => {
    const next: Record<string, number> = {};
    for (const topic of allTopics) next[topic] = preset.interests[topic] ?? 0.2;
    setInterests(next);
    setKeywords(preset.keywords);
    mark();
  };

  const addKeyword = () => {
    const value = draftKeyword.trim();
    if (!value || keywords.includes(value)) return;
    setKeywords([...keywords, value].slice(0, 12));
    setDraftKeyword("");
    mark();
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[340px_minmax(0,1fr)]">
      <div className="grid gap-4">
        <Panel icon={<IconUser size={15} />} bodyClassName="p-4">
          <p className="label-xs">sample reader profile</p>
          <h2 className="mt-1.5 font-display text-[22px] leading-tight font-semibold text-bone">
            {profile.name}
          </h2>
          <p className="mt-1 text-[11.5px] text-ember">{profile.role}</p>
          <p className="mt-3 text-[12.5px] leading-relaxed text-muted">{profile.blurb}</p>
          <dl className="mt-4 grid grid-cols-2 gap-2 border-t border-line-soft pt-3">
            <div>
              <dt className="label-xs">saved stories</dt>
              <dd className="num mt-1 text-[18px] text-bone">{profile.feedbackCount}</dd>
            </div>
            <div>
              <dt className="label-xs">topics tracked</dt>
              <dd className="num mt-1 text-[18px] text-bone">{Object.keys(interests).length}</dd>
            </div>
          </dl>
        </Panel>

        <Panel
          title="Presets"
          subtitle="Swap the reader to see the ranking change instantly."
          icon={<IconSliders size={15} />}
          bodyClassName="grid gap-2 p-3"
        >
          {PRESETS.map((preset) => (
            <button
              key={preset.name}
              type="button"
              onClick={() => applyPreset(preset)}
              className="group flex items-center justify-between gap-3 rounded-lg border border-line-soft bg-ink-850 px-3 py-2 text-left transition-colors hover:border-ember/45"
            >
              <span>
                <span className="block text-[12.5px] text-bone/90 group-hover:text-bone">
                  {preset.name}
                </span>
                <span className="block text-[10.5px] text-faint">{preset.hint}</span>
              </span>
              <span className="num text-[10.5px] text-faint opacity-0 transition-opacity group-hover:opacity-100">
                load →
              </span>
            </button>
          ))}
        </Panel>
      </div>

      <div className="grid gap-4">
        <Panel
          title="Topic affinity"
          subtitle="Each slider is one weight in the interest vector. The grey ghost bar shows how much of the corpus that topic actually occupies."
          icon={<IconTag size={15} />}
          action={
            <Button
              variant="primary"
              disabled={!dirty || busy}
              onClick={async () => {
                await onSave({ interests, keywordBoosts: keywords, rankingWeights: weights });
                setDirty(false);
              }}
            >
              {busy ? "re-ranking…" : dirty ? "Apply & re-rank" : "Saved"}
            </Button>
          }
          bodyClassName="grid gap-3 p-4 md:grid-cols-2"
        >
          {allTopics.map((topic) => {
            const stat = topicStats.find((t) => t.topic === topic);
            const value = interests[topic] ?? 0.3;
            return (
              <div key={topic}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <TopicDot color={stat?.accent ?? "#9a938a"} size={6} />
                    <span className="truncate text-[12px] text-bone/90">{topic}</span>
                  </span>
                  <span className="num shrink-0 text-[11px] text-muted">{value.toFixed(2)}</span>
                </div>
                <div className="mt-1.5">
                  <Slider
                    value={value}
                    color={stat?.accent ?? "#f2a33c"}
                    onChange={(next) => {
                      setInterests({ ...interests, [topic]: next });
                      mark();
                    }}
                  />
                </div>
                <div className="mt-1.5 flex items-center gap-2">
                  <span className="label-xs w-[52px] shrink-0">corpus</span>
                  <div className="flex-1">
                    <CompareBar
                      share={stat?.share ?? 0}
                      interest={value}
                      color={stat?.accent ?? "#f2a33c"}
                    />
                  </div>
                  <span className="num w-[38px] shrink-0 text-right text-[10px] text-faint">
                    {stat?.count ?? 0}
                  </span>
                </div>
              </div>
            );
          })}
        </Panel>

        <div className="grid gap-4 lg:grid-cols-2">
          <Panel
            title="Keyword boosts"
            subtitle="Matched against each article's TF-IDF vector, not raw text."
            icon={<IconSearch size={15} />}
            bodyClassName="p-4"
          >
            <div className="flex flex-wrap gap-1.5">
              {keywords.map((keyword) => (
                <button
                  key={keyword}
                  type="button"
                  onClick={() => {
                    setKeywords(keywords.filter((k) => k !== keyword));
                    mark();
                  }}
                  className="group inline-flex items-center gap-1 rounded-full border border-mint/35 bg-mint/10 px-2.5 py-1 text-[11px] text-mint transition-colors hover:border-coral/50 hover:bg-coral/10 hover:text-coral"
                >
                  {keyword}
                  <span className="text-[13px] leading-none">×</span>
                </button>
              ))}
              {keywords.length === 0 && (
                <span className="text-[11.5px] text-faint">no keyword boosts yet</span>
              )}
            </div>
            <div className="mt-3 flex gap-2">
              <input
                value={draftKeyword}
                onChange={(event) => setDraftKeyword(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    addKeyword();
                  }
                }}
                placeholder="e.g. semiconductors, drought, antitrust"
                className="min-w-0 flex-1 rounded-lg border border-line bg-ink-850 px-3 py-1.5 text-[12px] text-bone placeholder:text-faint focus:border-ember/60 focus:outline-none"
              />
              <Button onClick={addKeyword}>Add</Button>
            </div>
          </Panel>

          <Panel
            title="Ranking blend"
            subtitle="How the final score mixes its signals. Values are normalised to sum to 1."
            icon={<IconPipeline size={15} />}
            bodyClassName="grid gap-3 p-4"
          >
            {(
              [
                ["relevance", "Relevance (interest + keywords)", "#f2a33c"],
                ["freshness", "Freshness (exponential decay)", "#c6d94f"],
                ["quality", "Source quality + depth", "#8fb8ff"],
                ["diversity", "Diversity (MMR de-duplication)", "#d98cb3"],
              ] as const
            ).map(([key, label, color]) => (
              <div key={key}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[12px] text-bone/85">{label}</span>
                  <span className="num text-[11px] text-muted">{weights[key].toFixed(2)}</span>
                </div>
                <div className="mt-1.5">
                  <Slider
                    value={weights[key]}
                    color={color}
                    onChange={(next) => {
                      setWeights({ ...weights, [key]: next });
                      mark();
                    }}
                  />
                </div>
              </div>
            ))}
            <p className="num pt-1 text-[10.5px] text-faint">
              Σ ={" "}
              {(weights.relevance + weights.freshness + weights.quality + weights.diversity).toFixed(2)}{" "}
              · normalised server-side before ranking
            </p>
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* ================================================================== */
/*  Pipeline & sources                                                 */
/* ================================================================== */

export function PipelineView({
  run,
  sources,
  corpusSize,
  onToggleSource,
  onOpenArticle,
}: {
  run: RunDTO | null;
  sources: SourceDTO[];
  corpusSize: number;
  onToggleSource: (id: number, enabled: boolean) => Promise<void>;
  onOpenArticle: (id: number) => void;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SimilarArticleDTO[] | null>(null);
  const [searching, setSearching] = useState(false);

  const steps = [
    {
      n: "01",
      title: "Ingest",
      detail: `${run?.sourcesOk ?? 0}/${run?.sourcesAttempted ?? 0} feeds reachable · ${run?.itemsFetched ?? 0} items parsed · ${run?.itemsNew ?? 0} new after GUID + title de-duplication.`,
      color: "#8fb8ff",
    },
    {
      n: "02",
      title: "Tokenise & stem",
      detail: `HTML stripped, ~250 stopwords removed, rule-based stemmer applied, then a TF-IDF matrix with ${run?.vocabularySize ?? 0} terms after document-frequency pruning.`,
      color: "#c6d94f",
    },
    {
      n: "03",
      title: "Cluster",
      detail: `Agglomerative average-linkage over cosine distance → ${run?.clustersFormed ?? 0} clusters at mean cohesion ${run?.avgCohesion?.toFixed(3) ?? "0"}.`,
      color: "#5fd3c4",
    },
    {
      n: "04",
      title: "Label & summarise",
      detail: `Centroids scored against a 12-topic taxonomy for labels; per-article extractive summary (TF-IDF salience + headline overlap + position + shape).`,
      color: "#f2a33c",
    },
    {
      n: "05",
      title: "Rank",
      detail: `Interest × keyword × freshness × quality blended by the profile weights, then a greedy MMR pass de-duplicates same-story coverage.`,
      color: "#d98cb3",
    },
  ];

  const runSearch = async () => {
    if (!query.trim()) return;
    setSearching(true);
    try {
      const response = await fetch("/api/search", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ q: query }),
      });
      const payload = await response.json();
      setResults(payload.ok ? payload.results : []);
    } finally {
      setSearching(false);
    }
  };

  return (
    <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
      <div className="grid gap-4">
        <Panel
          title="Pipeline stages"
          subtitle="Every stage is deterministic, dependency-free TypeScript — no hosted model calls, so results are reproducible in the demo."
          icon={<IconPipeline size={15} />}
          bodyClassName="p-4"
        >
          <ol className="relative grid gap-3.5 border-l border-line pl-5">
            {steps.map((step) => (
              <li key={step.n} className="relative">
                <span
                  className="absolute top-[5px] -left-[26px] h-[9px] w-[9px] rounded-full ring-4 ring-ink-900"
                  style={{ background: step.color }}
                />
                <div className="flex flex-wrap items-baseline gap-2">
                  <span className="num text-[10.5px]" style={{ color: step.color }}>
                    {step.n}
                  </span>
                  <h3 className="font-display text-[15px] font-semibold text-bone">{step.title}</h3>
                </div>
                <p className="mt-1 text-[12px] leading-relaxed text-muted">{step.detail}</p>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel
          title="Semantic search demo"
          subtitle="The query is vectorised in the same TF-IDF space, so it matches meaning rather than literal words."
          icon={<IconSearch size={15} />}
          bodyClassName="p-4"
        >
          <div className="flex gap-2">
            <input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") void runSearch();
              }}
              placeholder="try: “ships attacked near the strait” or “models that go rogue”"
              className="min-w-0 flex-1 rounded-lg border border-line bg-ink-850 px-3 py-2 text-[12.5px] text-bone placeholder:text-faint focus:border-mint/60 focus:outline-none"
            />
            <Button variant="primary" onClick={runSearch} disabled={searching}>
              {searching ? "searching…" : "Search vectors"}
            </Button>
          </div>
          {results && (
            <div className="mt-3 space-y-1.5">
              {results.length === 0 && (
                <p className="text-[12px] text-faint">
                  No article is close enough to that query (cosine below 0.01).
                </p>
              )}
              {results.map((result, index) => (
                <button
                  key={result.id}
                  type="button"
                  onClick={() => onOpenArticle(result.id)}
                  className="animate-rise flex w-full items-center gap-3 rounded-lg border border-line-soft bg-ink-850 px-3 py-2 text-left transition-colors hover:border-mint/40"
                  style={{ animationDelay: `${index * 30}ms` }}
                >
                  <span className="num w-5 shrink-0 text-[11px] text-faint">{index + 1}</span>
                  <TopicDot color={result.accent} size={6} />
                  <span className="min-w-0 flex-1 truncate text-[12.5px] text-bone/90">
                    {result.title}
                  </span>
                  <span className="hidden shrink-0 text-[10.5px] text-faint sm:block">
                    {result.sourceName}
                  </span>
                  <span className="num shrink-0 text-[11px] text-mint">
                    {result.score.toFixed(3)}
                  </span>
                </button>
              ))}
            </div>
          )}
        </Panel>
      </div>

      <div className="grid gap-4">
        <Panel title="Last run" icon={<IconSpark size={15} />} bodyClassName="p-4">
          {!run ? (
            <p className="text-[12px] text-faint">No run recorded yet.</p>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <Chip color={run.mode === "live" ? "#5fd3c4" : "#e5674e"} tone="solid">
                  {run.mode === "live" ? (
                    <>
                      <IconCheck size={11} /> live feeds
                    </>
                  ) : (
                    <>
                      <IconAlert size={11} /> {run.mode} mode
                    </>
                  )}
                </Chip>
                <span className="num text-[10.5px] text-faint">
                  run #{run.id} · {timeAgo(run.startedAt)}
                </span>
              </div>
              <dl className="mt-3.5 grid grid-cols-2 gap-y-2.5 text-[11.5px]">
                {[
                  ["duration", `${run.durationMs} ms`],
                  ["feeds ok", `${run.sourcesOk}/${run.sourcesAttempted}`],
                  ["items parsed", String(run.itemsFetched)],
                  ["new items", String(run.itemsNew)],
                  ["corpus", String(corpusSize)],
                  ["vocabulary", String(run.vocabularySize)],
                  ["clusters", String(run.clustersFormed)],
                  ["avg cohesion", run.avgCohesion.toFixed(3)],
                ].map(([label, value]) => (
                  <div key={label} className="flex items-baseline justify-between gap-2 pr-3">
                    <dt className="label-xs">{label}</dt>
                    <dd className="num text-bone/90">{value}</dd>
                  </div>
                ))}
              </dl>
              {run.notes.length > 0 && (
                <div className="mt-3.5 border-t border-line-soft pt-3">
                  <p className="label-xs">run notes</p>
                  <ul className="mt-1.5 space-y-1">
                    {run.notes.slice(0, 6).map((note) => (
                      <li key={note} className="text-[11px] leading-snug text-faint">
                        · {note}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </>
          )}
        </Panel>

        <Panel
          title="Sources"
          subtitle="Toggle a feed, then re-ingest to rebuild the corpus."
          icon={<IconGlobe size={15} />}
          bodyClassName="divide-y divide-line-soft"
        >
          {sources.map((source) => (
            <div key={source.id} className="flex items-start gap-3 px-3.5 py-2.5">
              <span
                className={`mt-[5px] h-[7px] w-[7px] shrink-0 rounded-full ${
                  source.lastStatus === "ok"
                    ? "bg-mint animate-pulsedot"
                    : source.lastStatus === "pending"
                      ? "bg-faint"
                      : "bg-coral"
                }`}
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[12px] text-bone/90">{source.name}</p>
                <p className="num mt-0.5 truncate text-[10.5px] text-faint">
                  {source.publisher} · {source.region} · trust {source.trustWeight.toFixed(2)} ·{" "}
                  {source.articleCount} stored
                </p>
                <p className="mt-0.5 truncate text-[10.5px] text-faint" title={source.lastMessage}>
                  {source.lastStatus === "pending"
                    ? "not fetched yet"
                    : `${source.lastStatus} · ${source.lastMessage || "—"} · ${timeAgo(source.lastFetchedAt)}`}
                </p>
              </div>
              <Toggle on={source.enabled} onChange={(next) => void onToggleSource(source.id, next)} />
            </div>
          ))}
        </Panel>
      </div>
    </div>
  );
}
