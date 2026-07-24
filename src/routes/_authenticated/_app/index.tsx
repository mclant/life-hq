import { createFileRoute } from "@tanstack/react-router";

import { HomeScreen } from "@/features/team/home-screen";

export const Route = createFileRoute("/_authenticated/_app/")({
  component: HomeScreen,
});
