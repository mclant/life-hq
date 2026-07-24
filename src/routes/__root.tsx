import { Outlet, createRootRouteWithContext } from "@tanstack/react-router";

import type { AuthContextValue } from "@/providers/auth-provider";

type RouterContext = {
  auth: AuthContextValue;
};

export const Route = createRootRouteWithContext<RouterContext>()({
  component: () => <Outlet />,
});
