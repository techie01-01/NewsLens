/**
 * scripts/rebuild-corpus.ts
 * ------------------------------------------------------------------
 * Command-line entry point for the whole pipeline. Useful while developing
 * and handy during a demo if you want to refresh the corpus without the UI.
 *
 *   npx tsx --env-file=.env scripts/rebuild-corpus.ts
 */
import { runIngest, buildState } from "../src/lib/pipeline";
import { pool } from "../src/db";

async function main() {
  console.log("▸ fetching feeds + running NLP pipeline ...");
  const outcome = await runIngest();
  const state = await buildState();

  console.log("  run:", outcome);
  console.log("  corpus:", state.articles.length, "articles");
  console.log("  vocabulary:", state.run?.vocabularySize);
  console.log("  clusters:", state.clusters.length);
  console.log("");
  console.log("  topic clusters");
  for (const cluster of state.clusters.slice(0, 12)) {
    console.log(
      `   - ${cluster.label.padEnd(34).slice(0, 34)} n=${String(cluster.size).padStart(3)} cohesion=${cluster.cohesion.toFixed(3)} terms=[${cluster.keywords
        .slice(0, 6)
        .map((k) => k.term)
        .join(", ")}]`,
    );
  }
  console.log("");
  console.log("  top 10 personalised recommendations");
  for (const rec of state.recommendations.slice(0, 10)) {
    console.log(
      `   ${String(rec.rank).padStart(2)}. [${rec.score.toFixed(3)}] ${rec.article.title.slice(0, 78)} (${rec.article.topic})`,
    );
  }
  console.log("");
  console.log("  sample summary:");
  const sample = state.recommendations[0]?.article;
  if (sample) console.log(`   ${sample.summary.slice(0, 400)}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
