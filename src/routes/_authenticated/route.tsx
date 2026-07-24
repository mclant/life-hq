import { Navigate, Outlet, createFileRoute } from "@tanstack/react-router";

import { AppLoading } from "@/components/app-loading";
import { isSupabaseConfigured } from "@/lib/supabase";

export const Route = createFileRoute("/_authenticated")({
  component: AuthenticatedLayout,
});

function AuthenticatedLayout() {
  const { auth } = Route.useRouteContext();

  if (auth.isLoading) return <AppLoading />;
  if (!auth.user || !isSupabaseConfigured) return <Navigate to="/auth" />;

  return <Outlet />;
}
