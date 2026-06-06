import { VCT_TEAMS } from "../../../constants/teams";
import TeamDetailView from "./TeamDetailView";

export function generateStaticParams() {
  return VCT_TEAMS.map((team) => ({
    teamId: team.id,
  }));
}

export default function Page() {
  return <TeamDetailView />;
}