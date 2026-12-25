import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { profiles } from "@/db/schema";
import { buildState, ensureProfile, runRanking } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

interface ProfilePayload {
  interests?: Record<string, number>;
  keywordBoosts?: string[];
  rankingWeights?: { relevance: number; freshness: number; quality: number; diversity: number };
  name?: string;
  blurb?: string;
}

function clamp01(value: unknown, fallback: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(1, Math.max(0, n));
}

/** POST /api/profile — edit the sample reader profile and immediately re-rank the feed. */
export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as ProfilePayload;
    const profileId = await ensureProfile();
    const [current] = await db.select().from(profiles).where(eq(profiles.id, profileId)).limit(1);
    if (!current) return NextResponse.json({ ok: false, error: "profile missing" }, { status: 404 });

    const interests = { ...current.interests };
    if (payload.interests) {
      for (const [topic, value] of Object.entries(payload.interests)) {
        interests[topic] = clamp01(value, interests[topic] ?? 0.3);
      }
    }

    const keywordBoosts = Array.isArray(payload.keywordBoosts)
      ? payload.keywordBoosts
          .map((k) => String(k).trim())
          .filter(Boolean)
          .slice(0, 12)
      : current.keywordBoosts;

    const rankingWeights = {
      relevance: clamp01(payload.rankingWeights?.relevance ?? current.rankingWeights.relevance, 0.55),
      freshness: clamp01(payload.rankingWeights?.freshness ?? current.rankingWeights.freshness, 0.2),
      quality: clamp01(payload.rankingWeights?.quality ?? current.rankingWeights.quality, 0.15),
      diversity: clamp01(payload.rankingWeights?.diversity ?? current.rankingWeights.diversity, 0.1),
    };
    const total =
      rankingWeights.relevance + rankingWeights.freshness + rankingWeights.quality + rankingWeights.diversity || 1;
    rankingWeights.relevance = Number((rankingWeights.relevance / total).toFixed(3));
    rankingWeights.freshness = Number((rankingWeights.freshness / total).toFixed(3));
    rankingWeights.quality = Number((rankingWeights.quality / total).toFixed(3));
    rankingWeights.diversity = Number((rankingWeights.diversity / total).toFixed(3));

    await db
      .update(profiles)
      .set({
        interests,
        keywordBoosts,
        rankingWeights,
        name: payload.name?.trim() || current.name,
        blurb: payload.blurb?.trim() || current.blurb,
      })
      .where(eq(profiles.id, profileId));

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
