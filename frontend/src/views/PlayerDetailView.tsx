"use client";
import { getAgentImagePath } from "../utils/agentImage";
import { usePlayerDetails } from "../hooks/usePlayerDetails";
import { useRouter, useParams, usePathname } from "next/navigation";

interface PlayerDetailViewProps {
  playerData: any;
  isLoadingPlayer: boolean;
}

export function PlayerDetailView() {
  const { playerId } = useParams<{ playerId?: string }>();
  const { playerData, isLoadingPlayer } = usePlayerDetails(playerId || null);
  const router = useRouter();

  const player = playerData?.segments?.[0] || {};
  const alias = player.name || "Spieler";
  const realName = player.real_name || "";
  const avatar = player.avatar || "";
  const countryCode = (player.country || "").toLowerCase();

  const avatarUrl = avatar && avatar.includes("vlr.gg") ? "/sil.png" : avatar;
  const currentTeam = player.current_team || null;
  const pastTeams = player.past_teams || [];
  const agentStats = player.agent_stats || [];

  let totalKills = 0, totalDeaths = 0, totalCombatScore = 0, totalDamage = 0, totalKastRounds = 0, totalRounds = 0;

  agentStats.forEach((stat: any) => {
    const rounds = parseFloat(stat.rounds) || 0;
    totalRounds += rounds;
    totalKills += parseFloat(stat.kills) || 0;
    totalDeaths += parseFloat(stat.deaths) || 0;
    totalCombatScore += ((parseFloat(stat.acs) || 0) * rounds);
    totalDamage += ((parseFloat(stat.adr) || 0) * rounds);
    totalKastRounds += (((parseFloat((stat.kast || "0").replace("%", "")) || 0) / 100) * rounds);
  });

  const overallKD = totalDeaths > 0 ? (totalKills / totalDeaths).toFixed(2) : "-";
  const overallACS = totalRounds > 0 ? (totalCombatScore / totalRounds).toFixed(1) : "-";
  const overallADR = totalRounds > 0 ? (totalDamage / totalRounds).toFixed(1) : "-";
  const overallKAST = totalRounds > 0 ? Math.round((totalKastRounds / totalRounds) * 100) + "%" : "-";

  return (
    <div className="animate-in fade-in slide-in-from-right-8 duration-300">
      <button onClick={() => router.push("/")} className="flex items-center gap-2 text-gray-500 hover:text-red-500 font-semibold mb-8 transition-colors">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" /></svg>
        Zurück
      </button>

      {isLoadingPlayer ? (
        <div className="flex justify-center py-32"><div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-red-500"></div></div>
      ) : (
        <>
          <div className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-12 bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm relative overflow-hidden">
            <div className="w-32 h-32 shrink-0 rounded-2xl overflow-hidden border-4 border-gray-100 dark:border-gray-800 shadow-lg relative z-10 bg-gray-50 dark:bg-gray-800">
              {avatarUrl ? <img src={avatarUrl} alt={alias} className="w-full h-full object-cover" onError={(e) => { e.currentTarget.src = "/sil.png"; }} /> : <img src="/sil.png" alt={alias} className="w-full h-full object-cover" />}
            </div>
            <div className="text-center md:text-left pt-2 z-10 flex-1">
              <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
                {countryCode && <img src={`https://flagcdn.com/w40/${countryCode}.png`} alt="Country" className="w-8 h-6 rounded shadow-sm border border-gray-200 dark:border-gray-700" />}
                <h2 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tight">{alias}</h2>
              </div>
              <p className="text-xl text-gray-500 dark:text-gray-400 font-medium mb-4">{realName}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-10">
              <div>
                <h3 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-wider flex items-baseline gap-3 mb-6">
                  <span className="w-2 h-7 bg-red-500 rounded-full shrink-0 relative top-1.5"></span> Overall Stats <span className="text-sm font-bold text-gray-400 normal-case tracking-normal ml-2">(Letzte 90 Tage)</span>
                </h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {[{ label: "ACS", value: overallACS }, { label: "K/D", value: overallKD }, { label: "KAST", value: overallKAST }, { label: "ADR", value: overallADR }].map((stat, i) => (
                    <div key={i} className="bg-white dark:bg-gray-900 p-6 rounded-2xl border border-gray-200 dark:border-gray-800 text-center shadow-sm">
                      <span className="block text-sm font-bold text-gray-400 uppercase tracking-wider mb-2">{stat.label}</span>
                      <span className="block text-3xl font-black text-gray-900 dark:text-white">{stat.value}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-xl font-bold text-gray-900 dark:text-white uppercase tracking-wider flex items-baseline gap-3 mb-4">
                  <span className="w-1.5 h-5 bg-gray-400 rounded-full shrink-0 relative top-1"></span> Gespielte Agenten
                </h3>
                <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
                  {agentStats.length === 0 ? <p className="p-6 text-gray-500">Keine Agenten-Statistiken verfügbar.</p> : (
                    <div className="divide-y divide-gray-100 dark:divide-gray-800">
                      <div className="grid grid-cols-4 p-4 bg-gray-50 dark:bg-gray-950/50 text-xs font-black text-gray-400 uppercase tracking-wider">
                        <div className="col-span-1">Agent</div><div className="text-center">K/D</div><div className="text-center">ACS</div><div className="text-center">Matches</div>
                      </div>
                      {agentStats.map((stat: any, i: number) => {
                        const agentName = stat.agent || "Agent";
                        return (
                          <div key={i} className="grid grid-cols-4 items-center p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors">
                            <div className="col-span-1 font-bold text-gray-900 dark:text-white flex items-center gap-3 capitalize">
                              <div className="relative w-8 h-8">
                                <img src={getAgentImagePath(agentName)} alt={agentName} className="w-full h-full rounded bg-gray-100 dark:bg-gray-800 object-cover" onError={(e) => { e.currentTarget.style.display = "none"; const fallback = e.currentTarget.nextElementSibling as HTMLElement; if (fallback) fallback.style.display = "flex"; }} />
                                <div style={{ display: "none" }} className="w-full h-full rounded bg-gray-200 dark:bg-gray-700 items-center justify-center text-[10px] uppercase text-gray-500 font-black absolute inset-0">{agentName.substring(0, 3)}</div>
                              </div>
                              <div className="flex flex-col"><span>{agentName}</span><span className="text-[10px] text-gray-500 font-medium">{stat.usage_pct || ""}</span></div>
                            </div>
                            <div className="text-center font-bold text-gray-700 dark:text-gray-300">{stat.kd || "-"}</div>
                            <div className="text-center font-bold text-gray-700 dark:text-gray-300">{stat.acs || "-"}</div>
                            <div className="text-center text-sm font-medium text-gray-500">{stat.usage_count || "-"}</div>
                          </div>
                        )
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="lg:col-span-1 space-y-6">
              <h3 className="text-xl font-bold text-gray-900 dark:text-gray-100 uppercase tracking-wider flex items-center gap-3"><span className="w-1.5 h-5 bg-gray-400 rounded-full"></span> Team Historie</h3>
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm p-2">
                {currentTeam && (
                  <div className="p-4 mb-2 bg-white dark:bg-gray-950 rounded-xl border border-gray-100 dark:border-gray-800">
                    <div className="flex items-center gap-4">
                      {currentTeam.logo ? <img src={currentTeam.logo} alt={currentTeam.name} className="w-12 h-12 object-contain" onError={(e) => { e.currentTarget.src = "/valorant.png"; }} /> : <img src="/valorant.png" alt="VALORANT" className="w-12 h-12 opacity-40" />}
                      <div className="flex-1 min-w-0">
                        <span className="text-[10px] font-black uppercase text-red-500 tracking-wider mb-0.5 block">Current Team</span>
                        <h4 className="font-bold text-gray-900 dark:text-white text-base leading-tight truncate">{currentTeam.name}</h4>
                        <span className="text-xs font-medium text-gray-500 block truncate">{currentTeam.joined || "Aktiv"}</span>
                      </div>
                    </div>
                  </div>
                )}
                {pastTeams.length > 0 && (
                  <div className="px-2 pb-2">
                    <span className="text-[10px] font-black uppercase text-gray-400 tracking-wider mb-2 block pl-2 mt-4">Past Teams</span>
                    <div className="flex flex-col gap-1">
                      {pastTeams.map((t: any, idx: number) => {
                        const isValidLogo = t.logo && !t.logo.includes("vlr.png") && !t.logo.includes("sil.png") && t.logo.length > 5;
                        return (
                          <div key={idx} className="flex items-center gap-3 p-2 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors">
                            {isValidLogo ? <img src={t.logo} alt={t.name} className="w-8 h-8 object-contain opacity-70" onError={(e) => { e.currentTarget.src = "/valorant.png"; }} /> : <img src="/valorant.png" alt="Fallback" className="w-8 h-8 opacity-30" />}
                            <div className="flex flex-col flex-1 min-w-0">
                              <span className="font-semibold text-gray-700 dark:text-gray-300 text-sm truncate">{t.name || "Unbekannt"}</span>
                              <span className="text-[10px] font-medium text-gray-500 truncate">{t.duration || t.left || ""}</span>
                            </div>
                          </div>
                        )
                      })}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
