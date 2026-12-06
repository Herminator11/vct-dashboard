"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useEvents } from "../hooks/useEvents";
import { useSearch } from "../hooks/useSearch";
import { resolveLogo } from "../utils/teamLogo";
import { TeamLogo } from "./TeamLogo";

export function SearchBar() {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { searchQuery, setSearchQuery, teams, active, isLoadingSearch, isError, refetch } = useSearch();
  const needle = searchQuery.trim().toLowerCase();
  const { events: allEvents, isLoadingEvents, isError: isEventsError, refetch: refetchEvents } = useEvents();
  const eventsFailed = isEventsError && allEvents.length === 0;
  const events = allEvents.filter((event) => `${event.name} ${event.region}`.toLowerCase().includes(needle));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (path: string) => {
    setOpen(false);
    router.push(path);
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" aria-label="Suchen" className="text-muted-foreground sm:w-56 sm:justify-start">
          <SearchIcon />
          <span className="hidden sm:inline">Suchen …</span>
        </Button>
      </DialogTrigger>
      <DialogContent showCloseButton={false} className="top-4 translate-y-0 p-0 sm:top-24">
        <DialogTitle className="sr-only">Suche</DialogTitle>
        <DialogDescription className="sr-only">Teams und Events suchen</DialogDescription>
        <Command shouldFilter={false} label="Teams oder Events suchen">
          <CommandInput placeholder="Teams oder Events suchen …" value={searchQuery} onValueChange={setSearchQuery} />
          <CommandList className="max-h-[60vh]">
            {(isLoadingSearch || isLoadingEvents) && <div role="status" className="py-4 text-center text-sm text-muted-foreground">Suche läuft …</div>}
            {isError && (
              <div role="alert" className="flex flex-col items-center gap-2 py-4 text-sm">
                <p>Die Teams konnten nicht geladen werden.</p>
                <Button variant="outline" size="sm" onClick={() => refetch()}>Erneut versuchen</Button>
              </div>
            )}
            {eventsFailed && (
              <div role="alert" className="flex flex-col items-center gap-2 py-4 text-sm">
                <p>Die Events konnten nicht geladen werden.</p>
                <Button variant="outline" size="sm" onClick={() => refetchEvents()}>Erneut versuchen</Button>
              </div>
            )}
            {!isLoadingSearch && !isLoadingEvents && !isError && !eventsFailed && events.length === 0 && teams.length === 0 && <CommandEmpty>Keine Treffer.</CommandEmpty>}
            {events.length > 0 && (
              <CommandGroup heading="Events">
                {events.map((event) => (
                  <CommandItem key={event.id} value={`event-${event.id}`} onSelect={() => go(`/events/${event.id}`)}>
                    <TeamLogo src={event.logo} name={event.name} />
                    {event.name}
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
            {active && teams.length > 0 && (
              <CommandGroup heading="Teams">
                {teams.map((team) => (
                  <CommandItem key={team.id} value={`team-${team.id}`} onSelect={() => go(`/teams/${team.id}`)}>
                    <TeamLogo src={resolveLogo(team, team.name)} name={team.name} />
                    {team.name}
                    <span className="text-xs text-muted-foreground">{team.region}</span>
                  </CommandItem>
                ))}
              </CommandGroup>
            )}
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
