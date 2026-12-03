"use client";
import { useParams, useRouter } from "next/navigation";
import { ArrowLeftIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAgentImagePath } from "../utils/agentImage";
import { usePlayerDetails } from "../hooks/usePlayerDetails";
import { BlockSkeleton, EmptyState, ErrorState } from "../components/States";
import { TeamLogo } from "../components/TeamLogo";
import { translatePeriod } from "../utils/format";

export function PlayerDetailView() {
  const { playerId } = useParams<{ playerId?: string }>();
  const { player, isLoadingPlayer, isError, refetch } = usePlayerDetails(playerId || null);
  const router = useRouter();

  // Verlauf statt fester Adresse: man kommt von verschiedenen Teams
  const back = (
    <Button variant="ghost" className="mb-4 text-muted-foreground" onClick={() => router.back()}>
      <ArrowLeftIcon /> Zurück
    </Button>
  );

  if (isLoadingPlayer) return <>{back}<div className="space-y-6"><BlockSkeleton className="h-28" /><BlockSkeleton className="h-64" /></div></>;
  if (isError || !player) return <>{back}<ErrorState message="Der Spieler konnte nicht geladen werden." onRetry={() => refetch()} /></>;

  const alias = player.name || "Unbekannt";
  const countryCode = (player.country || "").toLowerCase();
  const avatar = player.avatar && !player.avatar.includes("vlr.gg") ? player.avatar : "/sil.png";
  const currentTeam = player.current_team || null;
  const pastTeams: any[] = player.past_teams || [];
  const agentStats: any[] = player.agent_stats || [];

  let kills = 0, deaths = 0, combat = 0, damage = 0, kast = 0, rounds = 0;
  agentStats.forEach((stat) => {
    const r = parseFloat(stat.rounds) || 0;
    rounds += r;
    kills += parseFloat(stat.kills) || 0;
    deaths += parseFloat(stat.deaths) || 0;
    combat += (parseFloat(stat.acs) || 0) * r;
    damage += (parseFloat(stat.adr) || 0) * r;
    kast += ((parseFloat((stat.kast || "0").replace("%", "")) || 0) / 100) * r;
  });
  const number = (value: number, digits: number) => value.toLocaleString("de-DE", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  const totals = [
    { label: "ACS", value: rounds > 0 ? number(combat / rounds, 1) : "-" },
    { label: "K/D", value: deaths > 0 ? number(kills / deaths, 2) : "-" },
    { label: "KAST", value: rounds > 0 ? `${number((kast / rounds) * 100, 0)} %` : "-" },
    { label: "ADR", value: rounds > 0 ? number(damage / rounds, 1) : "-" },
  ];

  const teams = [
    ...(currentTeam ? [{ ...currentTeam, period: currentTeam.joined || "Aktiv", current: true }] : []),
    ...pastTeams.map((t) => ({ ...t, period: t.dates || t.duration || t.left || "", current: false })),
  ];

  return (
    <>
      {back}
      <div className="mb-6 flex flex-wrap items-center gap-4 rounded-lg border bg-card p-4">
        <img src={avatar} alt="" className="size-20 rounded-md bg-logo object-cover" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/sil.png"; }} />
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-2xl font-semibold">
            {alias}
            {countryCode && <img src={`https://flagcdn.com/w40/${countryCode}.png`} alt={player.country} className="h-4 w-6 rounded-sm" />}
          </h1>
          {player.real_name && <p className="text-muted-foreground">{player.real_name}</p>}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {agentStats.length === 0 ? (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Statistiken</h2>
              <EmptyState>Für diesen Spieler liegen keine Statistiken vor.</EmptyState>
            </section>
          ) : (
            <>
              <section>
                <h2 className="mb-3 text-lg font-semibold">Gesamtwerte (letzte 90 Tage)</h2>
                <dl className="grid grid-cols-2 gap-2 md:grid-cols-4">
                  {totals.map((stat) => (
                    <div key={stat.label} className="rounded-lg border bg-card p-3">
                      <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                      <dd className="text-2xl font-semibold tabular-nums">{stat.value}</dd>
                    </div>
                  ))}
                </dl>
              </section>
              <section>
                <h2 className="mb-3 text-lg font-semibold">Gespielte Agenten</h2>
                <div className="overflow-x-auto rounded-lg border bg-card">
                  <table className="w-full text-sm tabular-nums">
                    <thead className="text-xs text-muted-foreground">
                      <tr><th className="p-3 text-left">Agent</th><th className="p-3 text-right">K/D</th><th className="p-3 text-right">ACS</th><th className="p-3 text-right">Matches</th></tr>
                    </thead>
                    <tbody className="divide-y border-t">
                      {agentStats.map((stat, i) => (
                        <tr key={i}>
                          <td className="p-3">
                            <span className="flex items-center gap-2 capitalize">
                              <img src={getAgentImagePath(stat.agent)} alt="" className="size-8 rounded-md bg-logo" onError={(e) => { e.currentTarget.style.visibility = "hidden"; }} />
                              {stat.agent || "Agent"}
                              {stat.usage_pct && <span className="text-xs text-muted-foreground">{stat.usage_pct}</span>}
                            </span>
                          </td>
                          <td className="p-3 text-right">{stat.kd || "-"}</td>
                          <td className="p-3 text-right">{stat.acs || "-"}</td>
                          <td className="p-3 text-right">{stat.usage_count || "-"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>

        <section className="min-w-0">
          <h2 className="mb-3 text-lg font-semibold">Teams</h2>
          {teams.length === 0 ? (
            <EmptyState>Keine Teams bekannt.</EmptyState>
          ) : (
            <ul className="divide-y rounded-lg border bg-card">
              {teams.map((team, i) => (
                <li key={i} className="flex items-center gap-3 p-3">
                  <TeamLogo src={team.logo && !team.logo.includes("vlr.png") && !team.logo.includes("sil.png") ? team.logo : undefined} name={team.name || "Unbekannt"} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{team.name || "Unbekannt"}</span>
                    <span className="block text-xs text-muted-foreground">
                      {team.current && "Aktuelles Team · "}{translatePeriod(team.period)}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </>
  );
}
