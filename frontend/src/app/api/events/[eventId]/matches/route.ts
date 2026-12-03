import { NextResponse } from "next/server";
import { PYTHON_API_URL, invalidId, isValidId } from "@/lib/upstream";
export async function GET(_: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  if (!isValidId(eventId)) return invalidId();
  try {
    const response = await fetch(`${PYTHON_API_URL}/v2/events/matches?event_id=${eventId}`);
    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden der Event-Matches" }, { status: 500 });
  }
}
