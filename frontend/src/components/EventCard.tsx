import Link from "next/link";
import type { VctEvent } from "../lib/events";
import { formatEventDates } from "../utils/format";
import { TeamLogo } from "./TeamLogo";

export function EventCard({ id, name, status, dates, logo }: VctEvent) {
  return (
    <Link href={`/events/${id}`} className="flex items-center gap-4 rounded-lg border bg-card p-4 hover:border-primary">
      <TeamLogo src={logo} name={name} size="md" />
      <span className="min-w-0">
        <span className="block font-semibold wrap-break-word">{name}</span>
        <span className="block text-sm text-muted-foreground">
          <span className={status === "läuft" ? "font-semibold text-link" : undefined}>{status}</span>
          {dates && ` · ${formatEventDates(dates)}`}
        </span>
      </span>
    </Link>
  );
}
