"use client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { VCT_TEAMS } from "../constants/teams";
import { TeamGrid } from "../components/TeamGrid";

const REGIONS = ["Alle", "Americas", "EMEA", "Pacific", "China"];

export function TeamsView() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Teams</h1>
      <Tabs defaultValue="Alle" className="gap-4">
        <TabsList className="max-w-full flex-wrap h-auto!">
          {REGIONS.map((region) => <TabsTrigger key={region} value={region}>{region}</TabsTrigger>)}
        </TabsList>
        {REGIONS.map((region) => (
          <TabsContent key={region} value={region}>
            <TeamGrid teams={region === "Alle" ? VCT_TEAMS : VCT_TEAMS.filter((team) => team.region === region)} />
          </TabsContent>
        ))}
      </Tabs>
    </>
  );
}
