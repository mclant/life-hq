import type { User } from "@supabase/supabase-js";

export function getUserDisplayName(user: User) {
  const metadataName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name
        : null;

  if (metadataName?.trim()) return metadataName.trim();
  if (user.email) return user.email.split("@")[0] ?? "You";

  return "You";
}
