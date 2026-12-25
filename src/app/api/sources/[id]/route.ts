import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { sources } from "@/db/schema";

export const dynamic = "force-dynamic";

/** PATCH /api/sources/:id { enabled } — include or exclude a feed from the next ingest. */
export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    const sourceId = Number(id);
    const payload = (await request.json()) as { enabled?: boolean };
    if (!Number.isFinite(sourceId)) {
      return NextResponse.json({ ok: false, error: "invalid id" }, { status: 400 });
    }
    const [updated] = await db
      .update(sources)
      .set({ enabled: payload.enabled !== false })
      .where(eq(sources.id, sourceId))
      .returning();
    if (!updated) return NextResponse.json({ ok: false, error: "not found" }, { status: 404 });
    return NextResponse.json({ ok: true, source: updated });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: error instanceof Error ? error.message : "failed" },
      { status: 400 },
    );
  }
}
