import Link from "next/link";
import { resolveLogo } from "../utils/teamLogo";
import type { VctTeam } from "../constants/teams";
import { TeamLogo } from "./TeamLogo";

export function TeamGrid({ teams }: { teams: VctTeam[] }) {
  return (
    <ul className="grid grid-cols-1 gap-2 min-[480px]:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
      {teams.map((team) => (
        <li key={team.id}>
          <Link href={`/teams/${team.id}`} className="flex items-center gap-3 rounded-lg border bg-card p-3 hover:border-primary">
            <TeamLogo src={resolveLogo(null, team.name)} name={team.name} size="md" />
            <span className="min-w-0">
              <span className="block truncate font-semibold">{team.name}</span>
              <span className="block text-xs text-muted-foreground">{team.region}</span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
