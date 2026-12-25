import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, clusters, sources } from "@/db/schema";
import { similarTo } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

/** GET /api/articles/:id — full record plus cosine-similar coverage from other outlets. */
export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const articleId = Number(id);
    if (!Number.isFinite(articleId)) {
      return NextResponse.json({ ok: false, error: "invalid id" }, { status: 400 });
    }

    const [article] = await db.select().from(articles).where(eq(articles.id, articleId)).limit(1);
    if (!article) {
      return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
    }

    const [source] = article.sourceId
      ? await db.select().from(sources).where(eq(sources.id, article.sourceId)).limit(1)
      : [];
    const [cluster] = article.clusterId
      ? await db.select().from(clusters).where(eq(clusters.id, article.clusterId)).limit(1)
      : [];

    const similar = await similarTo(articleId, 6);
    const siblings = article.clusterId
      ? await db
          .select({ id: articles.id, title: articles.title })
          .from(articles)
          .where(eq(articles.clusterId, article.clusterId))
      : [];

    return NextResponse.json({
      ok: true,
      article,
      source,
      cluster,
      similar,
      siblings: siblings.filter((s) => s.id !== articleId),
    });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "failed" },
      { status: 500 },
    );
  }
}
