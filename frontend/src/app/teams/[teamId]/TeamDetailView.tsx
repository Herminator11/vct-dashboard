"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { StarIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { MatchList } from "../../../components/MatchCard";
import { TeamDetailSkeleton } from "../../../components/TeamDetailSkeleton";
import { BackLink } from "../../../components/BackLink";
import { TeamLogo } from "../../../components/TeamLogo";
import { EmptyState, ErrorState } from "../../../components/States";
import { useTeamDetails } from "../../../hooks/useTeamDetails";
import { useFavoriteTeam } from "../../../hooks/useFavoriteTeam";
import { RosterMember, isStaff } from "../../../types";

function getRoleTag(member: RosterMember) {
  if (member.is_captain) return "IGL";
  const role = member.role || "";
  const lower = role.toLowerCase();
  if (lower.includes("head coach")) return "Cheftrainer";
  if (lower.includes("assistant")) return "Co-Trainer";
  if (lower.includes("coach")) return "Trainer";
  if (lower.includes("sub") || lower.includes("benched")) return "Ersatz";
  if (lower.includes("inactive")) return "Inaktiv";
  return isStaff(member) ? role.charAt(0).toUpperCase() + role.slice(1) : "";
}

function RosterRow({ member }: { member: RosterMember }) {
  const alias = member.alias || "Unbekannt";
  const countryCode = (member.country || "").toLowerCase();
  const avatar = member.avatar && !member.avatar.includes("default") ? member.avatar : "/sil.png";
  const roleTag = getRoleTag(member);
  const content = (
    <>
      <img src={avatar} alt="" className="size-10 shrink-0 rounded-md bg-logo object-cover" onError={(e) => { e.currentTarget.onerror = null; e.currentTarget.src = "/sil.png"; }} />
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2">
          <span className="truncate font-semibold">{alias}</span>
          {countryCode && <img src={`https://flagcdn.com/w40/${countryCode}.png`} alt={countryCode.toUpperCase()} className="h-3 w-5 rounded-sm" />}
        </span>
        {member.real_name && <span className="block truncate text-xs text-muted-foreground">{member.real_name}</span>}
      </span>
      {roleTag && <span className="shrink-0 rounded-md bg-muted px-2 py-0.5 text-xs">{roleTag}</span>}
    </>
  );
  return (
    <li>
      {member.id ? (
        <Link href={`/players/${member.id}`} className="flex items-center gap-3 p-3 text-sm hover:bg-muted">{content}</Link>
      ) : (
        <span className="flex items-center gap-3 p-3 text-sm">{content}</span>
      )}
    </li>
  );
}

function Roster({ title, members }: { title: string; members: RosterMember[] }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold">{title}</h2>
      {members.length === 0 ? (
        <EmptyState>Keine Spieler eingetragen.</EmptyState>
      ) : (
        <ul className="divide-y overflow-hidden rounded-lg border bg-card">
          {members.map((member, i) => <RosterRow key={member.id || i} member={member} />)}
        </ul>
      )}
    </section>
  );
}

export default function TeamDetailView() {
  const params = useParams<{ teamId: string }>();
  const teamId = params?.teamId || null;
  const { isFavorite, toggleFavorite } = useFavoriteTeam(teamId);
  const { teamInfo, teamRoster, teamMatches, teamUpcoming, isLoadingTeamDetail, isError, refetch } = useTeamDetails(teamId);

  if (isLoadingTeamDetail) return <TeamDetailSkeleton />;
  if (isError) {
    return (
      <>
        <BackLink href="/teams">Alle Teams</BackLink>
        <ErrorState message="Das Team konnte nicht geladen werden." onRetry={() => refetch()} />
      </>
    );
  }

  const players = teamRoster.filter((m: RosterMember) => !isStaff(m));
  const staff = teamRoster.filter((m: RosterMember) => isStaff(m));

  return (
    <>
      <BackLink href="/teams">Alle Teams</BackLink>
      <div className="mb-6 flex flex-wrap items-center gap-4">
        <TeamLogo src={teamInfo?.logo} name={teamInfo?.name ?? ""} size="lg" />
        <h1 className="min-w-0 text-2xl font-semibold">{teamInfo?.name}</h1>
        <Button variant="outline" aria-pressed={isFavorite} disabled={toggleFavorite.isPending} onClick={() => toggleFavorite.mutate()}>
          <StarIcon className={isFavorite ? "fill-current text-link" : undefined} />
          {isFavorite ? "Favorit" : "Als Favorit speichern"}
        </Button>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {teamUpcoming.length > 0 && (
            <section>
              <h2 className="mb-3 text-lg font-semibold">Anstehende Matches</h2>
              <MatchList matches={teamUpcoming.slice(0, 5)} />
            </section>
          )}
          <section>
            <h2 className="mb-3 text-lg font-semibold">Letzte Matches</h2>
            {teamMatches.length === 0 ? <EmptyState>Für dieses Team gibt es keine Matches.</EmptyState> : <MatchList matches={teamMatches.slice(0, 8)} />}
          </section>
        </div>
        <div className="min-w-0 space-y-6">
          <Roster title="Spieler" members={players} />
          {staff.length > 0 && <Roster title="Betreuerteam" members={staff} />}
        </div>
      </div>
    </>
  );
}
