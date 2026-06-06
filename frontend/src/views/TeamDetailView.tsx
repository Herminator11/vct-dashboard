"use client";
import { MatchCard } from "../components/MatchCard";
import { TeamDetailSkeleton } from "../components/TeamDetailSkeleton";
import { useTeamDetails } from "../hooks/useTeamDetails";
import { useFavoriteTeam } from "../hooks/useFavoriteTeam";
import { RosterMember, isStaff as checkIfStaff } from "../types";
import { useRouter, useParams, usePathname } from "next/navigation";

export function TeamDetailView() {
  const router = useRouter();
  const { teamId } = useParams<{ teamId?: string }>();
  const { isFavorite, toggleFavorite } = useFavoriteTeam(teamId || null);
  const {
    teamInfo,
    teamRoster,
    teamMatches,
    teamUpcoming,
    isLoadingTeamDetail,
    isError,
  } = useTeamDetails(teamId || null);

  if (isLoadingTeamDetail) {
    return <TeamDetailSkeleton />;
  }

  if (isError) {
    return (
      <div className="flex justify-center items-center py-32 text-red-500 font-bold bg-red-50 dark:bg-red-900/10 rounded-3xl mt-10">
        Fehler beim Laden des Teams! Bitte versuche es später nochmal.
      </div>
    );
  }


const activePlayers = teamRoster.filter((person: RosterMember) => person.is_staff !== true);
const staffAndSubs = teamRoster.filter((person: RosterMember) => person.is_staff === true);

teamRoster.forEach((member: RosterMember) => {
  if (checkIfStaff(member)) {
    staffAndSubs.push(member);
  } else {
    activePlayers.push(member);
  }
});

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
      <button
        onClick={() => {
          if (member.id) router.push(`/players/${member.id}`);
        }}
        disabled={!member.id}
        className="w-full text-left flex items-center gap-3 p-3 border-b border-gray-100 dark:border-gray-800 last:border-0 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors disabled:opacity-75 disabled:cursor-not-allowed group"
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
            className="w-10 h-10 rounded-full object-cover shrink-0 border-2 border-white dark:border-gray-800 shadow-sm"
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
      </button>
    );
  };

  return (
    <div className="animate-in fade-in slide-in-from-right-8 duration-300">
      <button
        onClick={() => router.push("/teams")}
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
        Zurück zur Team-Übersicht
      </button>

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

            {/* DER MUTATION BUTTON */}
            <button
              onClick={() => toggleFavorite.mutate()}
              disabled={toggleFavorite.isPending}
              className={`p-2 rounded-full transition-all duration-300 ${
                isFavorite
                  ? "bg-yellow-100 text-yellow-500 dark:bg-yellow-900/30 dark:text-yellow-400 scale-110 shadow-sm"
                  : "bg-gray-100 text-gray-400 hover:text-yellow-500 dark:bg-gray-800 dark:hover:text-yellow-400"
              } ${toggleFavorite.isPending ? "opacity-50 cursor-wait" : ""}`}
              title={
                isFavorite ? "Aus Favoriten entfernen" : "Als Favorit markieren"
              }
            >
              {/* SVG Stern Icon */}
              <svg
                className="w-8 h-8"
                fill={isFavorite ? "currentColor" : "none"}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={isFavorite ? 0 : 2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z"
                />
              </svg>
            </button>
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
                // HIER WURDEN DIE TYPEN HINZUGEFÜGT:
                activePlayers.map((player: RosterMember, idx: number) => (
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
                {/* HIER WURDEN DIE TYPEN HINZUGEFÜGT: */}
                {staffAndSubs.map((staff: RosterMember, idx: number) => (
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
