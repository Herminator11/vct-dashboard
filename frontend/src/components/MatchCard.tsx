import { VCT_TEAMS } from "../constants/teams";

export interface MatchProps {
  id: string;
  team1: string;
  team2: string;
  logo1: string;
  logo2: string;
  score1?: string;
  score2?: string;
  time: string;
  eta: string;
  status: "upcoming" | "live" | "completed" | "unknown";
  date: string;
  setCurrentView?: (view: any) => void;
  setSelectedTeamId?: (id: string | null) => void;
}

export function MatchCard({ team1, team2, logo1, logo2, score1, score2, time, eta, status, setCurrentView, setSelectedTeamId }: MatchProps) {
  const isLive = status === "live";
  const isCompleted = status === "completed";

  const handleTeamClick = (e: React.MouseEvent, teamName: string) => {
    e.stopPropagation();
    if (!setCurrentView || !setSelectedTeamId) return;
    const foundTeam = VCT_TEAMS.find(t => t.name.toLowerCase() === teamName.toLowerCase() || t.tag.toLowerCase() === teamName.toLowerCase() || teamName.toLowerCase().includes(t.name.toLowerCase()));
    if (foundTeam) {
      setSelectedTeamId(foundTeam.id);
      setCurrentView("team-detail");
    }
  };

  return (
    <button className="w-full flex flex-col md:flex-row items-center justify-between bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 hover:bg-gray-50 dark:hover:bg-gray-800/50 hover:border-gray-300 dark:hover:border-gray-700 transition-all duration-200 group">
      <div className="w-full md:w-1/5 flex flex-col items-center md:items-start mb-4 md:mb-0">
        <span className="text-lg font-bold text-gray-900 dark:text-gray-100">{time}</span>
        {isLive ? <span className="text-xs font-bold text-red-500 animate-pulse bg-red-100 dark:bg-red-950/30 px-2 py-0.5 rounded uppercase">Live</span> : isCompleted ? <span className="text-xs font-semibold text-gray-500 uppercase">Beendet</span> : <span className="text-xs font-semibold text-gray-500 uppercase">Anstehend</span>}
      </div>

      <div className="w-full md:w-3/5 grid grid-cols-[1fr_auto_1fr] items-center gap-4 md:gap-8">
        <div onClick={(e) => handleTeamClick(e, team1)} className="flex items-center gap-3 p-2 rounded-xl cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-all group justify-self-end">
          <img src={logo1} alt={team1} className="w-8 h-8 object-contain group-hover:scale-110 transition-transform" onError={(e) => { e.currentTarget.src = "/valorant.png"; }} />
          <span className="font-bold text-gray-900 dark:text-white group-hover:text-red-500 transition-colors text-right">{team1}</span>
        </div>
        <div className="flex items-center justify-center px-4 py-2 bg-gray-100 dark:bg-gray-950 rounded-lg min-w-20">
          {isCompleted || isLive ? <span className="text-xl font-black text-gray-900 dark:text-white">{score1} <span className="text-gray-400 font-medium mx-1">:</span> {score2}</span> : <span className="text-sm font-bold text-gray-400">VS</span>}
        </div>
        <div onClick={(e) => handleTeamClick(e, team2)} className="flex items-center gap-3 p-2 rounded-xl cursor-pointer hover:bg-gray-100 dark:hover:bg-gray-800 transition-all group justify-self-start">
          <span className="font-bold text-gray-900 dark:text-white group-hover:text-red-500 transition-colors">{team2}</span>
          <img src={logo2} alt={team2} className="w-8 h-8 object-contain group-hover:scale-110 transition-transform" onError={(e) => { e.currentTarget.src = "/valorant.png"; }} />
        </div>
      </div>

      <div className="w-full md:w-1/5 flex justify-center md:justify-end mt-4 md:mt-0">
        {!isCompleted && !isLive && eta && <span className="text-sm font-medium text-gray-500 dark:text-gray-400 bg-gray-100 dark:bg-gray-800 px-3 py-1 rounded-full">{eta}</span>}
      </div>
    </button>
  );
}