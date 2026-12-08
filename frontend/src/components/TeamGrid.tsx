import Link from "next/link";
import { resolveLogo } from "../utils/teamLogo";
import type { DirectoryTeam } from "../types";
import { TeamLogo } from "./TeamLogo";

export function TeamGrid({ teams, renderAction }: { teams: DirectoryTeam[]; renderAction?: (team: DirectoryTeam) => React.ReactNode }) {
  return (
    <ul className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {teams.map((team) => (
        <li key={team.id} className="relative">
          <Link href={`/teams/${team.id}`} className={`flex items-center gap-3 rounded-lg border bg-card p-3 hover:border-primary${renderAction ? " pr-12" : ""}`}>
            <TeamLogo src={resolveLogo(team, team.name)} name={team.name} size="md" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{team.name}</span>
              <span className="flex items-center gap-2 text-xs text-muted-foreground">
                {team.region}
                {team.isPartner && <span className="rounded-md bg-muted px-1.5 py-0.5 text-foreground">Partner</span>}
              </span>
            </span>
          </Link>
          {renderAction?.(team)}
        </li>
      ))}
    </ul>
  );
}
