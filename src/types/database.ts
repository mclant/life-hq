export type ExecutiveTeam = {
  id: string
  user_id: string
  name: string
  created_at: string
  updated_at: string
}

export type RoleKind = "builtin" | "custom"

export type Role = {
  id: string
  user_id: string
  team_id: string
  template_id: string | null
  role_kind: RoleKind
  role_title: string
  agent_name: string
  description: string | null
  instructions: string | null
  avatar_url: string | null
  avatar_key: string | null
  sort_order: number
  is_core_role: boolean
  created_at: string
  updated_at: string
}
