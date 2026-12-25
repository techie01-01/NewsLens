import { NextResponse } from "next/server";
import { buildState, runIngest } from "@/lib/pipeline";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

/** POST /api/ingest — pull every enabled feed, re-cluster, re-summarise, re-rank. */
export async function POST() {
  try {
    const outcome = await runIngest();
    const state = await buildState();
    return NextResponse.json({ ok: true, outcome, state });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "ingest failed" },
      { status: 500 },
    );
  }
}
