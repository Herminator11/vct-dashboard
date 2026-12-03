import Link from "next/link";
import { findTeam } from "../utils/findTeam";
import { TeamLogo } from "./TeamLogo";
import type { MatchProps } from "../types";

export type { MatchProps };

function TeamName({ name, logo, side }: { name: string; logo: string | null; side: "left" | "right" }) {
  const team = findTeam(name);
  const content = (
    <>
      <TeamLogo src={logo} name={name} />
      <span className="min-w-0 wrap-break-word">{name}</span>
    </>
  );
  const layout = `flex min-w-0 items-center gap-2 rounded-md ${side === "left" ? "flex-row-reverse justify-self-end text-right" : "justify-self-start"}`;
  return team ? (
    <Link href={`/teams/${team.id}`} className={`${layout} hover:text-link hover:underline`}>{content}</Link>
  ) : (
    <span className={layout}>{content}</span>
  );
}

/** Eine Zeile in einer MatchList */
export function MatchCard({ team1, team2, logo1, logo2, score1, score2, time, status }: MatchProps) {
  const hasScore = status === "completed" || status === "live";
  const label = status === "live" ? "Live" : status === "completed" ? "Beendet" : "Anstehend";
  return (
    <li className="p-3 text-sm">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
        <TeamName name={team1} logo={logo1} side="left" />
        <span className={`min-w-14 whitespace-nowrap text-center font-semibold tabular-nums ${hasScore ? "text-base" : "text-muted-foreground"}`}>
          {hasScore ? `${score1 ?? "-"} : ${score2 ?? "-"}` : "vs."}
        </span>
        <TeamName name={team2} logo={logo2} side="right" />
      </div>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        <span className={status === "live" ? "font-semibold text-link" : undefined}>{label}</span>
        {time && ` · ${time}`}
      </p>
    </li>
  );
}

export function MatchList({ matches }: { matches: MatchProps[] }) {
  return (
    <ul className="divide-y rounded-lg border bg-card">
      {matches.map((match) => <MatchCard key={match.id} {...match} />)}
    </ul>
  );
}
