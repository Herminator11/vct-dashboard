import { VCT_TEAMS } from "../../../constants/teams";
import TeamDetailView from "./TeamDetailView";

export function generateStaticParams() {
  return VCT_TEAMS.map((team) => ({
    teamId: team.id,
  }));
}

export default async function Page({ params }: { params: { teamId: string } }) {
  const { teamId } = await params;
  return <TeamDetailView teamId={teamId} />;
}