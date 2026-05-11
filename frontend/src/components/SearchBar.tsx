import { useSearch } from "../hooks/useSearch";
import { getTeamLogoPath } from "../utils/teamLogo"; 
import { VCT_TEAMS } from "../constants/teams";
import { useNavigate } from "react-router-dom";

export function SearchBar() {
  const { searchQuery, setSearchQuery, results, isLoadingSearch } = useSearch();
  const navigate = useNavigate();

  const matchedTeams = searchQuery.length >= 2 
    ? VCT_TEAMS.filter((t) => t.name.toLowerCase().includes(searchQuery.toLowerCase()) || t.tag.toLowerCase().includes(searchQuery.toLowerCase())).slice(0, 5)
    : [];
  const matchedEvents = (results as any[]).filter(r => r.type === 'event');

  const handleTeamClick = (teamId: string) => {
    navigate(`/teams/${teamId}`);
    setSearchQuery("");
  };
  const handleEventClick = (eventId: string) => {
    navigate(`/events/${eventId}`);
    setSearchQuery("");
  };

  return (
    <div className="relative hidden lg:block w-80">
      <div className="relative">
        <div className="absolute inset-y-0 left-0 flex items-center pl-4 pointer-events-none text-gray-400">
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
        </div>
        <input type="text" value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Teams oder Events suchen..." className="w-full bg-gray-100 dark:bg-gray-900 border-none rounded-full py-2.5 pl-11 pr-4 text-sm font-medium text-gray-900 dark:text-white focus:ring-2 focus:ring-red-500 transition-all outline-none placeholder-gray-500" />
        {isLoadingSearch && <div className="absolute inset-y-0 right-0 flex items-center pr-4"><div className="animate-spin h-4 w-4 border-t-2 border-b-2 border-red-500 rounded-full"></div></div>}
      </div>

      {searchQuery.length >= 2 && (matchedTeams.length > 0 || matchedEvents.length > 0) && (
        <div className="absolute top-full mt-3 w-full bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
          {matchedTeams.length > 0 && (
            <div className="p-2">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-3 mb-2 mt-2">Teams</h4>
              {matchedTeams.map((team) => (
                <button key={team.id} onClick={() => handleTeamClick(team.id)} className="w-full text-left px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition-colors flex items-center gap-3 group">
                  <img src={getTeamLogoPath(team.name)} alt={team.name} className="w-8 h-8 object-contain drop-shadow-sm group-hover:scale-110 transition-transform" />
                  <div className="flex flex-col"><span className="font-bold text-gray-900 dark:text-gray-100 text-sm leading-tight">{team.name}</span><span className="text-xs font-semibold text-gray-500">{team.tag} &bull; {team.region}</span></div>
                </button>
              ))}
            </div>
          )}
          {matchedEvents.length > 0 && (
            <div className="p-2">
              <h4 className="text-[10px] font-black text-gray-400 uppercase tracking-widest px-3 mb-2">Events</h4>
              {matchedEvents.map((event: any) => (
                <button key={event.id} onClick={() => handleEventClick(event.id)} className="w-full text-left px-3 py-2.5 hover:bg-gray-50 dark:hover:bg-gray-800 rounded-xl transition-colors flex items-center gap-3 group">
                  <img src={event.logo} alt={event.name} className="w-8 h-8 object-contain drop-shadow-sm group-hover:scale-110 transition-transform" />
                  <div className="flex flex-col"><span className="font-bold text-gray-900 dark:text-gray-100 text-sm leading-tight">{event.name}</span><span className="text-xs font-semibold text-gray-500">{event.region}</span></div>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
