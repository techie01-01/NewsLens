import { centroid, cosine, round, type Vector } from "./tfidf";

export interface ClusterResult {
  members: number[];
  center: Vector;
  cohesion: number;
  separation: number;
}

/**
 * Agglomerative (bottom-up) clustering with average linkage over cosine distance.
 * Chosen over k-means because we do NOT know the number of news topics up front
 * and because average linkage handles the elongated, unequal-size clusters that
 * real news corpora produce.
 *
 * `threshold` is a cosine *distance* cutoff: clusters keep merging while the
 * average distance between them stays below it.
 */
export function agglomerativeCluster(
  vectors: Vector[],
  options: { threshold?: number; maxClusters?: number } = {},
): ClusterResult[] {
  const threshold = options.threshold ?? 0.84;
  const maxClusters = options.maxClusters ?? 26;
  const n = vectors.length;
  if (n === 0) return [];

  // Pre-compute the pairwise similarity matrix once (O(n^2) memory is fine for a news digest).
  const sim: number[][] = Array.from({ length: n }, () => new Array<number>(n).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const s = cosine(vectors[i], vectors[j]);
      sim[i][j] = s;
      sim[j][i] = s;
    }
  }

  const clusters: number[][] = Array.from({ length: n }, (_, i) => [i]);
  const active = new Set<number>(clusters.map((_, i) => i));

  const averageDistance = (a: number[], b: number[]): number => {
    let total = 0;
    for (const i of a) for (const j of b) total += 1 - sim[i][j];
    return total / (a.length * b.length);
  };

  const closestPair = (): { i: number; j: number; d: number } => {
    let bestI = -1;
    let bestJ = -1;
    let bestD = Infinity;
    const ids = [...active];
    for (let x = 0; x < ids.length; x++) {
      for (let y = x + 1; y < ids.length; y++) {
        const d = averageDistance(clusters[ids[x]], clusters[ids[y]]);
        if (d < bestD) {
          bestD = d;
          bestI = ids[x];
          bestJ = ids[y];
        }
      }
    }
    return { i: bestI, j: bestJ, d: bestD };
  };

  // 1) Merge everything that is genuinely similar.
  for (;;) {
    if (active.size <= 1) break;
    const { i, j, d } = closestPair();
    if (i < 0 || d > threshold) break;
    clusters[i] = [...clusters[i], ...clusters[j]];
    active.delete(j);
  }

  // 2) If the corpus is very fragmented, force-merge the closest pairs until we
  //    respect the maxClusters budget (keeps the topic board readable).
  while (active.size > maxClusters) {
    const { i, j } = closestPair();
    if (i < 0) break;
    clusters[i] = [...clusters[i], ...clusters[j]];
    active.delete(j);
  }

  // Second pass: attach leftover singletons to the nearest sufficiently-similar cluster
  // so the topic board covers the whole corpus instead of drowning in one-article clusters.
  const merged: number[][] = [...active].map((i) => clusters[i]).sort((a, b) => b.length - a.length);
  const big = merged.filter((c) => c.length >= 2);
  const small = merged.filter((c) => c.length < 2);
  const centers = big.map((members) => centroid(members, vectors));

  for (const single of small) {
    const c = centroid(single, vectors);
    let bestIdx = -1;
    let bestSim = 0;
    centers.forEach((center, idx) => {
      const s = cosine(c, center);
      if (s > bestSim) {
        bestSim = s;
        bestIdx = idx;
      }
    });
    if (bestIdx >= 0 && bestSim >= 0.06) {
      big[bestIdx].push(...single);
      centers[bestIdx] = centroid(big[bestIdx], vectors);
    } else {
      big.push(single);
      centers.push(c);
    }
  }

  return big
    .map((members, idx) => {
      const center = centers[idx] ?? centroid(members, vectors);
      const cohesion = intraSimilarity(members, sim);
      return { members, center, cohesion, separation: 0, idx };
    })
    .sort((a, b) => b.members.length - a.members.length)
    .map((c, i, all) => {
      let nearest = 0;
      all.forEach((other, j) => {
        if (i === j) return;
        nearest = Math.max(nearest, cosine(c.center, other.center));
      });
      return {
        members: c.members,
        center: c.center,
        cohesion: round(c.cohesion, 4),
        separation: round(1 - nearest, 4),
      } satisfies ClusterResult;
    });
}

function intraSimilarity(members: number[], sim: number[][]): number {
  if (members.length < 2) return 0;
  let total = 0;
  let pairs = 0;
  for (let a = 0; a < members.length; a++) {
    for (let b = a + 1; b < members.length; b++) {
      total += sim[members[a]][members[b]];
      pairs++;
    }
  }
  return pairs ? total / pairs : 0;
}
