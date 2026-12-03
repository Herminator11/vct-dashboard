import Link from "next/link";
import { findTeam } from "../utils/findTeam";
import { TeamLogo } from "./TeamLogo";
import type { MatchProps } from "../types";

export type { MatchProps };

function TeamName({ name, id, logo, side }: { name: string; id?: string; logo: string | null; side: "left" | "right" }) {
  // Aufgelöste vlr-ID zuerst; Team- und Eventseite liefern (noch) keine, dort helfen die Partner
  const teamId = id || findTeam(name)?.id;
  const content = (
    <>
      <TeamLogo src={logo} name={name} />
      <span className="min-w-0 wrap-break-word">{name}</span>
    </>
  );
  const layout = `flex min-w-0 items-center gap-2 rounded-md ${side === "left" ? "flex-row-reverse justify-self-end text-right" : "justify-self-start"}`;
  return teamId ? (
    <Link href={`/teams/${teamId}`} className={`${layout} hover:text-link hover:underline`}>{content}</Link>
  ) : (
    <span className={layout}>{content}</span>
  );
}

/** Eine Zeile in einer MatchList */
export function MatchCard({ team1, team2, team1Id, team2Id, logo1, logo2, score1, score2, time, status, event, series }: MatchProps) {
  const hasScore = status === "completed" || status === "live";
  const label = status === "live" ? "Live" : status === "completed" ? "Beendet" : "Anstehend";
  return (
    <li className="p-3 text-sm">
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
        <TeamName name={team1} id={team1Id} logo={logo1} side="left" />
        <span className={`min-w-14 whitespace-nowrap text-center font-semibold tabular-nums ${hasScore ? "text-base" : "text-muted-foreground"}`}>
          {hasScore ? `${score1 ?? "-"} : ${score2 ?? "-"}` : "vs."}
        </span>
        <TeamName name={team2} id={team2Id} logo={logo2} side="right" />
      </div>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        <span className={status === "live" ? "font-semibold text-link" : undefined}>{label}</span>
        {time && ` · ${time}`}
      </p>
      {(series || event) && (
        <p className="mt-0.5 text-center text-xs text-muted-foreground wrap-break-word">
          {[series, event].filter(Boolean).join(" · ")}
        </p>
      )}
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
