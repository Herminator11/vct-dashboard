import { NextResponse } from "next/server";

export const PYTHON_API_URL = process.env.PYTHON_API_URL || "http://127.0.0.1:8000";

// VLR-IDs sind rein numerisch; alles andere darf nicht in die Upstream-URL
export function isValidId(id: string): boolean {
  return /^[0-9]{1,10}$/.test(id);
}

export function invalidId() {
  return NextResponse.json({ error: "Ungültige ID" }, { status: 400 });
}
