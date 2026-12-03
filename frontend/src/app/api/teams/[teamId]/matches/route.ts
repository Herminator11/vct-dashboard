import { NextResponse } from "next/server";
import { PYTHON_API_URL, invalidId, isValidId } from "@/lib/upstream";
export async function GET(_: Request, { params }: { params: Promise<{ teamId: string }> }) {
  const { teamId } = await params;
  if (!isValidId(teamId)) return invalidId();
  try {
    const response = await fetch(`${PYTHON_API_URL}/v2/team/matches?id=${teamId}&page=1`);
    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden der Matches" }, { status: 500 });
  }
}
