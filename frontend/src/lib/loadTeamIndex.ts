import { buildTeamIndex, type TeamIndex } from "./teamIndex";
import { getDirectory, isDirectoryReady, prepareDirectory } from "./teamDirectory";

/** Teamverzeichnis (seedet Partner und stößt den Refresh an) als Suchindex */
export async function loadTeamIndex(): Promise<{ index: TeamIndex; directoryReady: boolean }> {
  await prepareDirectory();
  const [teams, directoryReady] = await Promise.all([getDirectory(), isDirectoryReady()]);
  return { index: buildTeamIndex(teams), directoryReady };
}
