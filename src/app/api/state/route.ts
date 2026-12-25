import { NextResponse } from "next/server";
import { buildState, getState } from "@/lib/pipeline";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** GET /api/state — the full aggregated snapshot the dashboard renders from. */
export async function GET() {
  try {
    const state = await getState();
    return NextResponse.json({ ok: true, state });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "state failed" },
      { status: 500 },
    );
  }
}

/** GET /api/state?light=1 — skip the first-run ingest (used for polling). */
export async function HEAD() {
  const state = await buildState();
  return NextResponse.json({ ok: true, count: state.articles.length });
}
