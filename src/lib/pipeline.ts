import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db";
import {
  articles,
  clusters,
  interactions,
  profiles,
  recommendations,
  runs,
  sources,
  type ArticleRow,
} from "@/db/schema";
import { SOURCE_SEEDS } from "@/data/sources";
import { fallbackCorpus } from "@/data/fallbackCorpus";
import { fetchFeed, type FeedItem } from "@/lib/rss";
import { buildTfidf, centroid, cosine, round, topKeywords, vectorizeQuery } from "@/lib/nlp/tfidf";
import { agglomerativeCluster } from "@/lib/nlp/cluster";
import { labelCluster, prettify, accentFor, TAXONOMY } from "@/lib/nlp/taxonomy";
import { summarize } from "@/lib/nlp/summarize";
import { rankArticles, type RankableArticle } from "@/lib/nlp/rank";

/* ------------------------------------------------------------------ */
/* 1. Sources                                                          */
/* ------------------------------------------------------------------ */

export async function ensureSources(): Promise<void> {
  const existing = await db.select({ url: sources.url }).from(sources);
  const have = new Set(existing.map((row) => row.url));
  const missing = SOURCE_SEEDS.filter((seed) => !have.has(seed.url));
  if (missing.length > 0) {
    await db.insert(sources).values(missing.map((seed) => ({ ...seed })));
  }
}

export async function ensureProfile(): Promise<number> {
  const [existing] = await db.select().from(profiles).where(eq(profiles.isActive, true)).limit(1);
  if (existing) return existing.id;

  const interests: Record<string, number> = {};
  for (const def of TAXONOMY) {
    interests[def.topic] = def.topic === "Artificial Intelligence" ? 0.95 : 0.3;
  }
  // The sample reader: a product/data person who follows AI, climate policy and markets.
  interests["Climate & Environment"] = 0.7;
  interests["Business & Markets"] = 0.62;
  interests["Cybersecurity & Privacy"] = 0.58;
  interests["Technology & Gadgets"] = 0.5;
  interests["Science & Space"] = 0.45;
  interests["Geopolitics & Conflict"] = 0.28;
  interests["Health & Medicine"] = 0.25;
  interests["Politics & Policy"] = 0.22;
  interests["Society & Justice"] = 0.15;
  interests["Culture & Entertainment"] = 0.1;
  interests["Sport"] = 0.08;

  const [created] = await db
    .insert(profiles)
    .values({
      name: "Ananya Rao",
      role: "Sample reader — Head of Data Products",
      blurb:
        "Tracks applied AI, climate policy and market risk. Reads before a 07:30 standup, so freshness and short summaries matter more than depth.",
      interests,
      keywordBoosts: ["chip", "regulation", "emissions", "open source", "privacy", "startup"],
      rankingWeights: { relevance: 0.5, freshness: 0.18, quality: 0.12, diversity: 0.2 },
      isActive: true,
    })
    .returning({ id: profiles.id });
  return created.id;
}

/* ------------------------------------------------------------------ */
/* 2. Ingest                                                           */
/* ------------------------------------------------------------------ */

const MAX_ITEMS_PER_SOURCE = 25;

/**
 * Normalised title key. Two feeds from the same publisher often syndicate the
 * identical story with different GUIDs, which would otherwise show up twice in
 * the ranked feed and inflate its cluster.
 */
function titleKey(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "")
    .slice(0, 90);
}

async function loadExistingTitleKeys(): Promise<Set<string>> {
  const rows = await db.select({ title: articles.title }).from(articles);
  return new Set(rows.map((row) => titleKey(row.title)));
}

async function insertItems(
  sourceId: number | null,
  items: FeedItem[],
  sourceLabel: string,
  seenTitles?: Set<string>,
): Promise<number> {
  if (items.length === 0) return 0;
  const deduped: FeedItem[] = [];
  for (const item of items) {
    const key = titleKey(item.title);
    if (!key) continue;
    if (seenTitles?.has(key)) continue;
    seenTitles?.add(key);
    deduped.push(item);
    if (deduped.length >= MAX_ITEMS_PER_SOURCE) break;
  }
  if (deduped.length === 0) return 0;

  const values = deduped.map((item) => ({
    sourceId,
    guid: `${sourceLabel}::${item.guid}`.slice(0, 700),
    title: item.title,
    link: item.link || "#",
    body: item.body || "",
    imageUrl: item.imageUrl,
    publishedAt: item.publishedAt,
    wordCount: (item.body || "").split(/\s+/).filter(Boolean).length,
  }));

  const inserted = await db
    .insert(articles)
    .values(values)
    .onConflictDoNothing({ target: articles.guid })
    .returning({ id: articles.id });
  return inserted.length;
}

export interface IngestOutcome {
  runId: number;
  mode: "live" | "offline" | "mixed";
  itemsFetched: number;
  itemsNew: number;
  corpusSize: number;
  durationMs: number;
}

/**
 * Fetch every enabled source in parallel, de-duplicate by GUID, then run the
 * NLP pipeline over the *whole* corpus so clusters and summaries stay coherent.
 */
export async function runIngest(): Promise<IngestOutcome> {
  await ensureSources();
  const startedAt = Date.now();
  const sourceRows = await db.select().from(sources).orderBy(asc(sources.id));
  const active = sourceRows.filter((s) => s.enabled);

  const results = await Promise.all(
    active.map(async (source) => {
      const result = await fetchFeed(source.url);
      return { source, result };
    }),
  );

  let itemsFetched = 0;
  let itemsNew = 0;
  let okCount = 0;
  const notes: string[] = [];
  const seenTitles = await loadExistingTitleKeys();

  for (const { source, result } of results) {
    if (result.ok && result.items.length > 0) {
      okCount++;
      itemsFetched += result.items.length;
      const added = await insertItems(source.id, result.items, source.name, seenTitles);
      itemsNew += added;
      await db
        .update(sources)
        .set({
          lastStatus: "ok",
          lastMessage: `${result.items.length} items · ${added} new`,
          lastItems: result.items.length,
          lastFetchedAt: new Date(),
        })
        .where(eq(sources.id, source.id));
    } else {
      notes.push(`${source.name}: ${result.message || "no items"}`);
      await db
        .update(sources)
        .set({
          lastStatus: result.ok ? "empty" : "error",
          lastMessage: result.message || "no items returned",
          lastItems: 0,
          lastFetchedAt: new Date(),
        })
        .where(eq(sources.id, source.id));
    }
  }

  const [{ n: totalBefore }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(articles);

  // Fall back to the bundled sample corpus when the network is unavailable.
  let mode: IngestOutcome["mode"] = okCount === active.length ? "live" : "mixed";
  if (totalBefore === 0) {
    mode = "offline";
    notes.push("Live feeds unreachable — loaded the bundled sample corpus instead.");
    const fallback = fallbackCorpus();
    const fallbackSources = [...new Set(fallback.map((f) => f.sourceName))];
    for (const name of fallbackSources) {
      const [row] = await db
        .insert(sources)
        .values({
          name: `${name.replace("sample:", "")} (offline sample)`,
          url: `offline:${name}`,
          publisher: "Sample corpus",
          region: "Global",
          trustWeight: 0.7,
        })
        .onConflictDoNothing({ target: sources.url })
        .returning({ id: sources.id });
      const items = fallback.filter((f) => f.sourceName === name);
      const added = row ? await insertItems(row.id, items, name, seenTitles) : 0;
      itemsNew += added;
      itemsFetched += items.length;
      if (row) {
        await db
          .update(sources)
          .set({ lastStatus: "ok", lastMessage: `${items.length} items (offline)`, lastItems: items.length, lastFetchedAt: new Date() })
          .where(eq(sources.id, row.id));
      }
    }
  }

  const nlp = await runNlpPipeline();

  const durationMs = Date.now() - startedAt;
  const [run] = await db
    .insert(runs)
    .values({
      mode,
      startedAt: new Date(startedAt),
      finishedAt: new Date(),
      durationMs,
      sourcesAttempted: active.length,
      sourcesOk: okCount,
      sourcesFailed: active.length - okCount,
      itemsFetched,
      itemsNew,
      corpusSize: nlp.corpusSize,
      vocabularySize: nlp.vocabularySize,
      clustersFormed: nlp.clustersFormed,
      avgCohesion: nlp.avgCohesion,
      notes: notes.slice(0, 12),
    })
    .returning({ id: runs.id });

  const profileId = await ensureProfile();
  await runRanking(profileId, run.id);

  return { runId: run.id, mode, itemsFetched, itemsNew, corpusSize: nlp.corpusSize, durationMs };
}

/* ------------------------------------------------------------------ */
/* 3. NLP: vectorise -> cluster -> label -> summarise                  */
/* ------------------------------------------------------------------ */

export interface NlpOutcome {
  corpusSize: number;
  vocabularySize: number;
  clustersFormed: number;
  avgCohesion: number;
}

const MAX_CORPUS = 320;

export async function runNlpPipeline(): Promise<NlpOutcome> {
  // Keep the working set bounded and fresh: drop the oldest articles once the
  // corpus grows past MAX_CORPUS (cascades to their recommendations).
  const allIds = await db.select({ id: articles.id, publishedAt: articles.publishedAt }).from(articles);
  if (allIds.length > MAX_CORPUS) {
    const sorted = allIds
      .slice()
      .sort(
        (a, b) =>
          (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0),
      );
    const stale = sorted.slice(MAX_CORPUS).map((row) => row.id);
    if (stale.length > 0) {
      await db.delete(articles).where(inArray(articles.id, stale));
    }
  }

  const corpus = await db
    .select({ article: articles, source: sources })
    .from(articles)
    .leftJoin(sources, eq(articles.sourceId, sources.id))
    .orderBy(asc(articles.id));

  if (corpus.length === 0) {
    return { corpusSize: 0, vocabularySize: 0, clustersFormed: 0, avgCohesion: 0 };
  }

  // Headlines carry most of the topical signal in RSS descriptions, so weight them twice.
  const docs = corpus.map(({ article }) =>
    `${article.title}. ${article.title}. ${article.body}`.slice(0, 6000),
  );
  const model = buildTfidf(docs);

  const results = agglomerativeCluster(model.vectors, { threshold: 0.79, maxClusters: 28 });

  // Clear previous clustering output; it is fully recomputed each run.
  await db.delete(clusters);

  // --- pass 1: describe every cluster -------------------------------------
  const prepared = results.map((result) => {
    const center = result.members.length > 1 ? result.center : centroid(result.members, model.vectors);
    const aggregate: Map<string, number> = new Map();
    for (const idx of result.members) {
      for (const [term, value] of model.vectors[idx]) {
        aggregate.set(term, (aggregate.get(term) ?? 0) + value / result.members.length);
      }
    }
    const terms = topKeywords(aggregate, 10);
    const label = labelCluster(center, terms);

    const memberRows = result.members.map((i) => corpus[i]);
    const sourceTally = new Map<string, number>();
    for (const row of memberRows) {
      const name = row.source?.publisher || "Unknown";
      sourceTally.set(name, (sourceTally.get(name) ?? 0) + 1);
    }
    const sourceMix = [...sourceTally.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const dates = memberRows
      .map((r) => r.article.publishedAt)
      .filter((d): d is Date => Boolean(d))
      .map((d) => d.getTime());

    // Representative headline = the article closest to the cluster centroid.
    let headline = "";
    let bestSim = -1;
    for (const idx of result.members) {
      const similarity = cosine(model.vectors[idx], center);
      if (similarity > bestSim) {
        bestSim = similarity;
        headline = corpus[idx].article.title;
      }
    }

    return { result, terms, label, sourceMix, dates, headline };
  });

  // One topic can legitimately split into several sub-clusters (e.g. two unrelated
  // political stories). Give the repeats a distinguishing term so the board reads well.
  const seenTerms = new Map<string, Set<string>>();
  for (const entry of prepared) {
    const previous = seenTerms.get(entry.label.topic);
    if (previous) {
      const distinct = entry.terms.find(
        (t) => !previous.has(t.term) && !entry.label.label.toLowerCase().includes(t.term),
      );
      if (distinct && !entry.label.label.includes("·")) {
        entry.label = {
          ...entry.label,
          label: `${entry.label.label} · ${prettify(distinct.term)}`.slice(0, 60),
        };
      }
      for (const t of entry.terms) previous.add(t.term);
    } else {
      seenTerms.set(entry.label.topic, new Set(entry.terms.map((t) => t.term)));
    }
  }

  // --- pass 2: persist -----------------------------------------------------
  const clusterIdByIndex = new Map<number, number>();
  const topicByIndex = new Map<number, string>();
  let cohesionTotal = 0;

  for (const entry of prepared) {
    const [inserted] = await db
      .insert(clusters)
      .values({
        label: entry.label.label,
        topic: entry.label.topic,
        size: entry.result.members.length,
        cohesion: entry.result.cohesion,
        separation: entry.result.separation,
        keywords: entry.terms,
        sourceMix: entry.sourceMix,
        headline: entry.headline,
        earliestAt: entry.dates.length ? new Date(Math.min(...entry.dates)) : null,
        latestAt: entry.dates.length ? new Date(Math.max(...entry.dates)) : null,
      })
      .returning({ id: clusters.id });

    cohesionTotal += entry.result.cohesion;
    for (const idx of entry.result.members) {
      clusterIdByIndex.set(idx, inserted.id);
      topicByIndex.set(idx, entry.label.topic);
    }
  }

  // Persist per-article NLP output.
  for (let i = 0; i < corpus.length; i++) {
    const article = corpus[i].article;
    const clusterId = clusterIdByIndex.get(i) ?? null;
    const topic = topicByIndex.get(i) ?? "Uncategorised";
    const summary = summarize(article.title, article.body || article.title, model, i);
    const keywords = topKeywords(model.vectors[i], 8);

    await db
      .update(articles)
      .set({
        keywords,
        summary: summary.summary.slice(0, 1200),
        summarySentences: summary.sentences,
        clusterId,
        topic,
      })
      .where(eq(articles.id, article.id));
  }

  return {
    corpusSize: corpus.length,
    vocabularySize: model.vocabulary.length,
    clustersFormed: results.length,
    avgCohesion: round(cohesionTotal / Math.max(1, results.length), 4),
  };
}

/* ------------------------------------------------------------------ */
/* 4. Personalised ranking                                             */
/* ------------------------------------------------------------------ */

export async function runRanking(profileId: number, runId: number | null): Promise<number> {
  const [profile] = await db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1);
  if (!profile) return 0;

  const corpus = await db
    .select({ article: articles, source: sources })
    .from(articles)
    .leftJoin(sources, eq(articles.sourceId, sources.id))
    .orderBy(asc(articles.id));
  if (corpus.length === 0) return 0;

  const docs = corpus.map(({ article }) => `${article.title}. ${article.title}. ${article.body}`);
  const model = buildTfidf(docs);

  // A pseudo-document representing the reader, vectorised in the same space.
  const profileDoc = buildProfileDocument(profile);
  const keywordVector = vectorizeQuery(profileDoc, model);

  const rankable: RankableArticle[] = corpus.map(({ article, source }, i) => ({
    id: article.id,
    topic: article.topic,
    clusterId: article.clusterId,
    publishedAt: article.publishedAt,
    wordCount: article.wordCount,
    sourceTrust: source?.trustWeight ?? 0.6,
    sourceName: source?.name ?? "Unknown",
    vector: model.vectors[i],
    keywords: article.keywords ?? [],
  }));

  // Feedback from saved / dismissed articles nudges interest weights.
  const feedback = await db
    .select({
      topic: articles.topic,
      kind: interactions.kind,
      n: sql<number>`count(*)::int`,
    })
    .from(interactions)
    .innerJoin(articles, eq(interactions.articleId, articles.id))
    .where(eq(interactions.profileId, profileId))
    .groupBy(articles.topic, interactions.kind);

  const learned: Record<string, number> = { ...profile.interests };
  for (const row of feedback) {
    const delta = row.kind === "save" ? 0.03 * row.n : row.kind === "dismiss" ? -0.03 * row.n : 0;
    learned[row.topic] = clamp((learned[row.topic] ?? 0.3) + delta, 0, 1);
  }

  const ranked = rankArticles(
    rankable,
    {
      interests: learned,
      keywords: profile.keywordBoosts ?? [],
      weights: profile.rankingWeights,
      keywordVector,
    },
  );

  await db.delete(recommendations).where(eq(recommendations.profileId, profileId));
  const chunkSize = 100;
  for (let i = 0; i < ranked.length; i += chunkSize) {
    await db.insert(recommendations).values(
      ranked.slice(i, i + chunkSize).map((entry) => ({
        profileId,
        articleId: entry.id,
        runId,
        rank: entry.rank,
        score: entry.score,
        breakdown: entry.breakdown,
        matchedTerms: entry.matchedTerms,
      })),
    );
  }
  return ranked.length;
}

function buildProfileDocument(profile: {
  interests: Record<string, number>;
  keywordBoosts: string[];
}): string {
  const parts: string[] = [];
  for (const def of TAXONOMY) {
    const weight = profile.interests?.[def.topic] ?? 0;
    const repeats = Math.round(weight * 4);
    for (let i = 0; i < repeats; i++) parts.push(Object.keys(def.seeds).join(" "));
  }
  parts.push((profile.keywordBoosts ?? []).join(" "));
  parts.push((profile.keywordBoosts ?? []).join(" "));
  return parts.join(" ");
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/* ------------------------------------------------------------------ */
/* 5. Read helpers used by the API + server components                 */
/* ------------------------------------------------------------------ */

export async function getState() {
  await ensureSources();
  const [{ n }] = await db.select({ n: sql<number>`count(*)::int` }).from(articles);
  if (n === 0) await runIngest();
  return buildState();
}

export async function buildState() {
  const profileId = await ensureProfile();

  const [profileRow] = await db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1);
  const clusterRows = await db.select().from(clusters).orderBy(desc(clusters.size));
  const articleRows = await db
    .select({ article: articles, source: sources })
    .from(articles)
    .leftJoin(sources, eq(articles.sourceId, sources.id));
  const sourceRows = await db.select().from(sources).orderBy(asc(sources.name));
  const [runRow] = await db.select().from(runs).orderBy(desc(runs.id)).limit(1);
  const recRows = await db
    .select()
    .from(recommendations)
    .where(eq(recommendations.profileId, profileId))
    .orderBy(asc(recommendations.rank))
    .limit(60);
  const savedRows = await db
    .select()
    .from(interactions)
    .where(and(eq(interactions.profileId, profileId), eq(interactions.kind, "save")));

  const sourceById = new Map(sourceRows.map((s) => [s.id, s]));
  const clusterById = new Map(clusterRows.map((c) => [c.id, c]));
  const articleMap = new Map(articleRows.map((r) => [r.article.id, r]));
  const savedIds = new Set(savedRows.map((r) => r.articleId));

  const articlesOut = articleRows.map(({ article, source }) =>
    toArticleDTO(article, source, clusterById.get(article.clusterId ?? -1), savedIds.has(article.id)),
  );

  const clustersOut = clusterRows.map((c) => ({
    id: c.id,
    label: c.label,
    topic: c.topic,
    accent: accentFor(c.topic),
    size: c.size,
    share: round(c.size / Math.max(1, articleRows.length), 4),
    cohesion: c.cohesion,
    separation: c.separation,
    keywords: c.keywords,
    sourceMix: c.sourceMix,
    headline: c.headline,
    latestAt: c.latestAt ? c.latestAt.toISOString() : null,
    articleIds: articlesOut.filter((a) => a.clusterId === c.id).map((a) => a.id),
  }));

  const recommendationsOut = recRows.map((rec) => ({
    rank: rec.rank,
    score: rec.score,
    breakdown: rec.breakdown,
    matchedTerms: rec.matchedTerms,
    article:
      articlesOut.find((a) => a.id === rec.articleId) ??
      toArticleDTO(
        articleMap.get(rec.articleId)?.article as ArticleRow,
        articleMap.get(rec.articleId)?.source,
        undefined,
        savedIds.has(rec.articleId),
      ),
  }));

  const topicCounts = new Map<string, number>();
  for (const row of articleRows) {
    topicCounts.set(row.article.topic, (topicCounts.get(row.article.topic) ?? 0) + 1);
  }
  const topicStats = [...topicCounts.entries()]
    .map(([topic, count]) => ({
      topic,
      accent: accentFor(topic),
      count,
      interest: round(profileRow?.interests?.[topic] ?? 0.3, 3),
      share: round(count / Math.max(1, articleRows.length), 4),
    }))
    .sort((a, b) => b.count - a.count);

  const corpusTokens = articleRows.reduce((acc, r) => acc + r.article.wordCount, 0);

  // source x topic matrix — shows how coverage of each discovered topic is
  // distributed across the fixed set of feeds.
  const matrixTopics = topicStats.map((t) => ({ topic: t.topic, accent: t.accent }));
  const matrixRows = sourceRows
    .map((s) => {
      const rowsForSource = articleRows.filter((a) => a.article.sourceId === s.id);
      const counts = matrixTopics.map(
        (t) => rowsForSource.filter((a) => a.article.topic === t.topic).length,
      );
      return { id: s.id, name: s.name, publisher: s.publisher, counts, total: rowsForSource.length };
    })
    .filter((row) => row.total > 0)
    .sort((a, b) => b.total - a.total);
  const sourceMatrix = {
    topics: matrixTopics,
    rows: matrixRows,
    maxCell: Math.max(1, ...matrixRows.flatMap((r) => r.counts)),
  };

  return {
    run: runRow
      ? {
          id: runRow.id,
          mode: runRow.mode,
          startedAt: runRow.startedAt.toISOString(),
          durationMs: runRow.durationMs,
          sourcesAttempted: runRow.sourcesAttempted,
          sourcesOk: runRow.sourcesOk,
          sourcesFailed: runRow.sourcesFailed,
          itemsFetched: runRow.itemsFetched,
          itemsNew: runRow.itemsNew,
          corpusSize: runRow.corpusSize,
          vocabularySize: runRow.vocabularySize,
          clustersFormed: runRow.clustersFormed,
          avgCohesion: runRow.avgCohesion,
          notes: runRow.notes,
        }
      : null,
    sources: sourceRows.map((s) => ({
      id: s.id,
      name: s.name,
      publisher: s.publisher,
      region: s.region,
      enabled: s.enabled,
      lastStatus: s.lastStatus,
      lastMessage: s.lastMessage,
      lastItems: s.lastItems,
      lastFetchedAt: s.lastFetchedAt ? s.lastFetchedAt.toISOString() : null,
      trustWeight: s.trustWeight,
      articleCount: articleRows.filter((a) => a.article.sourceId === s.id).length,
    })),
    clusters: clustersOut,
    articles: articlesOut,
    recommendations: recommendationsOut,
    profile: profileRow
      ? {
          id: profileRow.id,
          name: profileRow.name,
          role: profileRow.role,
          blurb: profileRow.blurb,
          interests: profileRow.interests,
          keywordBoosts: profileRow.keywordBoosts,
          rankingWeights: profileRow.rankingWeights,
          feedbackCount: savedRows.length,
        }
      : null,
    topicStats,
    sourceMatrix,
    corpusTokens,
    savedCount: savedRows.length,
    savedIds: [...savedIds],
  };
}

function toArticleDTO(
  article: ArticleRow,
  source: (typeof sources.$inferSelect) | null | undefined,
  cluster?: { label: string } | null,
  read = false,
) {
  return {
    id: article.id,
    title: article.title,
    link: article.link,
    summary: article.summary,
    topic: article.topic,
    accent: accentFor(article.topic),
    clusterId: article.clusterId,
    clusterLabel: cluster?.label ?? article.topic,
    sourceId: article.sourceId,
    sourceName: source?.name ?? "Sample corpus",
    publisher: source?.publisher ?? "Sample",
    publishedAt: article.publishedAt ? article.publishedAt.toISOString() : null,
    wordCount: article.wordCount,
    keywords: article.keywords ?? [],
    imageUrl: article.imageUrl,
    read: read || article.read,
  };
}

/** Semantic search over the TF-IDF space — used by the pipeline demo tab. */
export async function semanticSearch(query: string, limit = 8) {
  const corpus = await db
    .select({ article: articles, source: sources })
    .from(articles)
    .leftJoin(sources, eq(articles.sourceId, sources.id))
    .orderBy(asc(articles.id));
  if (corpus.length === 0 || !query.trim()) return [];

  const model = buildTfidf(corpus.map(({ article }) => `${article.title}. ${article.body}`));
  const qv = vectorizeQuery(query, model);
  if (qv.size === 0) return [];

  return model.vectors
    .map((vec, i) => ({ i, score: round(cosine(qv, vec), 4) }))
    .filter((entry) => entry.score > 0.01)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => {
      const { article, source } = corpus[entry.i];
      return {
        id: article.id,
        title: article.title,
        score: entry.score,
        sourceName: source?.name ?? "Sample corpus",
        topic: article.topic,
        accent: accentFor(article.topic),
      };
    });
}

export async function similarTo(articleId: number, limit = 5) {
  const corpus = await db
    .select({ article: articles, source: sources })
    .from(articles)
    .leftJoin(sources, eq(articles.sourceId, sources.id))
    .orderBy(asc(articles.id));
  const idx = corpus.findIndex((r) => r.article.id === articleId);
  if (idx < 0) return [];
  const model = buildTfidf(corpus.map(({ article }) => `${article.title}. ${article.title}. ${article.body}`));
  const target = model.vectors[idx];
  return model.vectors
    .map((vec, i) => ({ i, score: round(cosine(target, vec), 4) }))
    .filter((e) => e.i !== idx && e.score > 0.03)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map((entry) => {
      const { article, source } = corpus[entry.i];
      return {
        id: article.id,
        title: article.title,
        score: entry.score,
        sourceName: source?.name ?? "Sample corpus",
        topic: article.topic,
        accent: accentFor(article.topic),
      };
    });
}

export function prettifyTerm(term: string): string {
  return prettify(term);
}
