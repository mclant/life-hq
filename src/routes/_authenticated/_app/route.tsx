import { Outlet, createFileRoute } from "@tanstack/react-router";

import { AppShell } from "@/components/app-shell";
import { getUserDisplayName } from "@/lib/user-display";

export const Route = createFileRoute("/_authenticated/_app")({
  component: AppLayout,
});

function AppLayout() {
  const { auth } = Route.useRouteContext();

  if (!auth.user) return null;

  return (
    <AppShell
      userEmail={auth.user.email}
      userId={auth.user.id}
      userName={getUserDisplayName(auth.user)}
      onSignOut={auth.signOut}
    >
      <Outlet />
    </AppShell>
  );
}
