import { NextResponse } from "next/server";
export async function GET(_: Request, { params }: { params: Promise<{ eventId: string }> }) {
  const { eventId } = await params;
  try {
    const response = await fetch(`http://127.0.0.1:8000/v2/events/matches?event_id=${eventId}`);
    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden der Event-Matches" }, { status: 500 });
  }
}
