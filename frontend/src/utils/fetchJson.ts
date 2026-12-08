// Fehler der API als Fehler behandeln, damit sie nicht wie "keine Daten" aussehen
export async function fetchJson(url: string, signal?: AbortSignal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const json = await response.json();
  if (json?.error || json?.status === "error") throw new Error("Fehlerantwort der API");
  return json;
}
