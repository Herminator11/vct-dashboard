import { useState } from "react";
import { getTeamLogoPath } from "../utils/teamLogo";
import { VCT_TEAMS } from "../constants/teams";

interface TeamsViewProps {
  setCurrentView: (view: any) => void;
  setSelectedTeamId: (id: string | null) => void;
}

export function TeamsView({ setCurrentView, setSelectedTeamId }: TeamsViewProps) {
  const [activeFilter, setActiveFilter] = useState<string>("Alle Teams");
  const regions = ["Alle Teams", "Americas", "EMEA", "Pacific", "China"];

  const filteredTeams = activeFilter === "Alle Teams" ? VCT_TEAMS : VCT_TEAMS.filter(team => team.region === activeFilter);

  return (
    <div className="animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row justify-between items-center mb-12 gap-6">
        <div className="text-center md:text-left">
          <h2 className="text-4xl font-black text-gray-900 dark:text-white tracking-tight mb-2">VCT Teams</h2>
          <p className="text-gray-500 dark:text-gray-400">Wähle dein Lieblingsteam für detaillierte Roster und Stats.</p>
        </div>
        <div className="flex flex-wrap justify-center gap-2 bg-white dark:bg-gray-900 p-1.5 rounded-2xl border border-gray-200 dark:border-gray-800 shadow-sm">
          {regions.map(region => (
            <button key={region} onClick={() => setActiveFilter(region)} className={`px-5 py-2 rounded-xl font-bold text-sm transition-all ${activeFilter === region ? "bg-red-500 text-white shadow-md" : "text-gray-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-50 dark:hover:bg-gray-800"}`}>
              {region}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-6">
        {filteredTeams.map((team) => (
          <button key={team.id} onClick={() => { setSelectedTeamId(team.id); setCurrentView("team-detail"); }} className="group flex flex-col items-center p-6 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-3xl hover:border-red-500 dark:hover:border-red-500 hover:shadow-xl hover:shadow-red-500/10 transition-all duration-300 transform hover:-translate-y-1">
            <div className="w-24 h-24 mb-6 relative flex items-center justify-center">
              <img src={getTeamLogoPath(team.name)} alt={team.name} className="max-w-full max-h-full object-contain drop-shadow-sm group-hover:scale-110 transition-transform duration-300" />
            </div>
            <h3 className="text-lg font-black text-gray-900 dark:text-white text-center leading-tight mb-1 group-hover:text-red-500 transition-colors">{team.name}</h3>
            <span className="text-xs font-bold text-gray-400 uppercase tracking-widest">{team.region}</span>
          </button>
        ))}
      </div>
      {filteredTeams.length === 0 && <div className="text-center py-20 bg-white dark:bg-gray-900 rounded-3xl border border-gray-200 dark:border-gray-800"><p className="text-gray-500 dark:text-gray-400 font-medium">Keine Teams in dieser Region gefunden.</p></div>}
    </div>
  );
}