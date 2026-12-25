import { NextResponse } from "next/server";
import { semanticSearch } from "@/lib/pipeline";

export const dynamic = "force-dynamic";

/** POST /api/search { q } — semantic (vector) search across the corpus, no keywords required. */
export async function POST(request: Request) {
  try {
    const { q } = (await request.json()) as { q?: string };
    if (!q || !q.trim()) return NextResponse.json({ ok: true, results: [] });
    const results = await semanticSearch(q, 8);
    return NextResponse.json({ ok: true, query: q, results });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "search failed" },
      { status: 400 },
    );
  }
}
