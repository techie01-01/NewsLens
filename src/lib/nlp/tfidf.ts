import { tokenize } from "./tokenize";

export type Vector = Map<string, number>;

export interface TfidfModel {
  vocabulary: string[];
  idf: Map<string, number>;
  vectors: Vector[];
  docCount: number;
  tokensPerDoc: string[][];
}

export interface Keyword {
  term: string;
  score: number;
}

/**
 * Build a TF-IDF model over a corpus of documents.
 *  - term frequency is log-scaled so long articles don't dominate
 *  - terms appearing in < 2 docs or > 60% of docs are dropped (noise / boilerplate)
 *  - vectors are L2 normalised so dot product == cosine similarity
 */
export function buildTfidf(docs: string[]): TfidfModel {
  const tokensPerDoc = docs.map((d) => tokenize(d));
  const n = tokensPerDoc.length;
  const df = new Map<string, number>();

  for (const tokens of tokensPerDoc) {
    for (const term of new Set(tokens)) df.set(term, (df.get(term) ?? 0) + 1);
  }

  const vocabulary: string[] = [];
  const idf = new Map<string, number>();
  for (const [term, freq] of df) {
    if (freq < 2 || freq > Math.max(2, Math.floor(n * 0.6))) continue;
    vocabulary.push(term);
    idf.set(term, Math.log((1 + n) / (1 + freq)) + 1);
  }
  vocabulary.sort();

  const vectors: Vector[] = tokensPerDoc.map((tokens) => {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
    const vec: Vector = new Map();
    let norm = 0;
    for (const [term, count] of tf) {
      const w = idf.get(term);
      if (w === undefined) continue;
      const value = (1 + Math.log(count)) * w;
      vec.set(term, value);
      norm += value * value;
    }
    norm = Math.sqrt(norm) || 1;
    for (const [term, value] of vec) vec.set(term, value / norm);
    return vec;
  });

  return { vocabulary, idf, vectors, docCount: n, tokensPerDoc };
}

export function cosine(a: Vector, b: Vector): number {
  if (a.size === 0 || b.size === 0) return 0;
  const [small, large] = a.size < b.size ? [a, b] : [b, a];
  let dot = 0;
  for (const [term, value] of small) {
    const other = large.get(term);
    if (other) dot += value * other;
  }
  return dot;
}

export function topKeywords(vec: Vector, limit = 8): Keyword[] {
  return [...vec.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([term, score]) => ({ term, score: round(score, 4) }));
}

/** Centroid of a set of L2-normalised vectors, re-normalised. */
export function centroid(indices: number[], vectors: Vector[]): Vector {
  const out: Vector = new Map();
  for (const i of indices) {
    for (const [term, value] of vectors[i]) out.set(term, (out.get(term) ?? 0) + value);
  }
  let norm = 0;
  for (const v of out.values()) norm += v * v;
  norm = Math.sqrt(norm) || 1;
  for (const [term, value] of out) out.set(term, value / norm);
  return out;
}

/** Vectorise an arbitrary query against an existing model (used by semantic search). */
export function vectorizeQuery(query: string, model: TfidfModel): Vector {
  const tokens = tokenize(query);
  const tf = new Map<string, number>();
  for (const t of tokens) tf.set(t, (tf.get(t) ?? 0) + 1);
  const vec: Vector = new Map();
  let norm = 0;
  for (const [term, count] of tf) {
    const w = model.idf.get(term);
    if (w === undefined) continue;
    const value = (1 + Math.log(count)) * w;
    vec.set(term, value);
    norm += value * value;
  }
  norm = Math.sqrt(norm) || 1;
  for (const [term, value] of vec) vec.set(term, value / norm);
  return vec;
}

export function round(value: number, digits = 4): number {
  const f = 10 ** digits;
  return Math.round(value * f) / f;
}
