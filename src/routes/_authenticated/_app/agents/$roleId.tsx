import { createFileRoute } from "@tanstack/react-router";

import { AgentWorkspaceScreen } from "@/features/team/agent-workspace-screen";

export const Route = createFileRoute("/_authenticated/_app/agents/$roleId")({
  component: AgentRoute,
});

function AgentRoute() {
  const { roleId } = Route.useParams();

  return <AgentWorkspaceScreen roleId={roleId} />;
}
