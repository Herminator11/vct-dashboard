import { NextResponse } from "next/server";

export async function GET(
  request: Request,
  { params }: { params: { playerId: string } }
) {
  try {
    const response = await fetch(
      `http://127.0.0.1:3001/v2/player?id=${params.playerId}`
    );
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Fehler beim Laden des Spielers" }, { status: 500 });
  }
}