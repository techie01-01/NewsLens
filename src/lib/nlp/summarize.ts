import { splitSentences, tokenize } from "./tokenize";
import { cosine, round, type TfidfModel, type Vector } from "./tfidf";

export interface SummaryResult {
  summary: string;
  sentences: string[];
  coverage: number;
}

/**
 * Extractive summarisation (lead-3 + TF-IDF sentence scoring).
 *
 * Every sentence is scored on four signals:
 *   1. salience   – summed TF-IDF weight of its terms (normalised by length)
 *   2. titleMatch – overlap with the headline, which is the editor's own summary
 *   3. position   – news copy is inverted-pyramid, early sentences carry more
 *   4. shape      – penalise fragments and rambling run-ons
 *
 * The top sentences are then returned in ORIGINAL order so the summary still reads
 * like prose. This is the same family of technique as TextRank/LSA-lite but with no
 * external model, which keeps the prototype fully explainable.
 */
export function summarize(
  title: string,
  body: string,
  model: TfidfModel,
  docIndex: number,
): SummaryResult {
  const docVector: Vector = model.vectors[docIndex] ?? new Map();
  const sentences = splitSentences(body).filter((s) => s.split(/\s+/).length >= 4);

  if (sentences.length === 0) {
    const fallback = body.trim();
    return {
      summary: fallback.length > 320 ? `${fallback.slice(0, 317).trimEnd()}...` : fallback,
      sentences: fallback ? [fallback] : [],
      coverage: 0,
    };
  }

  const titleTokens = new Set(tokenize(title));
  const scored = sentences.map((sentence, position) => {
    const tokens = tokenize(sentence);
    if (tokens.length === 0) return { sentence, position, score: 0 };

    let salience = 0;
    let matchedTitle = 0;
    for (const token of tokens) {
      salience += docVector.get(token) ?? 0;
      if (titleTokens.has(token)) matchedTitle++;
    }
    salience = salience / Math.sqrt(tokens.length);

    const titleScore = matchedTitle / Math.max(3, titleTokens.size);
    const positionScore = Math.exp(-position / 3.2);
    const words = sentence.split(/\s+/).length;
    const shapeScore = words < 8 ? 0.35 : words > 46 ? 0.6 : 1;

    const score =
      (0.46 * salience + 0.22 * titleScore + 0.22 * positionScore + 0.1 * shapeScore) * shapeScore;

    return { sentence, position, score: round(score, 5) };
  });

  const wanted = sentences.length <= 3 ? Math.min(2, sentences.length) : 3;
  const picked = [...scored]
    .sort((a, b) => b.score - a.score)
    .slice(0, wanted)
    .sort((a, b) => a.position - b.position)
    .map((s) => s.sentence);

  const summary = picked.join(" ");
  const coverage = round(
    picked.reduce((acc, s) => acc + s.split(/\s+/).length, 0) /
      Math.max(1, body.split(/\s+/).length),
    3,
  );

  return { summary, sentences: picked, coverage };
}

/** Find the most semantically similar articles to a given document. */
export function similarArticles(
  docIndex: number,
  model: TfidfModel,
  limit = 5,
  exclude: number[] = [],
): { index: number; score: number }[] {
  const target = model.vectors[docIndex];
  if (!target) return [];
  const blocked = new Set([docIndex, ...exclude]);
  return model.vectors
    .map((vec, index) => ({ index, score: round(cosine(target, vec), 4) }))
    .filter((entry) => !blocked.has(entry.index) && entry.score > 0.02)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);
}
