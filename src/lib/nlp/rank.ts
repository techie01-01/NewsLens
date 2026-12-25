import { cosine, round, type Vector } from "./tfidf";

export interface RankingWeights {
  relevance: number;
  freshness: number;
  quality: number;
  diversity: number;
}

export interface RankableArticle {
  id: number;
  topic: string;
  clusterId: number | null;
  publishedAt: Date | null;
  wordCount: number;
  sourceTrust: number;
  sourceName: string;
  vector: Vector;
  keywords: { term: string; score: number }[];
}

export interface RankedArticle {
  id: number;
  rank: number;
  score: number;
  breakdown: {
    interest: number;
    keyword: number;
    freshness: number;
    quality: number;
    diversity: number;
  };
  matchedTerms: string[];
}

export interface ProfileSignals {
  interests: Record<string, number>;
  keywords: string[];
  weights: RankingWeights;
  keywordVector?: Vector;
}

/** Exponential decay with a 36h half-life. */
export function freshnessScore(publishedAt: Date | null, now = Date.now()): number {
  if (!publishedAt) return 0.25;
  const ageHours = Math.max(0, (now - publishedAt.getTime()) / 3_600_000);
  return round(Math.exp(-ageHours / 52), 4);
}

export function qualityScore(wordCount: number, sourceTrust: number): number {
  const depth = Math.min(1, wordCount / 320);
  return round(0.62 * sourceTrust + 0.38 * depth, 4);
}

function interestScore(topic: string, interests: Record<string, number>): number {
  const direct = interests[topic];
  if (direct !== undefined) return round(direct, 4);
  return 0.3; // unknown topic: neutral-low so exploration still happens
}

function keywordMatch(article: RankableArticle, profile: ProfileSignals): { score: number; terms: string[] } {
  const wanted = profile.keywords.filter(Boolean);
  if (wanted.length === 0) return { score: 0.35, terms: [] };

  const hits = new Set<string>();
  let score = 0;
  const articleTerms = new Set([
    ...article.keywords.map((k) => k.term),
    ...[...article.vector.keys()],
  ]);

  for (const raw of wanted) {
    const kw = raw.toLowerCase().replace(/[^a-z0-9]/g, "");
    if (!kw) continue;
    let matched = false;
    for (const t of articleTerms) {
      if (t.startsWith(kw.slice(0, Math.max(4, kw.length - 2))) || kw.startsWith(t.slice(0, 4))) {
        matched = true;
        hits.add(t);
        break;
      }
    }
    if (matched) score += 1;
  }

  let vectorScore = 0;
  if (profile.keywordVector && profile.keywordVector.size > 0) {
    vectorScore = cosine(article.vector, profile.keywordVector);
  }

  const coverage = score / Math.max(1, wanted.length);
  return {
    score: round(Math.min(1, 0.65 * coverage + 0.35 * Math.min(1, vectorScore * 4)), 4),
    terms: [...hits].slice(0, 6),
  };
}

/**
 * Personalised ranking.
 *
 * relevance = 0.6 * topic interest + 0.4 * keyword/vector affinity
 * final     = w.relevance*relevance + w.freshness*freshness + w.quality*quality
 * then a greedy MMR-style pass applies w.diversity to avoid a wall of one story.
 */
export function rankArticles(
  articles: RankableArticle[],
  profile: ProfileSignals,
  now = Date.now(),
): RankedArticle[] {
  const base = articles.map((article) => {
    const interest = interestScore(article.topic, profile.interests);
    const { score: keyword, terms } = keywordMatch(article, profile);
    const freshness = freshnessScore(article.publishedAt, now);
    const quality = qualityScore(article.wordCount, article.sourceTrust);
    const relevance = 0.6 * interest + 0.4 * keyword;
    const raw =
      profile.weights.relevance * relevance +
      profile.weights.freshness * freshness +
      profile.weights.quality * quality;

    return {
      article,
      raw,
      score: raw,
      breakdown: { interest, keyword, freshness, quality, diversity: 1 },
      matchedTerms: terms,
    };
  });

  base.sort((a, b) => b.raw - a.raw);

  /**
   * Greedy MMR-style selection over clusters.
   *
   * Several outlets cover the same story, so without this the reader gets seven
   * near-identical cards at the top of the feed. Every time we already picked an
   * article from the same cluster, the remaining candidates in that cluster are
   * dampened; `profile.weights.diversity` controls how hard.
   */
  const strength = Math.min(0.85, 0.25 + profile.weights.diversity);
  const dampeningFor = (seen: number) =>
    seen === 0 ? 1 : round(1 - strength * (1 - Math.pow(0.4, seen)), 4);

  const perCluster = new Map<number | string, number>();
  const selected: (typeof base)[number][] = [];
  const pool = [...base];

  while (pool.length > 0) {
    let bestIdx = 0;
    let bestValue = -Infinity;
    for (let i = 0; i < pool.length; i++) {
      const key = pool[i].article.clusterId ?? `topic:${pool[i].article.topic}`;
      const seen = perCluster.get(key) ?? 0;
      const value = pool[i].raw * dampeningFor(seen);
      if (value > bestValue) {
        bestValue = value;
        bestIdx = i;
      }
    }
    const [chosen] = pool.splice(bestIdx, 1);
    const key = chosen.article.clusterId ?? `topic:${chosen.article.topic}`;
    const seen = perCluster.get(key) ?? 0;
    chosen.breakdown.diversity = dampeningFor(seen);
    chosen.score = round(chosen.raw * chosen.breakdown.diversity, 4);
    perCluster.set(key, seen + 1);
    selected.push(chosen);
  }

  return selected.map((entry, i) => ({
    id: entry.article.id,
    rank: i + 1,
    score: entry.score,
    breakdown: {
      interest: entry.breakdown.interest,
      keyword: entry.breakdown.keyword,
      freshness: entry.breakdown.freshness,
      quality: entry.breakdown.quality,
      diversity: entry.breakdown.diversity,
    },
    matchedTerms: entry.matchedTerms,
  }));
}
