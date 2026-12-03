import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const response = await fetch("http://127.0.0.1:8000/v2/health", { cache: "no-store" });
    if (!response.ok) throw new Error("Python-API antwortet nicht richtig.");
    const data = await response.json();
    return NextResponse.json({
      status: "online",
      message: "Next.js-Server und Python-Microservice laufen.",
      pythonApiDetails: data,
    });
  } catch (error) {
    console.error("Health-Check fehlgeschlagen:", error);
    return NextResponse.json(
      { status: "offline", message: "Der Python-Microservice ist nicht erreichbar." },
      { status: 503 },
    );
  }
}
