import { createFileRoute } from "@tanstack/react-router";

import { SettingsScreen } from "@/features/settings/settings-screen";

export const Route = createFileRoute("/_authenticated/_app/settings")({
  component: SettingsScreen,
});
