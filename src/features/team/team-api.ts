import { supabase } from "@/lib/supabase";
import { roleTemplates, type RoleTemplate } from "@/lib/role-templates";
import type { ExecutiveTeam, Role } from "@/types/database";

function requireSupabase() {
  if (!supabase) {
    throw new Error("Supabase is not configured.");
  }

  return supabase;
}

export async function getOrCreateTeam(userId: string): Promise<ExecutiveTeam> {
  const client = requireSupabase();

  const { data: existingTeam, error: selectError } = await client
    .from("executive_teams")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (selectError) throw selectError;
  if (existingTeam) return existingTeam;

  const { data: createdTeam, error: insertError } = await client
    .from("executive_teams")
    .insert({ user_id: userId })
    .select("*")
    .single();

  if (insertError) throw insertError;
  return createdTeam;
}

export async function getRoleTemplates(): Promise<RoleTemplate[]> {
  if (!supabase) return roleTemplates;

  const { data, error } = await supabase
    .from("role_templates")
    .select("*")
    .eq("is_builtin", true)
    .order("sort_order");

  if (error || !data?.length) return roleTemplates;

  return data.map((template) => ({
    ...template,
    suggested_integrations: Array.isArray(template.suggested_integrations)
      ? template.suggested_integrations
      : [],
  })) as RoleTemplate[];
}

export async function getRoles(userId: string): Promise<Role[]> {
  const client = requireSupabase();

  const { data, error } = await client
    .from("roles")
    .select("*")
    .eq("user_id", userId)
    .order("is_core_role", { ascending: false })
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data ?? [];
}

export async function getRole(userId: string, roleId: string): Promise<Role> {
  const client = requireSupabase();

  const { data, error } = await client
    .from("roles")
    .select("*")
    .eq("user_id", userId)
    .eq("id", roleId)
    .single();

  if (error) throw error;
  return data;
}

type CreateRoleInput = {
  userId: string;
  teamId: string;
  templateId: string | null;
  roleKind: "builtin" | "custom";
  roleTitle: string;
  agentName: string;
  description?: string;
  instructions?: string;
  avatarKey?: string;
  sortOrder?: number;
  isCoreRole?: boolean;
};

export async function createRole(input: CreateRoleInput): Promise<Role> {
  const client = requireSupabase();

  const { data, error } = await client
    .from("roles")
    .insert({
      user_id: input.userId,
      team_id: input.teamId,
      template_id: input.templateId,
      role_kind: input.roleKind,
      role_title: input.roleTitle,
      agent_name: input.agentName,
      description: input.description,
      instructions: input.instructions,
      avatar_key: input.avatarKey,
      sort_order: input.sortOrder ?? 100,
      is_core_role: input.isCoreRole ?? false,
    })
    .select("*")
    .single();

  if (error) throw error;
  return data;
}
