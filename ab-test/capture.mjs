// Screenshots für den A/B-Vergleich. A auf :3201, B auf :3202.
// Alle /api/*-Antworten und die Uhrzeit sind fest, externe Anfragen sind gesperrt.
// Aufruf aus dem Projektordner: node ab-test/capture.mjs
import { createRequire } from "node:module";
import { mkdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const { chromium } = createRequire(new URL("../frontend/package.json", import.meta.url))("playwright");
const OUT = join(dirname(fileURLToPath(import.meta.url)), "screenshots");
const SERVERS = { a: "http://127.0.0.1:3201", b: "http://127.0.0.1:3202" };
const NOW = new Date("2026-12-03T10:00:00Z");

const segments = (list) => ({ status: "success", data: { status: 200, segments: list } });
const upcoming = [["Fnatic", "Team Liquid"], ["Paper Rex", "T1"], ["Evil Geniuses", "Shopify Rebellion Black"]].map(([team1, team2], i) => ({
  match_id: `u${i}`, team1, team2, time_until_match: `${i + 2}h 15m from now`, unix_timestamp: `2026-12-03 ${12 + i}:15:00`, match_event: "Testturnier",
}));
const results = [["MIBR", "NRG", "2", "1"], ["Natus Vincere", "Gentle Mates", "0", "2"], ["ZETA DIVISION", "DetonatioN FocusMe", "2", "0"]].map(([team1, team2, score1, score2], i) => ({
  match_id: `r${i}`, team1, team2, score1, score2, time_completed: `${i + 1}h 5m ago`, tournament_name: "Testturnier",
}));
const eventMatches = [["FNATIC", "Team Liquid", "2", "1"], ["Team Vitality", "Karmine Corp", "0", "2"], ["Team Heretics", "BBL Esports", "2", "0"]].map(([n1, n2, s1, s2], i) => ({
  match_id: `e${i}`, date: i < 2 ? "Mon, May 18, 2026" : "Tue, May 19, 2026", status: "Completed", team1: { name: n1, score: s1 }, team2: { name: n2, score: s2 },
}));
const roster = ["Alpha", "Bravo", "Charlie", "Delta", "Echo"].map((alias, i) => ({ id: String(100 + i), alias, real_name: `Testperson ${alias}`, avatar: "", country: "", is_captain: i === 0, role: "", is_staff: false }));
roster.push({ id: "200", alias: "Foxtrot", real_name: "Testperson Foxtrot", avatar: "", country: "", is_captain: false, role: "head coach", is_staff: true });
const team = segments([{ id: "120", name: "100 Thieves", logo: "/logos/teams/100t.png", roster }]);
const teamMatches = segments(["T1", "NRG", "LOUD", "Fnatic"].map((opponent, i) => ({
  match_id: `t${i}`, date: `2026/11/${20 - i * 3} 4:00 pm`, team1: { name: "100 Thieves" }, team2: { name: opponent }, score: i % 2 ? "0:2" : "2:1", result: i % 2 ? "loss" : "win",
})));
const player = segments([{
  id: "100", name: "Alpha", real_name: "Testperson Alpha", avatar: "", country: "",
  current_team: { name: "100 Thieves", logo: "", joined: "joined in November 2025" },
  past_teams: [{ name: "Testteam", dates: "January 2025 – November 2025", logo: "" }],
  agent_stats: [
    { agent: "jett", rounds: "200", kills: "180", deaths: "140", acs: "231.4", adr: "150.2", kast: "72%", kd: "1.29", usage_count: "10", usage_pct: "63%" },
    { agent: "omen", rounds: "120", kills: "90", deaths: "85", acs: "198.0", adr: "130.5", kast: "70%", kd: "1.06", usage_count: "6", usage_pct: "37%" },
  ],
}]);

function respond(route, mode) {
  const { pathname } = new URL(route.request().url());
  const send = (body, status = 200) => route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
  if (mode === "error") return send({ error: "Testfehler" }, 502);
  if (mode === "empty") return send(segments([]));
  if (pathname.endsWith("/matches/upcoming")) return send(segments(upcoming));
  if (pathname.endsWith("/matches/results")) return send(segments(results));
  if (pathname.startsWith("/api/events/")) return send(segments(eventMatches));
  if (pathname.endsWith("/favorite")) return send({ isFavorite: /\/(120|2593|474)\//.test(pathname) });
  if (pathname.endsWith("/details")) return send(team);
  if (pathname.startsWith("/api/teams/")) return send(teamMatches);
  if (pathname.startsWith("/api/players/")) return send(player);
  return send({ success: false, message: "Testantwort" });
}

const PAGES = [
  { id: "home", path: "/" }, { id: "teams", path: "/teams" }, { id: "team", path: "/teams/120" },
  { id: "events", path: "/events" }, { id: "event", path: "/events/2863" }, { id: "player", path: "/players/100" },
  { id: "favorites-out", path: "/favorites" }, { id: "favorites-in", path: "/favorites", loggedIn: true },
  { id: "login", path: "/", action: (page, v) => page.getByRole("button", { name: v === "a" ? "Sign in" : "Anmelden" }).click() },
  { id: "search", path: "/", action: async (page, v, width) => {
    // A hat unter 1024 px keine Suche: dort bleibt die Seite wie sie ist
    if (v === "b") { await page.getByRole("button", { name: "Suchen" }).click(); await page.getByRole("combobox").fill("te"); }
    else if (width >= 1024) await page.locator('input[placeholder^="Teams oder"]').fill("te");
  } },
  { id: "home-error", path: "/", mode: "error", wait: 9000 },
  { id: "home-empty", path: "/", mode: "empty" },
];

const browser = await chromium.launch();
for (const [variant, base] of Object.entries(SERVERS)) {
  mkdirSync(join(OUT, variant), { recursive: true });
  for (const width of [375, 1440]) for (const theme of ["light", "dark"]) for (const spec of PAGES) {
    const context = await browser.newContext({ viewport: { width, height: width < 500 ? 812 : 900 }, locale: "de-DE", timezoneId: "Europe/Berlin", reducedMotion: "reduce" });
    await context.addInitScript(([t, loggedIn]) => {
      localStorage.setItem("theme", t);
      if (loggedIn) { localStorage.setItem("authToken", "testtoken"); localStorage.setItem("userName", "testkonto"); }
    }, [theme, !!spec.loggedIn]);
    await context.route("**/*", (route) => {
      const url = new URL(route.request().url());
      if (url.hostname !== "127.0.0.1") return route.abort();
      return url.pathname.startsWith("/api/") ? respond(route, spec.mode) : route.continue();
    });
    const page = await context.newPage();
    await page.clock.setFixedTime(NOW);
    await page.goto(base + spec.path, { waitUntil: "networkidle" });
    await page.waitForTimeout(spec.wait ?? 800);
    if (spec.action) { await spec.action(page, variant, width); await page.waitForTimeout(500); }
    const modal = spec.id === "login" || spec.id === "search";
    await page.screenshot({ path: join(OUT, variant, `${spec.id}-${width}-${theme}.png`), fullPage: !modal, animations: "disabled" });
    await context.close();
  }
  console.log("fertig:", variant);
}
await browser.close();
