import express, { Request, Response } from "express";
import cors from "cors";
import { Match, Team } from "./types.js";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const app = express();
const PORT = 3000;

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const USERS_FILE = path.join(__dirname, "users.json");

// lokaler Python Server
const PYTHON_API_URL = "http://127.0.0.1:8000";

app.use(cors());
app.use(express.json());

// Nutzer laden
const loadUsers = () => {
  try {
    if (!fs.existsSync(USERS_FILE)) return [];
    const data = fs.readFileSync(USERS_FILE, "utf-8");
    return JSON.parse(data);
  } catch (err) {
    console.error("Fehler beim Laden der Nutzer:", err);
    return [];
  }
};

// Nutzer speichern
const saveUsers = (users: any[]) => {
  try {
    fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
  } catch (err) {
    console.error("Fehler beim Speichern der Nutzer:", err);
  }
};

app.post("/api/auth/login", async (req, res) => {
  const { username, password } = req.body;
  const users = loadUsers();

  const user = users.find((u: any) => u.username === username);

  if (!user) {
    const newUser = { username, password };
    users.push(newUser);
    saveUsers(users);
    return res.json({
      success: true,
      message: "Konto erstellt!",
      user: newUser,
    });
  }

  if (user.password === password) {
    return res.json({ success: true, message: "Login erfolgreich!", user });
  } else {
    return res
      .status(401)
      .json({ success: false, message: "Falsches Passwort!" });
  }
});

type FetchResult<T> = {
  success: boolean;
  data?: T;
  error?: string;
  status?: number;
};

function chunkArray<T>(array: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

const safeFetch = async <T>(url: string) => {
  try {
    const response = await fetch(url);

    if (!response.ok) {
      return { success: false, error: `HTTP ${response.status}` };
    }

    const data = await response.json();
    return { success: true, data };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : "Unknown error",
    };
  }
};

async function fetchInChunks<T>(
  ids: string[],
  fetchFn: (id: string) => Promise<T>,
  chunkSize = 5,
): Promise<T[]> {
  const chunks = chunkArray(ids, chunkSize);
  const results: T[] = [];

  for (const chunk of chunks) {
    console.log(`Verarbeite Chunk (${chunk.length} Requests)`);

    const chunkResults = await Promise.allSettled(
      chunk.map((id) => fetchFn(id)),
    );

    chunkResults.forEach((result) => {
      if (result.status === "fulfilled") {
        results.push(result.value);
      } else {
        console.warn("Request fehlgeschlagen:", result.reason);
      }
    });

    await new Promise((res) => setTimeout(res, 200));
  }

  return results;
}

const regionDictionary: Record<string, string[]> = {
  americas: [
    "7386",
    "188",
    "2359",
    "1034",
    "6961",
    "2406",
    "120",
    "5248",
    "2",
    "2355",
    "11058",
    "427",
  ],
  emea: [
    "397",
    "2593",
    "2059",
    "14419",
    "12694",
    "1001",
    "1184",
    "4915",
    "8877",
    "474",
    "6392",
    "3478",
  ],
  pacific: [
    "278",
    "8185",
    "4050",
    "17",
    "918",
    "624",
    "878",
    "14",
    "6199",
    "5448",
    "11229",
    "11060",
  ],
  china: [
    "1119",
    "12010",
    "1120",
    "11328",
    "13576",
    "12064",
    "14137",
    "12685",
    "731",
    "13790",
    "13581",
    "11981",
  ],
};

const allTeamIds = Object.values(regionDictionary).flat();

// Alle Teams abrufen
app.get("/api/teams", async (req, res) => {
  try {
    console.log("Hole Daten für ALLE Teams...");
    const teams = await fetchInChunks(
      allTeamIds,
      async (id) => {
        const result = await safeFetch<Team>(
          `${PYTHON_API_URL}/v2/team?id=${id}`,
        );

        if (!result.success) {
          throw new Error(result.error);
        }

        return result.data!;
      },
      6,
    );
    res.json({
      data: teams,
      meta: {
        total: allTeamIds.length,
        loaded: teams.length,
      },
    });
    return;
  } catch (error) {
    console.error("Fataler Fehler im /api/teams:", error);

    res.status(500).json({
      error: "Unerwarteter Serverfehler",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
});

// Teams nach Region abrufen
app.get("/api/teams/region/:regionName", (req, res) => {
  const region = req.params.regionName.toLowerCase();

  const teamIds = regionDictionary[region];

  if (!teamIds) {
    return res.status(404).json({ error: "Region nicht gefunden" });
  }

  return res.json({ teamIds });
});

// --- NEUE ROUTE FÜR EVENT-MATCHES ---
app.get("/api/events/:id/matches", async (req: Request, res: Response) => {
  const eventId = req.params.id;
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/v2/events/matches?event_id=${eventId}`,
    );
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Matches:", error);
    res.status(500).json({ error: "Fehler beim Laden der Matches" });
  }
});

const favoriteTeams = new Set<string>();

app.get("/api/teams/:id/favorite", (req: Request, res: Response) => {
  const teamId = req.params.id as string;

  res.json({ isFavorite: favoriteTeams.has(teamId) });
});

app.post("/api/teams/:id/favorite", (req: Request, res: Response) => {
  const teamId = req.params.id as string;

  if (favoriteTeams.has(teamId)) {
    favoriteTeams.delete(teamId);
    res.json({ isFavorite: false, message: "Entfernt" });
  } else {
    favoriteTeams.add(teamId);
    res.json({ isFavorite: true, message: "Hinzugefügt" });
  }
});

// Events abrufen
app.get("/api/events", async (req, res) => {
  try {
    console.log("Hole Match-Daten für Events...");

    const eventIds = [
      "2775", // Pacific
      "2863", // EMEA
      "2860", // Americas
      "2765", // Masters London
      "2766", // Champions 2026 Shanghai
    ];

    const events = await fetchInChunks(
      eventIds,
      async (id) => {
        const result = await safeFetch<Match[]>(
          `${PYTHON_API_URL}/v2/events/matches?event_id=${id}`,
        );

        if (!result.success) {
          throw new Error(result.error);
        }

        return result.data!;
      },
      3,
    );

    res.json({
      data: events,
      meta: {
        total: eventIds.length,
        loaded: events.length,
      },
    });
    return;
  } catch (error) {
    console.error("Fehler im /api/events Endpunkt:", error);
    res.status(500).json({
      error: "Konnte die Event-Matches nicht laden.",
      details: error instanceof Error ? error.message : "Unbekannter Fehler",
    });
  }
});

app.get("/api/search", async (req: Request, res: Response) => {
  const query = ((req.query.q as string) || "").toLowerCase().trim();

  if (!query || query.length < 2) {
    return res.json({ teams: [], events: [] });
  }

  return res.json({ teams: [], events: [] });
});

// Upcoming Matches
app.get("/api/matches/upcoming", async (req: Request, res: Response) => {
  try {
    const response = await fetch("http://127.0.0.1:8000/v2/match?q=upcoming");
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler bei Upcoming Matches:", error);
    res.status(500).json({ error: "Fehler beim Laden der Upcoming Matches" });
  }
});

// Results
app.get("/api/matches/results", async (req: Request, res: Response) => {
  try {
    const response = await fetch("http://127.0.0.1:8000/v2/match?q=results");
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler bei Match Results:", error);
    res.status(500).json({ error: "Fehler beim Laden der Ergebnisse" });
  }
});

// Health-Check-Endpunkt
app.get("/api/health", async (req, res) => {
  try {
    const response = await fetch(`${PYTHON_API_URL}/v2/health`);

    if (!response.ok) {
      throw new Error("Python-API antwortet nicht richtig.");
    }

    const data = await response.json();

    res.json({
      status: "online",
      message: "Node-Proxy und Python-Microservice laufen.",
      pythonApiDetails: data,
    });
  } catch (error) {
    console.error("Health-Check fehlgeschlagen:", error);
    res.status(503).json({
      status: "offline",
      message: "Der Python-Microservice ist nicht erreichbar.",
    });
  }
});

app.get("/api/teams/:id/matches", async (req: Request, res: Response) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/v2/team/matches?id=${req.params.id}&page=1`,
    );
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Team-Matches:", error);
    res.status(500).json({ error: "Fehler beim Laden der Matches" });
  }
});

// Upcoming Matches
app.get("/api/teams/:id/upcoming", async (req: Request, res: Response) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/v1/teams/${req.params.id}/matches`,
    );
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Upcoming Matches:", error);
    res.status(500).json({ error: "Fehler beim Laden der Upcoming Matches" });
  }
});

// Holt die Team-Infos (inkl. Roster/Spieler)
app.get("/api/teams/:id/details", async (req: Request, res: Response) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/v2/team?id=${req.params.id}`,
    );
    const data = await response.json();
    res.json(data);
  } catch (error) {
    res.status(500).json({ error: "Fehler beim Laden der Team-Details" });
  }
});

// Spieler-Suche
app.get("/api/search/players", async (req: Request, res: Response) => {
  try {
    const query = req.query.q;
    if (!query) return res.json({ status: "success", data: [] });

    const response = await fetch(
      `http://127.0.0.1:8000/v2/player?name=${query}`,
    );
    const data = await response.json();
    const players = data.data?.segments || data.segments || [];
    const mappedPlayers = players.map((player: any) => ({
      id: player.id,
      name: player.name || player.alias || "Spieler",
      real_name: player.real_name || "",
      avatar: player.avatar || "",
      country: (player.country || "").toLowerCase(),
    }));

    res.json({ status: "success", data: mappedPlayers });
  } catch (error) {
    console.error("Fehler bei Spieler-Suche:", error);
    res.status(500).json({ error: "Fehler beim Suchen der Spieler" });
  }
});

app.get("/api/players/:id", async (req: Request, res: Response) => {
  try {
    const response = await fetch(
      `http://127.0.0.1:8000/v2/player?id=${req.params.id}`,
    );
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Spieler-Details:", error);
    res.status(500).json({ error: "Fehler beim Laden der Spieler" });
  }
});

app.listen(PORT, () => {
  console.log(`Node-Server läuft auf http://localhost:${PORT}`);
});
