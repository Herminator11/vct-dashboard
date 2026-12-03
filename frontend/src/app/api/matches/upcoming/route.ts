import { NextResponse } from "next/server";
import { PYTHON_API_URL } from "@/lib/upstream";
export async function GET() {
  try {
    const response = await fetch(`${PYTHON_API_URL}/v2/match?q=upcoming`);
    if (!response.ok) {
      return NextResponse.json({ error: `Python Server meldet: ${response.status}` }, { status: response.status });
    }
    const data = await response.json();
    return NextResponse.json(data);
  } catch (error) {
    return NextResponse.json({ error: "Fehler beim Server-Request" }, { status: 500 });
  }
}
