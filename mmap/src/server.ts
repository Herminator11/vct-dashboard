import express, { Request, Response } from "express";
import cors from "cors";
import { Match, Team } from "./types.js";

const app = express();
const PORT = 3000;

// lokaler Python Server
const PYTHON_API_URL = "http://127.0.0.1:8000";

app.use(cors());
app.use(express.json());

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
      error: err instanceof Error ? err.message : "Unknown error"
    };
  }
};

async function fetchInChunks<T>(
  ids: string[],
  fetchFn: (id: string) => Promise<T>,
  chunkSize = 5
): Promise<T[]> {

  const chunks = chunkArray(ids, chunkSize);
  const results: T[] = [];

  for (const chunk of chunks) {
    console.log(`Verarbeite Chunk (${chunk.length} Requests)`);

    const chunkResults = await Promise.allSettled(
      chunk.map(id => fetchFn(id))
    );

    chunkResults.forEach((result) => {
      if (result.status === "fulfilled") {
        results.push(result.value);
      } else {
        console.warn("Request fehlgeschlagen:", result.reason);
      }
    });

    await new Promise(res => setTimeout(res, 200));
  }

  return results;
}

// Alle Teams (Americas, EMEA, Pacific) abrufen
app.get("/api/teams", async (req, res) => {
  try {
    console.log("Hole Daten für ALLE Teams...");

    const allTeamIds = [
      "7386", "188", "2359", "1034", "6961", "2406", "120", "5248", "2", "2355", "11058", "427",
      "397", "2593", "2059", "14419", "12694", "1001", "1184", "4915", "8877", "474", "6392", "3478",
      "278", "8185", "4050", "17", "918", "624", "878", "14", "6199", "5448", "11229", "11060"
    ];

    const teams = await fetchInChunks(
  allTeamIds,
  async (id) => {
    const result = await safeFetch<Team>(
      `${PYTHON_API_URL}/v2/team?id=${id}`
    );

    if (!result.success) {
      throw new Error(result.error);
    }

    return result.data!;
  },
  6
);
res.json({
  data: teams,
  meta: {
    total: allTeamIds.length,
    loaded: teams.length
  }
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
app.get("/api/teams/:region", async (req, res) => {
  try {
    const requestedRegion = req.params.region.toLowerCase();
    console.log(`Hole Daten für ${requestedRegion} Teams...`);

    const regionDictionary: Record<string, string[]> = {
      americas: [
      "7386", "188", "2359", "1034", "6961", "2406", "120", "5248", "2", "2355", "11058", "427",
      ],
      emea: [
      "397", "2593", "2059", "14419", "12694", "1001", "1184", "4915", "8877", "474", "6392", "3478",
      ],
      pacific: [
      "278", "8185", "4050", "17", "918", "624", "878", "14", "6199", "5448", "11229", "11060",
      ],
      china: [
      "112", "628", "120", "647", "11997", "486", "415", "13908", "13885", "537",
      ],
    };

    const teamIds = regionDictionary[requestedRegion];

const teams = await fetchInChunks(
  teamIds,
  async (id) => {
    const result = await safeFetch<Team>(
      `${PYTHON_API_URL}/v2/team?id=${id}`
    );

    if (!result.success) {
      throw new Error(result.error);
    }

    return result.data!;
  },
  6
);

res.json({
  data: teams,
  meta: {
    total: teamIds.length,
    loaded: teams.length
  }
});
return;

  } catch (error) {
    console.error(`Fehler im /api/teams/${req.params.region} Endpunkt:`, error);
    res.status(500).json({
      error: "Konnte die Teams nicht laden.",
      details: error instanceof Error ? error.message : "Unbekannter Fehler",
    });
  }
});

// --- NEUE ROUTE FÜR EVENT-MATCHES ---
app.get("/api/events/:id/matches", async (req: Request, res: Response) => {
  const eventId = req.params.id;
  try {
    const response = await fetch(`http://127.0.0.1:8000/v2/events/matches?event_id=${eventId}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Matches:", error);
    res.status(500).json({ error: "Fehler beim Laden der Matches" });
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
      `${PYTHON_API_URL}/v2/events/matches?event_id=${id}`
    );

    if (!result.success) {
      throw new Error(result.error);
    }

    return result.data!;
  },
  3
);

res.json({
  data: events,
  meta: {
    total: eventIds.length,
    loaded: events.length
  }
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
  const query = (req.query.q as string || "").toLowerCase().trim();
  
  if (!query || query.length < 2) {
    return res.json({ teams: [], events: [] });
  }

  try {
    // 1. Lokale "Datenbank"
    const localTeams = [
      { id: "6961", name: "Fnatic", tag: "FNC" },
      { id: "2", name: "Sentinels", tag: "SEN" },
      { id: "8877", name: "Karmine Corp", tag: "KC" },
      { id: "1001", name: "Team Vitality", tag: "VIT" },
      { id: "1184", name: "Eternal Fire", tag: "EF" },
      { id: "397", name: "BBL Esports", tag: "BBL" },
      { id: "1184", name: "FUT Esports", tag: "FUT" },
      { id: "1000", name: "Team Heretics", tag: "TH" },
      { id: "474", name: "Team Liquid", tag: "TL" },
      { id: "4210", name: "Natus Vincere", tag: "NAVI" },
      { id: "11058", name: "Gentle Mates", tag: "M8" },
      { id: "11861", name: "GIANTX", tag: "GX" },
      { id: "1100", name: "G2 Esports", tag: "G2" },
      { id: "120", name: "100 Thieves", tag: "100T" },
      { id: "188", name: "Cloud9", tag: "C9" },
      { id: "2359", name: "Leviatán", tag: "LEV" },
      { id: "6961", name: "LOUD", tag: "LOUD" },
      { id: "1034", name: "NRG", tag: "NRG" },
      { id: "318", name: "Evil Geniuses", tag: "EG" },
      { id: "2359", name: "KRÜ Esports", tag: "KRÜ" },
      { id: "7386", name: "MIBR", tag: "MIBR" },
      { id: "624", name: "Paper Rex", tag: "PRX" },
      { id: "8185", name: "DRX", tag: "DRX" },
      { id: "17", name: "Gen.G", tag: "GEN" },
      { id: "14", name: "T1", tag: "T1" }
    ];

    const matchedTeams = localTeams.filter(t => 
      t.name.toLowerCase().includes(query) || 
      t.tag.toLowerCase().includes(query)
    ).slice(0, 5);

    // 2. Events
    const backendEvents = [
      { id: "2863", name: "EMEA Stage 1", region: "EMEA", logo: "/logos/emea.png" },
      { id: "2860", name: "Americas Stage 1", region: "Americas", logo: "/logos/americas.png" },
      { id: "2775", name: "Pacific Stage 1", region: "Pacific", logo: "/logos/pacific.png" },
      { id: "2864", name: "China Stage 1", region: "China", logo: "/logos/china.png" },
      { id: "2765", name: "Masters London", region: "International", logo: "/logos/masters.png" },
      { id: "2766", name: "Champions Shanghai", region: "International", logo: "/logos/champions.png" },
    ];
    
    const matchedEvents = backendEvents.filter(e => 
      e.name.toLowerCase().includes(query) || 
      e.region.toLowerCase().includes(query)
    ).slice(0, 3);

    res.json({ teams: matchedTeams, events: matchedEvents });
  } catch (error) {
    console.error("Fehler bei der Suche:", error);
    res.status(500).json({ error: "Interner Serverfehler bei der Suche" });
  }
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

// Ergebnisse abrufen
// server.ts

app.get("/api/teams/:id/matches", async (req: Request, res: Response) => {
  try {
    const response = await fetch(`http://127.0.0.1:8000/v2/team/matches?id=${req.params.id}&page=1`);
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
    const response = await fetch(`http://127.0.0.1:8000/v1/teams/${req.params.id}/matches`); 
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
    // Info: Manchmal heißt der Parameter bei VLR "id", manchmal "team_id".
    // Falls es nicht klappt, ändern wir hier ?id= in ?team_id=
    const response = await fetch(`http://127.0.0.1:8000/v2/team?id=${req.params.id}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Team-Details:", error);
    res.status(500).json({ error: "Fehler beim Laden der Team-Details" });
  }
});

// Spieler-Suche
app.get("/api/search/players", async (req: Request, res: Response) => {
  try {
    const query = req.query.q;
    if (!query) return res.json({ status: "success", data: [] });

    const response = await fetch(`http://127.0.0.1:8000/v2/player?name=${query}`); 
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

// Holt die Matches für genau dieses eine Team
app.get("/api/teams/:id/matches", async (req: Request, res: Response) => {
  try {
    const response = await fetch(`http://127.0.0.1:8000/v2/team/matches?id=${req.params.id}`);
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Team-Matches:", error);
    res.status(500).json({ error: "Fehler beim Laden der Team-Matches" });
  }
});

app.get("/api/players/:id", async (req: Request, res: Response) => {
  try {
    const response = await fetch(`http://127.0.0.1:8000/v2/player?id=${req.params.id}`); 
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Spieler-Details:", error);
    res.status(500).json({ error: "Fehler beim Laden der Spieler" });
  }
});

// Login-Endpunkt
app.post("/api/login", (req: Request, res: Response) => {
  const { name } = req.body;
  
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    return res.status(400).json({ error: "Name erforderlich" });
  }
  
  const userName = name.trim();
  console.log(`Login für: ${userName}`);
  
  res.json({ 
    status: "ok", 
    name: userName 
  });
});

// Error-Handling für ungültige Routen
app.get("/api/teams/:id/matches", async (req: Request, res: Response) => {
  try {
    const response = await fetch(`http://127.0.0.1:8000/v2/team/matches?id=${req.params.id}&page=1`); 
    if (!response.ok) {
      return res.status(response.status).json({ error: "Team nicht gefunden oder ungültige ID" });
    }
    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error("Fehler beim Holen der Team-Matches:", error);
    res.status(500).json({ error: "Fehler beim Laden der Matches" });
  }
});

app.listen(PORT, () => {
  console.log(`Node-Server läuft auf http://localhost:${PORT}`);
});
