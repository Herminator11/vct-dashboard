import { NextResponse } from "next/server";
import { PYTHON_API_URL, invalidId, isValidId } from "@/lib/upstream";
export async function GET(_: Request, { params }: { params: Promise<{ playerId: string }> }) {
  const { playerId } = await params;
  if (!isValidId(playerId)) return invalidId();
  try {
    const response = await fetch(`${PYTHON_API_URL}/v2/player?id=${playerId}`);
    const data = await response.json();
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Fehler beim Laden des Spielers" }, { status: 500 });
  }
}
