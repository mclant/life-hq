import { FormEvent, useMemo, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate } from "@tanstack/react-router";
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  MessageCircle,
  Plus,
  UserRound,
  WandSparkles,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { seedAgentContext } from "@/lib/local-db";
import { customRoleTemplate, getRoleTemplate } from "@/lib/role-templates";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { Role } from "@/types/database";
import {
  createRole,
  getOrCreateTeam,
  getRoleTemplates,
  getRoles,
} from "./team-api";
import { getRoleAvatarSrc, getRoleAvatarSrcByKey } from "./role-avatar-assets";

export function HomeScreen() {
  const auth = useAuth();

  if (auth.isLoading) return <AppLoading />;
  if (!auth.user || !isSupabaseConfigured) return <Navigate to="/auth" />;

  return (
    <TeamExperience
      userId={auth.user.id}
      userEmail={auth.user.email}
      userName={getUserDisplayName(auth.user)}
    />
  );
}

function TeamExperience({
  userId,
  userEmail,
  userName,
}: {
  userId: string;
  userEmail?: string;
  userName: string;
}) {
  const { signOut } = useAuth();
  const queryClient = useQueryClient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const teamQuery = useQuery({
    queryKey: ["team", userId],
    queryFn: () => getOrCreateTeam(userId),
  });

  const rolesQuery = useQuery({
    queryKey: ["roles", userId],
    queryFn: () => getRoles(userId),
    enabled: Boolean(teamQuery.data),
  });

  const templatesQuery = useQuery({
    queryKey: ["role-templates"],
    queryFn: getRoleTemplates,
  });

  const chiefOfStaff = rolesQuery.data?.find((role) => role.is_core_role);
  const teamMembers =
    rolesQuery.data?.filter((role) => !role.is_core_role) ?? [];

  const invalidateRoles = () =>
    queryClient.invalidateQueries({ queryKey: ["roles", userId] });

  if (teamQuery.isLoading || rolesQuery.isLoading || templatesQuery.isLoading) {
    return <AppLoading />;
  }

  if (teamQuery.error || rolesQuery.error) {
    return (
      <AppShell userEmail={userEmail} userName={userName} onSignOut={signOut}>
        <Card className="mx-auto mt-16 max-w-xl">
          <CardHeader>
            <CardTitle>Something needs attention</CardTitle>
            <CardDescription>
              Supabase returned an error while loading your team. Confirm the
              migration has been run and Row Level Security policies are active.
            </CardDescription>
          </CardHeader>
        </Card>
      </AppShell>
    );
  }

  if (!teamQuery.data) return <AppLoading />;

  if (!chiefOfStaff) {
    return (
      <AppShell userEmail={userEmail} userName={userName} onSignOut={signOut}>
        <ChiefOfStaffSetup
          userId={userId}
          teamId={teamQuery.data.id}
          onCreated={invalidateRoles}
        />
      </AppShell>
    );
  }

  return (
    <AppShell userEmail={userEmail} userName={userName} onSignOut={signOut}>
      <section className="mx-auto flex min-h-[calc(100vh-5rem)] w-full max-w-7xl flex-col px-5 pb-16 pt-10 sm:px-8 lg:px-10">
        <div className="flex justify-end">
          <Button variant="outline" onClick={() => setIsCreateOpen(true)}>
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add role
          </Button>
        </div>

        <div className="flex flex-1 flex-col items-center">
          <UserNode name={userName} />

          <div className="mt-20 w-full overflow-x-auto pb-4">
            <div className="mx-auto flex w-max min-w-full justify-center gap-10 px-2 sm:gap-14 lg:gap-16">
              {[chiefOfStaff, ...teamMembers].map((role) => (
                <RoleNode key={role.id} role={role} />
              ))}
            </div>
          </div>
        </div>
      </section>

      {isCreateOpen ? (
        <CreateRolePanel
          userId={userId}
          teamId={teamQuery.data.id}
          existingRoles={rolesQuery.data ?? []}
          onClose={() => setIsCreateOpen(false)}
          onCreated={() => {
            setIsCreateOpen(false);
            invalidateRoles();
          }}
        />
      ) : null}
    </AppShell>
  );
}

function ChiefOfStaffSetup({
  userId,
  teamId,
  onCreated,
}: {
  userId: string;
  teamId: string;
  onCreated: () => void;
}) {
  const chiefTemplate = getRoleTemplate("chief_of_staff")!;
  const [agentName, setAgentName] = useState("");
  const [instructions, setInstructions] = useState(
    chiefTemplate.default_instructions,
  );

  const mutation = useMutation({
    mutationFn: async () => {
      const role = await createRole({
        userId,
        teamId,
        templateId: chiefTemplate.id,
        roleKind: "builtin",
        roleTitle: chiefTemplate.title,
        agentName,
        description: chiefTemplate.summary,
        instructions,
        avatarKey: "chief-of-staff",
        sortOrder: 0,
        isCoreRole: true,
      });

      await seedAgentContext(userId, role);
      return role;
    },
    onSuccess: onCreated,
  });

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <section className="mx-auto grid min-h-[calc(100vh-5rem)] w-full max-w-6xl grid-cols-1 items-center gap-10 px-6 py-10 lg:grid-cols-[0.95fr_1.05fr] lg:px-8">
      <div>
        <p className="text-sm font-semibold text-primary">First appointment</p>
        <h1 className="mt-3 text-4xl font-semibold leading-tight text-foreground md:text-5xl">
          Name your Chief of Staff.
        </h1>
        <p className="mt-5 text-lg leading-8 text-muted-foreground">
          This role does not specialize in one domain. It watches the whole
          picture, notices repeated commitments, prepares reviews, and helps
          coordinate the rest of the team as you add more seats.
        </p>
      </div>

      <Card className="border-white/70 bg-white/88 shadow-soft backdrop-blur">
        <CardHeader>
          <CardTitle>Chief of Staff setup</CardTitle>
          <CardDescription>{chiefTemplate.summary}</CardDescription>
        </CardHeader>
        <CardContent>
          <form className="space-y-5" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="agent-name">Agent name</Label>
              <Input
                id="agent-name"
                value={agentName}
                onChange={(event) => setAgentName(event.target.value)}
                placeholder="Avery"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="instructions">Prompt and instructions</Label>
              <Textarea
                id="instructions"
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                required
              />
            </div>
            {mutation.error ? (
              <p className="text-sm font-medium text-destructive">
                {mutation.error.message}
              </p>
            ) : null}
            <Button className="w-full" size="lg" disabled={mutation.isPending}>
              {mutation.isPending ? "Creating..." : "Create Chief of Staff"}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        </CardContent>
      </Card>
    </section>
  );
}

function UserNode({ name }: { name: string }) {
  return (
    <div className="mt-3 flex flex-col items-center text-center">
      <div className="flex h-24 w-24 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm">
        <UserRound className="h-10 w-10" aria-hidden="true" />
      </div>
      <p className="mt-4 max-w-56 truncate text-lg font-semibold text-foreground">
        {name}
      </p>
    </div>
  );
}

function RoleNode({ role }: { role: Role }) {
  return (
    <div className="flex w-48 shrink-0 flex-col items-center text-center">
      <AvatarFrame role={role} />
      <p className="mt-4 line-clamp-2 text-base font-semibold leading-6 text-foreground">
        {role.agent_name}
      </p>
      <p className="line-clamp-2 text-sm leading-4 text-muted-foreground">
        {role.role_title}
      </p>
      <Button className="mt-3 w-full" variant="outline" size="sm" asChild>
        <Link to="/agents/$roleId" params={{ roleId: role.id }}>
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span className="truncate">Chat with {role.agent_name}</span>
        </Link>
      </Button>
    </div>
  );
}

function CreateRolePanel({
  userId,
  teamId,
  existingRoles,
  onClose,
  onCreated,
}: {
  userId: string;
  teamId: string;
  existingRoles: Role[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const templatesQuery = useQuery({
    queryKey: ["role-templates"],
    queryFn: getRoleTemplates,
  });
  const templates = useMemo(
    () => templatesQuery.data ?? [],
    [templatesQuery.data],
  );
  const availableTemplates = useMemo(
    () =>
      templates.filter(
        (template) =>
          template.id !== "chief_of_staff" &&
          !existingRoles.some((role) => role.template_id === template.id),
      ),
    [existingRoles, templates],
  );

  const [selectedTemplateId, setSelectedTemplateId] =
    useState<string>("custom");
  const selectedTemplate =
    selectedTemplateId === "custom"
      ? customRoleTemplate
      : templates.find((template) => template.id === selectedTemplateId);

  const [agentName, setAgentName] = useState("");
  const [customTitle, setCustomTitle] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");

  const mutation = useMutation({
    mutationFn: async () => {
      const isCustom = selectedTemplateId === "custom";
      const roleTitle = isCustom
        ? customTitle
        : (selectedTemplate?.title ?? "");

      const role = await createRole({
        userId,
        teamId,
        templateId: isCustom ? null : selectedTemplateId,
        roleKind: isCustom ? "custom" : "builtin",
        roleTitle,
        agentName,
        description: description || selectedTemplate?.summary,
        instructions:
          instructions || selectedTemplate?.default_instructions || undefined,
        avatarKey: isCustom ? "custom" : selectedTemplateId,
        sortOrder: existingRoles.length * 10 + 10,
      });

      await seedAgentContext(userId, role);
      return role;
    },
    onSuccess: onCreated,
  });

  function handleSelectTemplate(templateId: string) {
    setSelectedTemplateId(templateId);
    const template =
      templateId === "custom"
        ? customRoleTemplate
        : templates.find((item) => item.id === templateId);

    setCustomTitle(templateId === "custom" ? "" : (template?.title ?? ""));
    setDescription(template?.summary ?? "");
    setInstructions(template?.default_instructions ?? "");
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    mutation.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/32 px-4 py-8 backdrop-blur-sm">
      <div className="mx-auto max-w-5xl rounded-lg border border-white/80 bg-white p-5 shadow-soft md:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div>
            <p className="text-sm font-semibold text-primary">Create role</p>
            <h2 className="mt-2 text-2xl font-semibold text-foreground">
              Add a role to your Life HQ
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-6 text-muted-foreground">
              Pick a built-in role for future integrations, or create a custom
              role and give it context now.
            </p>
          </div>
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="grid max-h-[34rem] grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2">
            <TemplateButton
              title={customRoleTemplate.title}
              summary={customRoleTemplate.summary}
              isSelected={selectedTemplateId === "custom"}
              onClick={() => handleSelectTemplate("custom")}
              isCustom
            />
            {availableTemplates.map((template) => (
              <TemplateButton
                key={template.id}
                title={template.title}
                summary={template.summary}
                avatarSrc={getRoleAvatarSrcByKey(template.id)}
                isSelected={selectedTemplateId === template.id}
                onClick={() => handleSelectTemplate(template.id)}
              />
            ))}
          </div>

          <form className="space-y-4" onSubmit={handleSubmit}>
            <div className="space-y-2">
              <Label htmlFor="new-agent-name">Agent name</Label>
              <Input
                id="new-agent-name"
                value={agentName}
                onChange={(event) => setAgentName(event.target.value)}
                placeholder="Jordan"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-title">Role title</Label>
              <Input
                id="role-title"
                value={
                  selectedTemplateId === "custom"
                    ? customTitle
                    : (selectedTemplate?.title ?? "")
                }
                onChange={(event) => setCustomTitle(event.target.value)}
                disabled={selectedTemplateId !== "custom"}
                placeholder="Personal Strategist"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-description">Description</Label>
              <Textarea
                id="role-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="What should this role own?"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="role-instructions">Prompt and instructions</Label>
              <Textarea
                id="role-instructions"
                value={instructions}
                onChange={(event) => setInstructions(event.target.value)}
                placeholder="Give this role context, preferences, and boundaries."
                required
              />
            </div>
            {mutation.error ? (
              <p className="text-sm font-medium text-destructive">
                {mutation.error.message}
              </p>
            ) : null}
            <Button
              className="w-full"
              size="lg"
              disabled={
                mutation.isPending ||
                !agentName ||
                (selectedTemplateId === "custom" && !customTitle)
              }
            >
              {mutation.isPending ? "Creating..." : "Create role"}
              <WandSparkles className="h-4 w-4" aria-hidden="true" />
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}

function TemplateButton({
  title,
  summary,
  avatarSrc,
  isSelected,
  onClick,
  isCustom = false,
}: {
  title: string;
  summary: string;
  avatarSrc?: string;
  isSelected: boolean;
  onClick: () => void;
  isCustom?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "min-h-36 rounded-lg border bg-white p-4 text-left transition hover:border-primary/50 hover:shadow-sm",
        isSelected ? "border-primary ring-2 ring-primary/15" : "border-border",
      )}
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <div
          className={cn(
            "flex h-14 w-14 items-center justify-center overflow-hidden rounded-md",
            isCustom ? "bg-slate-100 text-slate-700" : "bg-white text-primary",
          )}
        >
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt=""
              className="h-14 w-14 object-contain"
              aria-hidden="true"
            />
          ) : isCustom ? (
            <UserRound className="h-4 w-4" aria-hidden="true" />
          ) : (
            <BriefcaseBusiness className="h-4 w-4" aria-hidden="true" />
          )}
        </div>
        {isSelected ? (
          <Check className="h-4 w-4 text-primary" aria-hidden="true" />
        ) : null}
      </div>
      <h3 className="text-sm font-semibold text-foreground">{title}</h3>
      <p className="mt-2 text-xs leading-5 text-muted-foreground">{summary}</p>
    </button>
  );
}

function AvatarFrame({
  role,
  size = "default",
}: {
  role: Role;
  size?: "default" | "lg";
}) {
  const avatarSrc = getRoleAvatarSrc(role);

  if (avatarSrc) {
    return (
      <img
        src={avatarSrc}
        alt={`${role.role_title} avatar`}
        className={cn(
          "shrink-0 object-contain",
          size === "lg" ? "h-28 w-28" : "h-24 w-24",
        )}
      />
    );
  }

  return (
    <div
      className={cn(
        "avatar-frame flex shrink-0 items-center justify-center rounded-full text-white shadow-soft",
        size === "lg" ? "h-24 w-24" : "h-20 w-20",
      )}
    >
      <span
        className={cn("font-semibold", size === "lg" ? "text-3xl" : "text-xl")}
      >
        {role.agent_name.slice(0, 1).toUpperCase()}
      </span>
    </div>
  );
}

function getUserDisplayName(user: User) {
  const metadataName =
    typeof user.user_metadata.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata.name === "string"
        ? user.user_metadata.name
        : undefined;

  if (metadataName?.trim()) return metadataName.trim();

  const emailName = user.email;
  if (!emailName) return "You";

  return emailName;
}

function AppLoading() {
  return (
    <main className="grid min-h-screen place-items-center bg-background">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </main>
  );
}
