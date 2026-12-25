import {
  boolean,
  doublePrecision,
  index,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/** RSS / Atom sources the aggregator pulls from. */
export const sources = pgTable(
  "sources",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    url: text("url").notNull(),
    publisher: text("publisher").notNull().default(""),
    region: text("region").notNull().default("Global"),
    trustWeight: doublePrecision("trust_weight").notNull().default(0.7),
    enabled: boolean("enabled").notNull().default(true),
    lastStatus: text("last_status").notNull().default("pending"),
    lastMessage: text("last_message").notNull().default(""),
    lastItems: integer("last_items").notNull().default(0),
    lastFetchedAt: timestamp("last_fetched_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("sources_url_idx").on(t.url)],
);

/** A single ingested news item plus everything the NLP pipeline derived from it. */
export const articles = pgTable(
  "articles",
  {
    id: serial("id").primaryKey(),
    sourceId: integer("source_id").references(() => sources.id, { onDelete: "cascade" }),
    guid: text("guid").notNull(),
    title: text("title").notNull(),
    link: text("link").notNull().default("#"),
    body: text("body").notNull().default(""),
    imageUrl: text("image_url"),
    publishedAt: timestamp("published_at", { withTimezone: true }),
    ingestedAt: timestamp("ingested_at", { withTimezone: true }).notNull().defaultNow(),
    wordCount: integer("word_count").notNull().default(0),
    /** NLP output: top TF-IDF terms for this document. */
    keywords: jsonb("keywords").$type<{ term: string; score: number }[]>().notNull().default([]),
    /** NLP output: extractive summary. */
    summary: text("summary").notNull().default(""),
    summarySentences: jsonb("summary_sentences").$type<string[]>().notNull().default([]),
    clusterId: integer("cluster_id"),
    topic: text("topic").notNull().default("Uncategorised"),
    runId: integer("run_id"),
    read: boolean("read").notNull().default(false),
  },
  (t) => [uniqueIndex("articles_guid_idx").on(t.guid), index("articles_cluster_idx").on(t.clusterId)],
);

/** A topic cluster produced by agglomerative clustering over TF-IDF vectors. */
export const clusters = pgTable(
  "clusters",
  {
    id: serial("id").primaryKey(),
    runId: integer("run_id"),
    label: text("label").notNull(),
    topic: text("topic").notNull(),
    size: integer("size").notNull().default(0),
    /** Average intra-cluster cosine similarity (how tight the cluster is). */
    cohesion: doublePrecision("cohesion").notNull().default(0),
    /** Average similarity to the nearest other cluster (how separable it is). */
    separation: doublePrecision("separation").notNull().default(0),
    keywords: jsonb("keywords").$type<{ term: string; score: number }[]>().notNull().default([]),
    sourceMix: jsonb("source_mix").$type<{ name: string; count: number }[]>().notNull().default([]),
    headline: text("headline").notNull().default(""),
    earliestAt: timestamp("earliest_at", { withTimezone: true }),
    latestAt: timestamp("latest_at", { withTimezone: true }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("clusters_run_idx").on(t.runId)],
);

/** The sample reader profile used to rank the feed. */
export const profiles = pgTable("profiles", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  role: text("role").notNull().default(""),
  blurb: text("blurb").notNull().default(""),
  /** topic -> affinity weight between 0 and 1 */
  interests: jsonb("interests").$type<Record<string, number>>().notNull().default({}),
  /** free-text keywords the reader cares about */
  keywordBoosts: jsonb("keyword_boosts").$type<string[]>().notNull().default([]),
  /** how the final ranking blends its signals */
  rankingWeights: jsonb("ranking_weights")
    .$type<{ relevance: number; freshness: number; quality: number; diversity: number }>()
    .notNull()
    .default({ relevance: 0.55, freshness: 0.2, quality: 0.15, diversity: 0.1 }),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

/** Explicit feedback that nudges the profile (implicit learning loop). */
export const interactions = pgTable(
  "interactions",
  {
    id: serial("id").primaryKey(),
    profileId: integer("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    kind: text("kind").notNull(),
    weightDelta: doublePrecision("weight_delta").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [index("interactions_profile_idx").on(t.profileId)],
);

/** The personalised, ranked output for a profile. */
export const recommendations = pgTable(
  "recommendations",
  {
    id: serial("id").primaryKey(),
    profileId: integer("profile_id")
      .notNull()
      .references(() => profiles.id, { onDelete: "cascade" }),
    articleId: integer("article_id")
      .notNull()
      .references(() => articles.id, { onDelete: "cascade" }),
    runId: integer("run_id"),
    rank: integer("rank").notNull().default(0),
    score: doublePrecision("score").notNull().default(0),
    breakdown: jsonb("breakdown")
      .$type<{
        interest: number;
        keyword: number;
        freshness: number;
        quality: number;
        diversity: number;
      }>()
      .notNull()
      .default({ interest: 0, keyword: 0, freshness: 0, quality: 0, diversity: 0 }),
    matchedTerms: jsonb("matched_terms").$type<string[]>().notNull().default([]),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("recommendations_profile_article_idx").on(t.profileId, t.articleId),
    index("recommendations_rank_idx").on(t.profileId, t.rank),
  ],
);

/** Audit log of every ingest + NLP run. */
export const runs = pgTable("runs", {
  id: serial("id").primaryKey(),
  mode: text("mode").notNull().default("live"),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  finishedAt: timestamp("finished_at", { withTimezone: true }),
  durationMs: integer("duration_ms").notNull().default(0),
  sourcesAttempted: integer("sources_attempted").notNull().default(0),
  sourcesOk: integer("sources_ok").notNull().default(0),
  sourcesFailed: integer("sources_failed").notNull().default(0),
  itemsFetched: integer("items_fetched").notNull().default(0),
  itemsNew: integer("items_new").notNull().default(0),
  corpusSize: integer("corpus_size").notNull().default(0),
  vocabularySize: integer("vocabulary_size").notNull().default(0),
  clustersFormed: integer("clusters_formed").notNull().default(0),
  avgCohesion: doublePrecision("avg_cohesion").notNull().default(0),
  notes: jsonb("notes").$type<string[]>().notNull().default([]),
});

export type SourceRow = typeof sources.$inferSelect;
export type ArticleRow = typeof articles.$inferSelect;
export type ClusterRow = typeof clusters.$inferSelect;
export type ProfileRow = typeof profiles.$inferSelect;
export type RecommendationRow = typeof recommendations.$inferSelect;
export type RunRow = typeof runs.$inferSelect;
export type InteractionRow = typeof interactions.$inferSelect;
