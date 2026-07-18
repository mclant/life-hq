import {
  Outlet,
  createRootRouteWithContext,
  createRoute,
  createRouter,
} from "@tanstack/react-router";

import { AuthScreen } from "@/features/auth/auth-screen";
import { SettingsScreen } from "@/features/settings/settings-screen";
import { AgentWorkspaceScreen } from "@/features/team/agent-workspace-screen";
import { HomeScreen } from "@/features/team/home-screen";
import type { AuthContextValue } from "@/providers/auth-provider";

type RouterContext = {
  auth: AuthContextValue;
};

const rootRoute = createRootRouteWithContext<RouterContext>()({
  component: () => <Outlet />,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomeScreen,
});

const authRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/auth",
  component: AuthScreen,
});

const settingsRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/settings",
  component: SettingsScreen,
});

const agentRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: "/agents/$roleId",
  component: AgentWorkspaceScreen,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  authRoute,
  settingsRoute,
  agentRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: "intent",
  context: {
    auth: undefined!,
  },
});

declare module "@tanstack/react-router" {
  interface Register {
    router: typeof router;
  }
}
