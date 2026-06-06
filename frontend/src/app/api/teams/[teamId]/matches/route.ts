import { NextResponse } from "next/server";
export async function GET(_: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  try {
    const response = await fetch(`http://127.0.0.1:8000/v2/team/matches?id=${teamId}&page=1`);
    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden der Matches" }, { status: 500 });
  }
}
