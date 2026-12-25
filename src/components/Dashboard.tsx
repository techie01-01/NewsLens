"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArticleDrawer } from "@/components/ArticleDrawer";
import { ClustersView, PipelineView, ProfileView } from "@/components/panels";
import {
  IconAlert,
  IconBookmark,
  IconCheck,
  IconChevron,
  IconClock,
  IconClose,
  IconCluster,
  IconExternal,
  IconFeed,
  IconLoader,
  IconLogo,
  IconPipeline,
  IconRefresh,
  IconSpark,
  IconUser,
} from "@/components/Icons";
import {
  Button,
  Chip,
  EmptyState,
  Meter,
  Panel,
  ScoreBreakdown,
  Stat,
  TopicDot,
  timeAgo,
} from "@/components/ui";
import type { ArticleDTO, RecommendationDTO, StateDTO } from "@/lib/types";

type Tab = "feed" | "clusters" | "profile" | "pipeline";

const TABS: { id: Tab; label: string; icon: React.ReactNode; hint: string }[] = [
  { id: "feed", label: "Your feed", icon: <IconFeed size={14} />, hint: "ranked for the sample reader" },
  { id: "clusters", label: "Topic clusters", icon: <IconCluster size={14} />, hint: "unsupervised grouping" },
  { id: "profile", label: "Reader profile", icon: <IconUser size={14} />, hint: "interest vector" },
  { id: "pipeline", label: "Pipeline", icon: <IconPipeline size={14} />, hint: "sources, run log, search" },
];

interface Bundle {
  key: string;
  lead: RecommendationDTO;
  others: RecommendationDTO[];
  topic: string;
  accent: string;
}

export function Dashboard({ initial }: { initial: StateDTO }) {
  const [state, setState] = useState<StateDTO>(initial);
  const [tab, setTab] = useState<Tab>("feed");
  const [busy, setBusy] = useState<"ingest" | "profile" | "feedback" | null>(null);
  const [openArticleId, setOpenArticleId] = useState<number | null>(null);
  const [expanded, setExpanded] = useState<Set<string>>(new Set());
  const [topicFilter, setTopicFilter] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3600);
    return () => clearTimeout(timer);
  }, [toast]);

  const articleById = useMemo(
    () => new Map(state.articles.map((a) => [a.id, a])),
    [state.articles],
  );
  const savedIds = useMemo(() => new Set(state.savedIds), [state.savedIds]);
  const openArticle = openArticleId ? (articleById.get(openArticleId) ?? null) : null;

  const ingest = useCallback(async () => {
    setBusy("ingest");
    setToast("Fetching feeds and re-running the NLP pipeline…");
    try {
      const response = await fetch("/api/ingest", { method: "POST" });
      const payload = await response.json();
      if (!payload.ok) throw new Error(payload.error ?? "ingest failed");
      setState(payload.state as StateDTO);
      setToast(
        `Pipeline finished in ${payload.state.run?.durationMs ?? 0} ms — ${payload.state.run?.corpusSize ?? 0} articles, ${payload.state.run?.clustersFormed ?? 0} clusters.`,
      );
    } catch (error) {
      setToast(`Ingest failed: ${error instanceof Error ? error.message : "unknown error"}`);
    } finally {
      setBusy(null);
    }
  }, []);

  const saveProfile = useCallback(async (patch: Record<string, unknown>) => {
    setBusy("profile");
    try {
      const response = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const payload = await response.json();
      if (!payload.ok) throw new Error(payload.error ?? "update failed");
      setState(payload.state as StateDTO);
      setToast("Profile updated — feed re-ranked against the new interest vector.");
    } catch (error) {
      setToast(`Profile update failed: ${error instanceof Error ? error.message : "error"}`);
    } finally {
      setBusy(null);
    }
  }, []);

  const sendFeedback = useCallback(
    async (articleId: number, kind: "save" | "unsave" | "dismiss" | "read") => {
      const previous = state;
      setBusy("feedback");
      // Optimistic: mark saved/unread immediately, then reconcile with the server.
      setState((current) => ({
        ...current,
        savedIds:
          kind === "save"
            ? [...new Set([...current.savedIds, articleId])]
            : kind === "unsave"
              ? current.savedIds.filter((id) => id !== articleId)
              : current.savedIds,
      }));
      try {
        const response = await fetch("/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ articleId, kind }),
        });
        const payload = await response.json();
        if (!payload.ok) throw new Error(payload.error ?? "feedback failed");
        setState(payload.state as StateDTO);
        if (kind === "save") setToast("Saved — this topic's affinity will nudge upward.");
        if (kind === "dismiss") setToast("Dismissed — this topic's affinity will nudge downward.");
      } catch (error) {
        setState(previous);
        setToast(`Feedback failed: ${error instanceof Error ? error.message : "error"}`);
      } finally {
        setBusy(null);
      }
    },
    [state],
  );

  const toggleSource = useCallback(async (id: number, enabled: boolean) => {
    await fetch(`/api/sources/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enabled }),
    });
    setState((current) => ({
      ...current,
      sources: current.sources.map((s) => (s.id === id ? { ...s, enabled } : s)),
    }));
    setToast(enabled ? "Source enabled — included in the next ingest." : "Source disabled.");
  }, []);

  const openArticleById = useCallback((id: number) => {
    setOpenArticleId(id);
    setExpanded(new Set());
  }, []);

  /* ---------------------------------------------------------------- */
  /*  Feed: collapse near-duplicate coverage into story bundles         */
  /* ---------------------------------------------------------------- */

  const bundles = useMemo<Bundle[]>(() => {
    const grouped: Bundle[] = [];
    const byKey = new Map<string, Bundle>();
    for (const rec of state.recommendations) {
      const key = rec.article.clusterId
        ? `c${rec.article.clusterId}`
        : `t${rec.article.topic}-${rec.article.id}`;
      const existing = byKey.get(key);
      if (existing) {
        existing.others.push(rec);
      } else {
        const bundle: Bundle = {
          key,
          lead: rec,
          others: [],
          topic: rec.article.topic,
          accent: rec.article.accent,
        };
        byKey.set(key, bundle);
        grouped.push(bundle);
      }
    }
    return topicFilter ? grouped.filter((b) => b.topic === topicFilter) : grouped;
  }, [state.recommendations, topicFilter]);

  const topicsInFeed = useMemo(() => {
    const counts = new Map<string, { count: number; accent: string }>();
    for (const rec of state.recommendations) {
      const entry = counts.get(rec.article.topic) ?? { count: 0, accent: rec.article.accent };
      entry.count++;
      counts.set(rec.article.topic, entry);
    }
    return [...counts.entries()]
      .map(([topic, value]) => ({ topic, ...value }))
      .sort((a, b) => b.count - a.count);
  }, [state.recommendations]);

  const run = state.run;
  const loading = busy !== null;

  return (
    <div className="mx-auto max-w-[1560px] px-4 pb-16 sm:px-6">
      {/* ---------------- header ---------------- */}
      <header className="sticky top-0 z-30 -mx-4 mb-5 border-b border-line bg-ink-950/92 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <IconLogo size={30} />
            <div>
              <h1 className="font-display text-[19px] leading-none font-semibold tracking-[-0.01em] text-bone">
                NewsLens
              </h1>
              <p className="num mt-1 text-[10px] tracking-[0.1em] text-faint uppercase">
                personalised news aggregator · nlp prototype
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden items-center gap-2 rounded-lg border border-line bg-ink-900 px-2.5 py-1.5 md:flex">
              <span
                className={`h-[7px] w-[7px] rounded-full ${
                  run?.mode === "live" ? "bg-mint animate-pulsedot" : "bg-coral"
                }`}
              />
              <span className="num text-[10.5px] text-muted">
                {run
                  ? `${run.corpusSize} articles · ${run.clustersFormed} clusters · ${run.mode}`
                  : "no run yet"}
              </span>
            </div>
            <Button variant="primary" onClick={ingest} disabled={loading}>
              {busy === "ingest" ? (
                <IconLoader size={14} className="animate-spin" />
              ) : (
                <IconRefresh size={14} />
              )}
              {busy === "ingest" ? "Running pipeline…" : "Re-ingest feeds"}
            </Button>
          </div>
        </div>

        <nav className="mt-3 flex gap-1 overflow-x-auto">
          {TABS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`group relative flex shrink-0 items-center gap-2 rounded-lg px-3 py-1.5 text-[12.5px] transition-colors ${
                tab === item.id
                  ? "bg-ink-800 text-bone"
                  : "text-muted hover:bg-ink-900 hover:text-bone/85"
              }`}
            >
              <span className={tab === item.id ? "text-ember" : "text-faint"}>{item.icon}</span>
              {item.label}
              <span className="hidden text-[10.5px] text-faint lg:inline">· {item.hint}</span>
              {tab === item.id && (
                <span className="absolute inset-x-3 -bottom-[9px] h-[2px] rounded-full bg-ember" />
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* ---------------- stat strip ---------------- */}
      <div className="mb-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
        <Stat
          label="articles"
          value={state.articles.length}
          hint={`${state.corpusTokens.toLocaleString()} words in corpus`}
          icon={<IconFeed size={13} />}
        />
        <Stat
          label="clusters"
          value={state.clusters.length}
          hint={`avg cohesion ${run?.avgCohesion.toFixed(3) ?? "—"}`}
          accent="#5fd3c4"
          icon={<IconCluster size={13} />}
        />
        <Stat
          label="vocabulary"
          value={run?.vocabularySize ?? 0}
          hint="tf-idf terms after pruning"
          accent="#c6d94f"
          icon={<IconSpark size={13} />}
        />
        <Stat
          label="feeds"
          value={`${run?.sourcesOk ?? 0}/${run?.sourcesAttempted ?? state.sources.length}`}
          hint={run && run.sourcesFailed > 0 ? `${run.sourcesFailed} failed this run` : "all reachable"}
          accent={run && run.sourcesFailed > 0 ? "#e5674e" : "#8fb8ff"}
          icon={<IconExternal size={13} />}
        />
        <Stat
          label="pipeline"
          value={run ? `${(run.durationMs / 1000).toFixed(1)}s` : "—"}
          hint={run ? `last run ${timeAgo(run.startedAt)}` : "awaiting first run"}
          accent="#d98cb3"
          icon={<IconClock size={13} />}
        />
        <Stat
          label="reading list"
          value={state.savedIds.length}
          hint="saved stories feed the learning loop"
          accent="#e5674e"
          icon={<IconBookmark size={13} />}
        />
      </div>

      {/* ---------------- tabs ---------------- */}
      {tab === "feed" && (
        <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_356px]">
          <div className="grid gap-4">
            <Panel
              title={`Personalised feed for ${state.profile?.name ?? "reader"}`}
              subtitle={`${state.recommendations.length} ranked articles, collapsed into ${bundles.length} stories. Duplicate coverage of one event is grouped, not repeated.`}
              icon={<IconFeed size={15} />}
              bodyClassName="p-3"
            >
              <div className="flex flex-wrap gap-1.5 px-1 pb-3">
                <FilterChip
                  label="All topics"
                  count={state.recommendations.length}
                  active={topicFilter === null}
                  onClick={() => setTopicFilter(null)}
                />
                {topicsInFeed.slice(0, 9).map((entry) => {
                  const stat = state.topicStats.find((t) => t.topic === entry.topic);
                  return (
                    <FilterChip
                      key={entry.topic}
                      label={entry.topic}
                      count={entry.count}
                      color={stat?.accent ?? entry.accent}
                      active={topicFilter === entry.topic}
                      onClick={() => setTopicFilter(topicFilter === entry.topic ? null : entry.topic)}
                    />
                  );
                })}
              </div>

              <div className="grid gap-3">
                {bundles.map((bundle, index) => (
                  <FeedCard
                    key={bundle.key}
                    bundle={bundle}
                    index={index}
                    expanded={expanded.has(bundle.key)}
                    savedIds={savedIds}
                    onToggleExpand={() =>
                      setExpanded((current) => {
                        const next = new Set(current);
                        if (next.has(bundle.key)) next.delete(bundle.key);
                        else next.add(bundle.key);
                        return next;
                      })
                    }
                    onOpen={openArticleById}
                    onFeedback={sendFeedback}
                  />
                ))}
                {bundles.length === 0 && (
                  <EmptyState
                    title="Nothing ranked yet"
                    body="Run the pipeline from the header, or clear the topic filter above."
                    icon={<IconFeed size={22} />}
                  />
                )}
              </div>
            </Panel>
          </div>

          <aside className="grid gap-4">
            <Panel
              title="Why this order?"
              subtitle="Live weights from the reader profile."
              icon={<IconSpark size={15} />}
              bodyClassName="p-4"
            >
              {state.recommendations[0] && (
                <div className="mb-4 rounded-lg border border-ember/25 bg-ember/[0.06] p-3">
                  <p className="label-xs">top-ranked article</p>
                  <p className="mt-1.5 line-clamp-2 font-display text-[14px] leading-snug font-semibold text-bone">
                    {state.recommendations[0].article.title}
                  </p>
                  <div className="mt-3">
                    <ScoreBreakdown
                      score={state.recommendations[0].score}
                      breakdown={state.recommendations[0].breakdown}
                    />
                  </div>
                </div>
              )}
              <div className="grid gap-1.5">
                {(
                  [
                    ["relevance", "relevance", "#f2a33c"],
                    ["freshness", "freshness", "#c6d94f"],
                    ["quality", "quality", "#8fb8ff"],
                    ["diversity", "diversity", "#d98cb3"],
                  ] as const
                ).map(([key, label, color]) => (
                  <div key={key} className="grid grid-cols-[86px_1fr_38px] items-center gap-2">
                    <span className="label-xs">{label}</span>
                    <Meter
                      value={state.profile?.rankingWeights[key] ?? 0}
                      color={color}
                      height={3}
                    />
                    <span className="num text-right text-[10.5px] text-muted">
                      {(state.profile?.rankingWeights[key] ?? 0).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
              <p className="mt-3 border-t border-line-soft pt-3 text-[11.5px] leading-relaxed text-faint">
                score = Σ weight × signal, then damped by how many articles from the same cluster you
                have already seen (MMR). Edit any weight in{" "}
                <button
                  type="button"
                  onClick={() => setTab("profile")}
                  className="text-ember underline decoration-dotted underline-offset-2"
                >
                  Reader profile
                </button>
                .
              </p>
            </Panel>

            <Panel
              title="Reading list"
              subtitle="Saving a story nudges its topic affinity by +0.03 on the next ranking pass."
              icon={<IconBookmark size={15} />}
              bodyClassName="p-3"
            >
              {state.savedIds.length === 0 ? (
                <p className="px-1 py-4 text-center text-[11.5px] text-faint">
                  Nothing saved yet. Use the bookmark button on any story.
                </p>
              ) : (
                <ul className="grid gap-1.5">
                  {state.savedIds.map((id) => {
                    const article = articleById.get(id);
                    if (!article) return null;
                    return (
                      <li key={id} className="panel-inset flex items-start gap-2 px-2.5 py-2">
                        <TopicDot color={article.accent} size={6} />
                        <button
                          type="button"
                          onClick={() => openArticleById(id)}
                          className="min-w-0 flex-1 text-left"
                        >
                          <span className="line-clamp-2 text-[11.5px] leading-snug text-bone/90 hover:text-ember">
                            {article.title}
                          </span>
                          <span className="mt-0.5 block text-[10px] text-faint">
                            {article.sourceName} · {article.topic}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void sendFeedback(id, "unsave")}
                          className="shrink-0 text-faint transition-colors hover:text-coral"
                          aria-label="remove from reading list"
                        >
                          <IconClose size={12} />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel
              title="Your interests vs the news cycle"
              subtitle="Filled bar = your affinity. Ghost bar = share of today's corpus."
              icon={<IconUser size={15} />}
              bodyClassName="p-4"
            >
              <ul className="grid gap-2.5">
                {state.topicStats.slice(0, 8).map((topic) => (
                  <li key={topic.topic}>
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="flex min-w-0 items-center gap-1.5">
                        <TopicDot color={topic.accent} size={6} />
                        <span className="truncate text-[11.5px] text-bone/85">{topic.topic}</span>
                      </span>
                      <span className="num shrink-0 text-[10.5px] text-faint">
                        {(topic.interest * 100).toFixed(0)}% / {(topic.share * 100).toFixed(0)}%
                      </span>
                    </div>
                    <div className="mt-1">
                      <Meter value={topic.share} color="#3d372e" height={5} />
                      <div className="mt-[2px]">
                        <Meter value={topic.interest} color={topic.accent} height={5} />
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </Panel>
          </aside>
        </div>
      )}

      {tab === "clusters" && (
        <ClustersView
          clusters={state.clusters}
          articles={state.articles}
          topicStats={state.topicStats}
          sourceMatrix={state.sourceMatrix}
          onOpenArticle={openArticleById}
        />
      )}

      {tab === "profile" && (
        <ProfileView
          profile={state.profile}
          topicStats={state.topicStats}
          busy={busy === "profile"}
          onSave={(patch) => saveProfile(patch as Record<string, unknown>)}
        />
      )}

      {tab === "pipeline" && (
        <PipelineView
          run={run}
          sources={state.sources}
          corpusSize={state.articles.length}
          onToggleSource={toggleSource}
          onOpenArticle={openArticleById}
        />
      )}

      <ArticleDrawer
        article={openArticle}
        saved={openArticle ? savedIds.has(openArticle.id) : false}
        onClose={() => setOpenArticleId(null)}
        onOpenArticle={openArticleById}
        onFeedback={(id, kind) => void sendFeedback(id, kind)}
      />

      {toast && (
        <div className="animate-rise fixed bottom-5 left-1/2 z-50 flex w-[min(92vw,540px)] -translate-x-1/2 items-start gap-2.5 rounded-xl border border-line bg-ink-850 px-4 py-3 shadow-[0_18px_50px_rgba(0,0,0,0.6)]">
          <span className="mt-[2px] text-ember">
            {busy ? <IconLoader size={14} className="animate-spin" /> : <IconCheck size={14} />}
          </span>
          <p className="text-[12px] leading-relaxed text-bone/90">{toast}</p>
          <button
            type="button"
            onClick={() => setToast(null)}
            className="ml-auto shrink-0 text-faint hover:text-bone"
            aria-label="dismiss notification"
          >
            <IconClose size={13} />
          </button>
        </div>
      )}

      <footer className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5 text-[11px] text-faint">
        <p>
          Prototype for <span className="text-muted">“Personalized News Aggregator using NLP”</span> —
          Next.js · PostgreSQL/Drizzle · TF-IDF · agglomerative clustering · extractive summarisation ·
          MMR ranking.
        </p>
        <p className="num">
          {run ? `run #${run.id} · ${run.mode} · ${run.durationMs}ms` : "no run recorded"}
        </p>
      </footer>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function FilterChip({
  label,
  count,
  color,
  active,
  onClick,
}: {
  label: string;
  count: number;
  color?: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] transition-all ${
        active
          ? "border-ember/60 bg-ember/12 text-ember"
          : "border-line bg-ink-850 text-muted hover:border-[#4a4238] hover:text-bone"
      }`}
      style={active && color ? { borderColor: `${color}88`, background: `${color}18`, color } : undefined}
    >
      {color && <TopicDot color={color} size={6} />}
      <span className="max-w-[160px] truncate">{label}</span>
      <span className="num text-[10px] opacity-70">{count}</span>
    </button>
  );
}

function FeedCard({
  bundle,
  index,
  expanded,
  savedIds,
  onToggleExpand,
  onOpen,
  onFeedback,
}: {
  bundle: Bundle;
  index: number;
  expanded: boolean;
  savedIds: Set<number>;
  onToggleExpand: () => void;
  onOpen: (id: number) => void;
  onFeedback: (id: number, kind: "save" | "unsave" | "dismiss" | "read") => void;
}) {
  const rec = bundle.lead;
  const article: ArticleDTO = rec.article;
  const saved = savedIds.has(article.id);
  const total = bundle.others.length + 1;

  return (
    <article
      className="animate-rise panel-inset relative overflow-hidden transition-colors hover:border-line"
      style={{ animationDelay: `${Math.min(index, 12) * 32}ms` }}
    >
      <span
        className="absolute inset-y-0 left-0 w-[2px]"
        style={{ background: bundle.accent, opacity: 0.7 }}
      />
      <div className="grid gap-3.5 p-3.5 pl-4 sm:grid-cols-[minmax(0,1fr)_190px]">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="num text-[11px] text-faint">#{rec.rank}</span>
            <Chip color={article.accent}>
              <TopicDot color={article.accent} size={6} />
              {article.topic}
            </Chip>
            <span className="num text-[10.5px] text-faint">
              {article.sourceName} · {timeAgo(article.publishedAt)}
            </span>
            {total > 1 && (
              <button
                type="button"
                onClick={onToggleExpand}
                className="num inline-flex items-center gap-1 rounded-full border border-line bg-ink-800 px-2 py-[2px] text-[10px] text-mint transition-colors hover:border-mint/50"
              >
                {total} sources on this story
                <IconChevron
                  size={11}
                  className={`transition-transform ${expanded ? "rotate-90" : ""}`}
                />
              </button>
            )}
          </div>

          <h3 className="mt-2 font-display text-[19px] leading-[1.2] font-semibold tracking-[-0.01em] text-bone">
            <button type="button" onClick={() => onOpen(article.id)} className="text-left hover:text-ember">
              {article.title}
            </button>
          </h3>

          <p className="mt-2 text-[12.5px] leading-[1.65] text-muted">
            {article.summary || article.title}
          </p>

          {rec.matchedTerms.length > 0 && (
            <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
              <span className="label-xs">your keywords</span>
              {rec.matchedTerms.map((term) => (
                <Chip key={term} color="#5fd3c4">
                  {term}
                </Chip>
              ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <Button
              variant={saved ? "primary" : "ghost"}
              onClick={() => onFeedback(article.id, saved ? "unsave" : "save")}
            >
              <IconBookmark size={13} />
              {saved ? "Saved" : "Save"}
            </Button>
            <Button onClick={() => onFeedback(article.id, "dismiss")}>
              <IconClose size={13} />
              Not interested
            </Button>
            <Button onClick={() => onOpen(article.id)}>
              <IconSpark size={13} />
              Summary & neighbours
            </Button>
            {article.link && article.link !== "#" && (
              <a
                href={article.link}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => void onFeedback(article.id, "read")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-line bg-ink-850 px-3 py-1.5 text-[12px] font-medium text-muted transition-colors hover:border-[#4a4238] hover:text-bone"
              >
                <IconExternal size={13} />
                Source
              </a>
            )}
          </div>

          {expanded && bundle.others.length > 0 && (
            <div className="animate-rise mt-3 border-t border-line-soft pt-2.5">
              <p className="label-xs">same cluster · other coverage</p>
              <ul className="mt-1.5 grid gap-1">
                {bundle.others.map((other) => (
                  <li key={other.article.id} className="flex items-center gap-2">
                    <span className="num w-6 shrink-0 text-[10.5px] text-faint">
                      #{other.rank}
                    </span>
                    <button
                      type="button"
                      onClick={() => onOpen(other.article.id)}
                      className="min-w-0 flex-1 truncate text-left text-[11.5px] text-muted transition-colors hover:text-ember"
                    >
                      {other.article.title}
                    </button>
                    <span className="hidden shrink-0 text-[10px] text-faint sm:block">
                      {other.article.sourceName}
                    </span>
                    <span className="num shrink-0 text-[10.5px] text-faint">
                      {other.score.toFixed(3)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="panel-inset border-line-soft bg-ink-900/60 p-3">
          <div className="flex items-center justify-between">
            <span className="label-xs">score</span>
            <span className="num text-[13px] font-medium text-bone">{rec.score.toFixed(3)}</span>
          </div>
          <div className="mt-2.5">
            <ScoreBreakdown breakdown={rec.breakdown} score={rec.score} />
          </div>
          {rec.breakdown.diversity < 1 && (
            <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-snug text-rose">
              <IconAlert size={11} className="mt-[1px] shrink-0" />
              damped ×{rec.breakdown.diversity.toFixed(2)} — the same story already appears higher
              in your feed
            </p>
          )}
        </div>
      </div>
    </article>
  );
}
