import Link from "next/link";
import { TeamLogo } from "./TeamLogo";

export interface EventProps {
  id: string;
  name: string;
  region: string;
  logo: string;
}

export function EventCard({ id, name, region, logo }: EventProps) {
  return (
    <Link href={`/events/${id}`} className="flex items-center gap-4 rounded-lg border bg-card p-4 hover:border-primary">
      <TeamLogo src={logo} name={name} size="md" />
      <span className="min-w-0">
        <span className="block font-semibold">{name}</span>
        <span className="block text-sm text-muted-foreground">{region}</span>
      </span>
    </Link>
  );
}
