export const getAgentImagePath = (agentName: string | undefined): string => {
  if (!agentName) return "https://via.placeholder.com/32?text=?";
  const normalized = agentName.toLowerCase().replace(/[^a-z0-9]/g, "");
  return `/agents/${normalized}.png`;
};