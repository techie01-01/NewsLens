import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { db } from "@/db";
import { articles, interactions } from "@/db/schema";
import { buildState, ensureProfile, runRanking } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

interface FeedbackPayload {
  articleId: number;
  kind: "save" | "unsave" | "dismiss" | "read";
}

/**
 * POST /api/feedback — the implicit learning loop.
 * Saving an article nudges that topic's affinity up, dismissing nudges it down,
 * and the next ranking run reflects the change.
 */
export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as FeedbackPayload;
    const profileId = await ensureProfile();
    const articleId = Number(payload.articleId);
    if (!Number.isFinite(articleId)) {
      return NextResponse.json({ ok: false, error: "articleId required" }, { status: 400 });
    }

    const [article] = await db.select().from(articles).where(eq(articles.id, articleId)).limit(1);
    if (!article) {
      return NextResponse.json({ ok: false, error: "article not found" }, { status: 404 });
    }

    if (payload.kind === "unsave") {
      await db
        .delete(interactions)
        .where(and(eq(interactions.profileId, profileId), eq(interactions.articleId, articleId), eq(interactions.kind, "save")));
    } else {
      const existing = await db
        .select()
        .from(interactions)
        .where(
          and(
            eq(interactions.profileId, profileId),
            eq(interactions.articleId, articleId),
            eq(interactions.kind, payload.kind),
          ),
        )
        .limit(1);
      if (existing.length === 0) {
        await db.insert(interactions).values({
          profileId,
          articleId,
          kind: payload.kind,
          weightDelta: payload.kind === "save" ? 0.03 : payload.kind === "dismiss" ? -0.03 : 0,
        });
      }
    }

    if (payload.kind === "read") {
      await db.update(articles).set({ read: true }).where(eq(articles.id, articleId));
    }

    await runRanking(profileId, null);
    const state = await buildState();
    return NextResponse.json({ ok: true, state });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "bad payload" },
      { status: 400 },
    );
  }
}
