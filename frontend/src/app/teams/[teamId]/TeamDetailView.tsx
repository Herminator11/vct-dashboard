import { MatchCard } from "../../../components/MatchCard";
import { RosterMember, isStaff as checkIfStaff } from "../../../types";
import Link from "next/link";
import { FavoriteButton } from "./FavoriteButton";

export default async function TeamDetailView({ teamId }: { teamId: string }) {
  const res = await fetch(`http://localhost:8000/api/teams/${teamId}`, {
  });

  const { teamInfo, teamRoster, teamMatches, teamUpcoming } = await res.json();
  const activePlayers: RosterMember[] = [];
  const staffAndSubs: RosterMember[] = [];

  teamRoster.forEach((member: RosterMember) => {
    if (checkIfStaff(member)) {
      staffAndSubs.push(member);
    } else {
      activePlayers.push(member);
    }
  });

  // Diese neue Funktion ersetzt das alte "formatRoleTag"
  const getRoleTag = (member: RosterMember) => {
    if (member.is_captain) return "IGL";

    const roleStr = member.role || "";
    if (!roleStr) return "";

    const lower = roleStr.toLowerCase();
    if (lower.includes("head coach")) return "HC";
    if (lower.includes("assistant")) return "AC";
    if (lower.includes("coach")) return "Coach";
    if (lower.includes("sub") || lower.includes("benched")) return "Sub";
    if (lower.includes("inactive")) return "Inactive";

    if (checkIfStaff(member)) {
      return roleStr.charAt(0).toUpperCase() + roleStr.slice(1);
    }

    return "";
  };

  const RosterRow = ({
    member,
    isStaff = false,
  }: {
    member: RosterMember;
    isStaff?: boolean;
  }) => {
    const alias = member.alias || "Unbekannt";
    const realName = member.real_name || "";
    const roleTag = getRoleTag(member);
    const countryCode = (member.country || "").toLowerCase();
    const avatarUrl = member.avatar || "";
    const isValidAvatar = avatarUrl !== "" && !avatarUrl.includes("default");

    return (
      <Link
        href={member.id ? `/players/${member.id}` : "#"}
        className={`w-full text-left flex items-center gap-3 p-3 border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors ${!member.id ? "opacity-75 cursor-not-allowed" : ""}`}
      >
        <div className="relative flex items-center shrink-0 w-10 h-10">
          <img
            src={isValidAvatar ? avatarUrl : undefined}
            alt={alias}
            style={{ display: isValidAvatar ? "block" : "none" }}
            className="w-10 h-10 rounded-full object-cover shrink-0 border-2 border-white dark:border-gray-800 shadow-sm"
            onError={(e) => {
              e.currentTarget.style.display = "none";
              const fallback = e.currentTarget
                .nextElementSibling as HTMLElement;
              if (fallback) fallback.style.display = "block";
            }}
          />
          <img
            src="/sil.png"
            alt={alias}
            style={{ display: isValidAvatar ? "none" : "block" }}
            className="w-pngh-10 rounded-full object-cover shrink-0 border-2 border-white dark:border-gray-800 shadow-sm"
          />
          {countryCode && (
            <div className="absolute -bottom-1 -right-1.5 w-6 h-4.5 rounded-sm overflow-hidden border-2 border-white dark:border-gray-800 shadow-md z-10">
              <img
                src={`https://flagcdn.com/w40/${countryCode}.png`}
                alt={`${countryCode} Flagge`}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0 flex flex-col pt-1 ml-1">
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className={`font-bold text-base truncate ${isStaff ? "text-gray-700 dark:text-gray-300" : "text-gray-900 dark:text-white"}`}
            >
              {alias}
            </span>
            {member.is_captain && (
              <span
                className="text-yellow-500 text-lg cursor-pointer -mt-0.5"
                title="IGL"
              >
                ★
              </span>
            )}
          </div>
          {realName && (
            <span className="text-xs text-gray-500 dark:text-gray-400 font-medium truncate tracking-tight -mt-0.5">
              {realName}
            </span>
          )}
        </div>

        {roleTag && (
          <span className="shrink-0 px-2 py-0.5 text-[10px] font-black rounded-md bg-red-100 dark:bg-red-900/30 text-red-600 dark:text-red-400 border border-red-200 dark:border-red-800/30">
            {roleTag}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-8 duration-300">
      <Link
        href="/teams"
        className="flex items-center gap-2 text-gray-500 hover:text-red-500 font-semibold mb-8 transition-colors"
      >
        <svg
          className="w-5 h-5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M10 19l-7-7m0 0l7-7m-7 7h18"
          />
        </svg>
      </Link>
      Zurück zur Team-Übersicht
      {/* HEADER (Logo & Name) */}
      <div className="flex flex-col md:flex-row items-center md:items-start gap-8 mb-12 bg-white dark:bg-gray-900 p-8 rounded-3xl border border-gray-200 dark:border-gray-800 shadow-sm">
        <div className="w-32 h-32 shrink-0 bg-gray-50 dark:bg-gray-800 rounded-2xl p-4 flex items-center justify-center border border-gray-100 dark:border-gray-700 shadow-inner">
          <img
            src={teamInfo?.logo || undefined}
            alt={teamInfo?.name || "Team Logo"}
            className="max-w-full max-h-full object-contain drop-shadow-md"
          />
        </div>
        <div className="text-center md:text-left pt-2">
          {/* Flex-Container für Name + Stern Button */}
          <div className="flex items-center justify-center md:justify-start gap-4 mb-2">
            <h2 className="text-4xl md:text-5xl font-black text-gray-900 dark:text-white tracking-tight">
              {teamInfo?.name}
            </h2>
            <FavoriteButton teamId={teamId} />
          </div>

          <span className="inline-block px-4 py-1.5 bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300 font-semibold rounded-full text-sm">
            Valorant Roster & Matches
          </span>
        </div>
      </div>
      {/* RASTER: LINKS MATCHES / RECHTS ROSTER */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12">
        {/* LINKE SPALTE: MATCHES */}
        <div className="lg:col-span-2 space-y-8">
          {teamUpcoming && teamUpcoming.length > 0 && (
            <div className="mb-10">
              <h3 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-3 mb-5">
                <span className="w-2 h-7 bg-red-500 rounded-full"></span>{" "}
                Anstehende Matches
              </h3>
              <div className="flex flex-col gap-4">
                {teamUpcoming.slice(0, 5).map((match: any) => (
                  <MatchCard key={match.id} {...match} />
                ))}
              </div>
            </div>
          )}
          <div>
            <h3 className="text-2xl font-black text-gray-900 dark:text-white uppercase tracking-wider flex items-center gap-3 mb-5">
              <span className="w-2 h-7 bg-gray-400 rounded-full"></span> Match
              Historie
            </h3>
            {teamMatches.length === 0 ? (
              <div className="bg-white dark:bg-gray-900 p-8 rounded-2xl border border-gray-200 dark:border-gray-800 text-gray-500">
                Keine Matches für dieses Team gefunden.
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {teamMatches.slice(0, 8).map((match: any) => (
                  <MatchCard key={match.id} {...match} />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* RECHTE SPALTE: ROSTER */}
        <div className="lg:col-span-1 space-y-10">
          <div>
            <h3 className="text-xl font-bold mb-5 text-gray-900 dark:text-gray-100 uppercase tracking-wider flex items-center gap-3">
              <span className="w-1.5 h-5 bg-gray-400 rounded-full"></span>{" "}
              Active Roster
            </h3>
            <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
              {activePlayers.length === 0 ? (
                <p className="p-4 text-sm text-gray-500">Keine Spieler.</p>
              ) : (
                activePlayers.map((player, idx) => (
                  <RosterRow key={idx} member={player} />
                ))
              )}
            </div>
          </div>
          {staffAndSubs.length > 0 && (
            <div>
              <h3 className="text-xl font-bold mb-5 text-gray-900 dark:text-gray-100 uppercase tracking-wider flex items-center gap-3">
                <span className="w-1.5 h-5 bg-gray-300 dark:bg-gray-600 rounded-full"></span>{" "}
                Staff
              </h3>
              <div className="bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 overflow-hidden shadow-sm">
                {staffAndSubs.map((staff, idx) => (
                  <RosterRow key={idx} member={staff} isStaff={true} />
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
