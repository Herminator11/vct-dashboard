"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { VCT_TEAMS } from "../constants/teams";
import { TRACKED_EVENTS } from "../constants/events";
import { resolveLogo } from "../utils/teamLogo";
import { TeamLogo } from "./TeamLogo";

const matches = (value: string, search: string, keywords?: string[]) =>
  [value, ...(keywords || [])].join(" ").toLowerCase().includes(search.trim().toLowerCase()) ? 1 : 0;

export function SearchBar() {
  const [open, setOpen] = useState(false);
  const router = useRouter();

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
        <Command filter={matches} label="Teams oder Events suchen">
          <CommandInput placeholder="Teams oder Events suchen …" />
          <CommandList className="max-h-[60vh]">
            <CommandEmpty>Keine Treffer.</CommandEmpty>
            <CommandGroup heading="Events">
              {TRACKED_EVENTS.map((event) => (
                <CommandItem key={event.id} value={event.name} keywords={[event.region]} onSelect={() => go(`/events/${event.id}`)}>
                  <TeamLogo src={event.logo} name={event.name} />
                  {event.name}
                </CommandItem>
              ))}
            </CommandGroup>
            <CommandGroup heading="Teams">
              {VCT_TEAMS.map((team) => (
                <CommandItem key={team.id} value={team.name} keywords={[team.tag, team.region]} onSelect={() => go(`/teams/${team.id}`)}>
                  <TeamLogo src={resolveLogo(null, team.name)} name={team.name} />
                  {team.name}
                  <span className="text-xs text-muted-foreground">{team.region}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </CommandList>
        </Command>
      </DialogContent>
    </Dialog>
  );
}
