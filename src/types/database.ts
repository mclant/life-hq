export type ExecutiveTeam = {
  id: string;
  user_id: string;
  name: string;
  created_at: string;
  updated_at: string;
};

export type RoleKind = "builtin" | "custom";

export type Role = {
  id: string;
  user_id: string;
  team_id: string;
  template_id: string | null;
  role_kind: RoleKind;
  role_title: string;
  agent_name: string;
  description: string | null;
  instructions: string | null;
  avatar_url: string | null;
  avatar_key: string | null;
  sort_order: number;
  is_core_role: boolean;
  created_at: string;
  updated_at: string;
};

export type FinancialConnection = {
  id: string;
  user_id: string;
  provider: string;
  provider_item_id: string | null;
  institution_name: string | null;
  institution_id: string | null;
  status: "pending" | "active" | "error" | "disconnected";
  sync_mode: "local_device_sync" | "cloud_connection_sync";
  capabilities: unknown[];
  metadata: Record<string, unknown>;
  last_synced_at: string | null;
  disconnected_at: string | null;
  created_at: string;
  updated_at: string;
};
