import { NextResponse } from "next/server";
import { sortEvents, toEvent, type VctEvent } from "@/lib/events";
import { PYTHON_API_URL } from "@/lib/upstream";

async function fetchEvents(query: "upcoming" | "completed"): Promise<unknown[]> {
  const response = await fetch(`${PYTHON_API_URL}/v2/events?q=${query}&page=1`, { cache: "no-store" });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const segments = (await response.json().catch(() => null))?.data?.segments;
  if (!Array.isArray(segments)) throw new Error("unerwartetes Format");
  return segments;
}

export async function GET() {
  try {
    const lists = await Promise.all([fetchEvents("upcoming"), fetchEvents("completed")]);
    const byId = new Map<string, VctEvent>();
    for (const item of lists.flat()) {
      const event = toEvent(item);
      if (event && !byId.has(event.id)) byId.set(event.id, event);
    }
    return NextResponse.json({ events: sortEvents([...byId.values()]) });
  } catch (error) {
    console.error("[events]", error instanceof Error ? error.message : error);
    return NextResponse.json({ error: "Die Events konnten nicht von vlr.gg geladen werden" }, { status: 502 });
  }
}
