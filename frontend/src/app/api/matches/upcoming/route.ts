import { NextResponse } from "next/server";
export async function GET() {
  try {
    const response = await fetch("http://127.0.0.1:8000/v2/match?q=upcoming");
    if (!response.ok) {
      return NextResponse.json({ error: `Python Server meldet: ${response.status}` }, { status: response.status });
    }
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Fehler beim Server-Request" }, { status: 500 });
  }
}
