// In-Memory-Limit für eine einzelne Instanz. Bei mehreren Instanzen: gemeinsamen Store (z.B. Redis) nutzen.
const hits = new Map<string, { count: number; reset: number }>();

function entry(key: string, windowMs: number) {
  const now = Date.now();
  let e = hits.get(key);
  if (!e || e.reset <= now) {
    // Abgelaufene Einträge entfernen, damit die Map nicht unbegrenzt wächst
    for (const [k, v] of hits) if (v.reset <= now) hits.delete(k);
    e = { count: 0, reset: now + windowMs };
    hits.set(key, e);
  }
  return e;
}

// Zählt einen Versuch und meldet, ob das Limit überschritten ist
export function rateLimited(key: string, max: number, windowMs = 60_000): boolean {
  return ++entry(key, windowMs).count > max;
}

export function resetLimit(key: string): void {
  hits.delete(key);
}
