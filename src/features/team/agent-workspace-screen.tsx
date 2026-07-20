import { FormEvent, useEffect, useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, Navigate, useParams } from "@tanstack/react-router";
import {
  ArrowLeft,
  Brain,
  Database,
  MessageCircle,
  Save,
  Send,
  Shield,
} from "lucide-react";

import { AppShell } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  addLocalMessage,
  addMemory,
  buildMemoryPack,
  composeAgentContext,
  getAgentBrief,
  getLocalSettings,
  getOrCreateConversation,
  listMessages,
  listRoleMemories,
  listRoleMessages,
  saveAgentBrief,
  touchConversation,
  type LocalMessage,
} from "@/lib/local-db";
import { createOpenAiResponse } from "@/lib/openai-client";
import { isSupabaseConfigured } from "@/lib/supabase";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import { getRole } from "./team-api";

export function AgentWorkspaceScreen() {
  const { roleId } = useParams({ from: "/agents/$roleId" });
  const auth = useAuth();
  const { signOut } = auth;

  if (auth.isLoading) return <AppLoading />;
  if (!auth.user || !isSupabaseConfigured) return <Navigate to="/auth" />;

  const userName = getUserDisplayName(auth.user);

  return (
    <AppShell
      userEmail={auth.user.email}
      userName={userName}
      onSignOut={signOut}
    >
      <AgentWorkspace userId={auth.user.id} roleId={roleId} />
    </AppShell>
  );
}

function AgentWorkspace({
  userId,
  roleId,
}: {
  userId: string;
  roleId: string;
}) {
  const queryClient = useQueryClient();
  const [draft, setDraft] = useState("");
  const [contextDraft, setContextDraft] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);

  const roleQuery = useQuery({
    queryKey: ["role", userId, roleId],
    queryFn: () => getRole(userId, roleId),
  });

  const settingsQuery = useQuery({
    queryKey: ["local-settings", userId],
    queryFn: () => getLocalSettings(userId),
    staleTime: 0,
  });

  const conversationQuery = useQuery({
    queryKey: ["local-conversation", userId, roleId],
    queryFn: () => getOrCreateConversation(userId, roleQuery.data!),
    enabled: Boolean(roleQuery.data),
  });

  const messagesQuery = useQuery({
    queryKey: ["local-messages", conversationQuery.data?.id],
    queryFn: () => listMessages(conversationQuery.data!.id),
    enabled: Boolean(conversationQuery.data),
  });

  const memoriesQuery = useQuery({
    queryKey: ["local-memories", userId, roleId],
    queryFn: () => listRoleMemories(userId, roleId),
  });

  const allRoleMessagesQuery = useQuery({
    queryKey: ["local-role-messages", userId, roleId],
    queryFn: () => listRoleMessages(userId, roleId),
  });

  const briefQuery = useQuery({
    queryKey: ["agent-brief", userId, roleId],
    queryFn: () => getAgentBrief(userId, roleQuery.data!),
    enabled: Boolean(roleQuery.data),
  });

  const role = roleQuery.data;
  const settings = settingsQuery.data;
  const conversation = conversationQuery.data;
  const messages = messagesQuery.data ?? [];
  const memories = memoriesQuery.data ?? [];
  const dashboard = useMemo(() => getDashboardConfig(role), [role]);

  async function refreshLocalData() {
    await Promise.all([
      queryClient.invalidateQueries({
        queryKey: ["local-messages", conversation?.id],
      }),
      queryClient.invalidateQueries({
        queryKey: ["local-memories", userId, roleId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["local-role-messages", userId, roleId],
      }),
      queryClient.invalidateQueries({
        queryKey: ["agent-brief", userId, roleId],
      }),
    ]);
  }

  async function handleSaveBrief(markdown: string) {
    if (!briefQuery.data) return;
    await saveAgentBrief({ ...briefQuery.data, markdown });
    await refreshLocalData();
  }

  async function handleAddContext(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!contextDraft.trim() || !role) return;

    const memory = await addMemory({
      userId,
      roleId: role.id,
      type: "fact",
      text: contextDraft.trim(),
      importance: 4,
      confidence: 1,
      sourceConversationId: conversation?.id,
    });

    if (briefQuery.data) {
      await saveAgentBrief({
        ...briefQuery.data,
        markdown: `${briefQuery.data.markdown}\n- ${memory.text}`,
      });
    }

    setContextDraft("");
    await refreshLocalData();
  }

  async function handleSend(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!role || !settings || !conversation || !draft.trim()) return;

    const input = draft.trim();
    setDraft("");
    setError(null);
    setIsSending(true);

    try {
      const pack = await buildMemoryPack(userId, role, conversation.id, input);
      const userMessage = await addLocalMessage({
        userId,
        roleId: role.id,
        conversationId: conversation.id,
        role: "user",
        content: input,
      });

      queryClient.setQueryData<LocalMessage[]>(
        ["local-messages", conversation.id],
        [...messages, userMessage],
      );

      const answer = await createOpenAiResponse({
        settings,
        instructions: composeAgentContext(role, pack),
        input,
      });

      const assistantMessage = await addLocalMessage({
        userId,
        roleId: role.id,
        conversationId: conversation.id,
        role: "assistant",
        content: answer,
      });

      await touchConversation(conversation);
      await maybeRememberExchange({
        userId,
        roleId: role.id,
        conversationId: conversation.id,
        input,
      });

      queryClient.setQueryData<LocalMessage[]>(
        ["local-messages", conversation.id],
        [...messages, userMessage, assistantMessage],
      );
      await refreshLocalData();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something failed.");
    } finally {
      setIsSending(false);
    }
  }

  if (
    roleQuery.isLoading ||
    settingsQuery.isLoading ||
    conversationQuery.isLoading ||
    messagesQuery.isLoading ||
    briefQuery.isLoading
  ) {
    return <AppLoading />;
  }

  if (!role || roleQuery.error) {
    return (
      <section className="mx-auto max-w-3xl px-6 py-12">
        <Card>
          <CardHeader>
            <CardTitle>Role not found</CardTitle>
          </CardHeader>
        </Card>
      </section>
    );
  }

  return (
    <section className="grid h-[calc(100vh-5rem)] min-h-0 grid-cols-1 grid-rows-[minmax(12rem,0.46fr)_minmax(0,0.54fr)] overflow-hidden bg-slate-50 lg:grid-cols-[minmax(24rem,0.9fr)_minmax(0,1.1fr)] lg:grid-rows-none">
      <aside className="min-h-0 overflow-y-auto border-b border-slate-200 bg-white px-5 py-6 lg:border-b-0 lg:border-r lg:px-7">
        <Button variant="ghost" size="sm" asChild>
          <Link to="/">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Home
          </Link>
        </Button>

        <div className="mt-6">
          <p className="text-sm font-semibold text-primary">
            {role.role_title}
          </p>
          <h1 className="mt-2 text-3xl font-semibold leading-tight text-foreground">
            {role.agent_name}
          </h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            {role.description}
          </p>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3">
          <DashboardStat
            icon={Brain}
            label="Memories"
            value={String(memories.length)}
          />
          <DashboardStat
            icon={MessageCircle}
            label="Messages"
            value={String(allRoleMessagesQuery.data?.length ?? 0)}
          />
          <DashboardStat
            icon={Database}
            label="Model"
            value={settings?.model ?? "Unset"}
          />
          <DashboardStat icon={Shield} label="Context" value="Local" />
        </div>

        <div className="mt-6 grid gap-3">
          {dashboard.panels.map((panel) => (
            <Card key={panel.title} className="rounded-lg">
              <CardHeader className="pb-2">
                <CardTitle className="text-sm">{panel.title}</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-6 text-muted-foreground">
                  {panel.body}
                </p>
              </CardContent>
            </Card>
          ))}
        </div>

        <BriefEditor
          markdown={briefQuery.data?.markdown ?? ""}
          onSave={handleSaveBrief}
        />

        <form className="mt-5 space-y-3" onSubmit={handleAddContext}>
          <Label htmlFor="context-note">Add local context</Label>
          <Textarea
            id="context-note"
            value={contextDraft}
            onChange={(event) => setContextDraft(event.target.value)}
            placeholder={dashboard.contextPlaceholder}
          />
          <Button
            type="submit"
            variant="outline"
            disabled={!contextDraft.trim()}
          >
            <Save className="h-4 w-4" aria-hidden="true" />
            Save context
          </Button>
        </form>

        <div className="mt-6">
          <h2 className="text-sm font-semibold text-foreground">
            Recent memories
          </h2>
          <div className="mt-3 space-y-2">
            {memories.slice(0, 5).map((memory) => (
              <div
                key={memory.id}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2"
              >
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {memory.type}
                </p>
                <p className="mt-1 text-sm leading-5 text-foreground">
                  {memory.text}
                </p>
              </div>
            ))}
            {!memories.length ? (
              <p className="text-sm text-muted-foreground">
                No memories saved yet.
              </p>
            ) : null}
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 flex-col bg-slate-50">
        <div className="border-b border-slate-200 bg-white px-5 py-4">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-foreground">
                Chat with {role.agent_name}
              </p>
              <p className="text-xs text-muted-foreground">
                {settings?.reasoningEffort === "none"
                  ? "Instant"
                  : (settings?.reasoningEffort ?? "Medium")}{" "}
                reasoning
              </p>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/settings">Model settings</Link>
            </Button>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-6">
          {messages.map((message) => (
            <ChatBubble key={message.id} message={message} />
          ))}
          {!messages.length ? (
            <div className="mx-auto mt-24 max-w-md text-center">
              <h2 className="text-lg font-semibold text-foreground">
                Start with what {role.agent_name} should know.
              </h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Past chats and saved context stay in this browser and are
                retrieved only when relevant.
              </p>
            </div>
          ) : null}
        </div>

        <form
          className="border-t border-slate-200 bg-white p-4"
          onSubmit={handleSend}
        >
          {error ? (
            <p className="mb-3 rounded-lg border border-destructive/20 bg-destructive/5 px-3 py-2 text-sm font-medium text-destructive">
              {error}
            </p>
          ) : null}
          {!settings?.openAiApiKey ? (
            <p className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm font-medium text-amber-900">
              Add your OpenAI API key in settings before chatting.
            </p>
          ) : null}
          <div className="flex items-end gap-3">
            <Textarea
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              placeholder={`Message ${role.agent_name}`}
              className="min-h-24 resize-none"
            />
            <Button
              type="submit"
              size="icon"
              disabled={isSending || !draft.trim() || !settings?.openAiApiKey}
              aria-label="Send"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </form>
      </div>
    </section>
  );
}

function DashboardStat({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Brain;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3">
      <Icon className="h-4 w-4 text-primary" aria-hidden="true" />
      <p className="mt-3 text-xs font-medium text-muted-foreground">{label}</p>
      <p className="mt-1 truncate text-sm font-semibold text-foreground">
        {value}
      </p>
    </div>
  );
}

function BriefEditor({
  markdown,
  onSave,
}: {
  markdown: string;
  onSave: (markdown: string) => Promise<void>;
}) {
  const [value, setValue] = useState(markdown);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    setValue(markdown);
  }, [markdown]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    await onSave(value);
    setIsSaving(false);
  }

  return (
    <form className="mt-6 space-y-3" onSubmit={handleSubmit}>
      <Label htmlFor="agent-brief">Agent brief</Label>
      <Textarea
        id="agent-brief"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        className="min-h-44 font-mono text-xs"
      />
      <Button type="submit" variant="outline" disabled={isSaving}>
        <Save className="h-4 w-4" aria-hidden="true" />
        {isSaving ? "Saving..." : "Save brief"}
      </Button>
    </form>
  );
}

function ChatBubble({ message }: { message: LocalMessage }) {
  const isUser = message.role === "user";

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[min(44rem,86%)] rounded-lg px-4 py-3 text-sm leading-6 shadow-sm",
          isUser
            ? "bg-primary text-primary-foreground"
            : "border border-slate-200 bg-white text-foreground",
        )}
      >
        {message.content}
      </div>
    </div>
  );
}

async function maybeRememberExchange({
  userId,
  roleId,
  conversationId,
  input,
}: {
  userId: string;
  roleId: string;
  conversationId: string;
  input: string;
}) {
  const lower = input.toLowerCase();
  const shouldRemember =
    lower.includes("remember") ||
    lower.includes("my ") ||
    lower.includes("i ") ||
    input.length > 120;

  if (!shouldRemember) return;

  await addMemory({
    userId,
    roleId,
    type: lower.includes("goal") ? "goal" : "summary",
    text: input.slice(0, 500),
    importance: lower.includes("remember") ? 5 : 3,
    confidence: 0.72,
    sourceConversationId: conversationId,
  });
}

function getDashboardConfig(role?: {
  template_id: string | null;
  role_title: string;
}) {
  const id = role?.template_id;

  if (id === "financial_advisor" || id === "investment_agent") {
    return {
      contextPlaceholder:
        "Example: Monthly rent is $2,200, target emergency fund is $18,000.",
      panels: [
        {
          title: "Financial Picture",
          body: "Income, recurring expenses, debt, savings targets, and tax notes.",
        },
        {
          title: "Active Decisions",
          body: "Affordability questions, tradeoffs, and money moves to revisit.",
        },
      ],
    };
  }

  if (id === "career_coach") {
    return {
      contextPlaceholder:
        "Example: I want to move into product leadership by next summer.",
      panels: [
        {
          title: "Career Narrative",
          body: "Wins, strengths, compensation goals, interviews, and promotion context.",
        },
        {
          title: "Pipeline",
          body: "Open opportunities, warm intros, resumes, and next actions.",
        },
      ],
    };
  }

  if (id === "health_coach") {
    return {
      contextPlaceholder:
        "Example: I sleep best when workouts happen before noon.",
      panels: [
        {
          title: "Health Baseline",
          body: "Sleep, movement, nutrition, appointments, and constraints.",
        },
        {
          title: "Routines",
          body: "Sustainable habits, reminders, and recovery patterns.",
        },
      ],
    };
  }

  return {
    contextPlaceholder: `Add something ${role?.role_title ?? "this role"} should remember.`,
    panels: [
      {
        title: "Domain Context",
        body: "Key facts, preferences, plans, and decisions this role should carry forward.",
      },
      {
        title: "Open Loops",
        body: "Questions, follow-ups, and items that need another pass soon.",
      },
    ],
  };
}

function getUserDisplayName(user: {
  user_metadata: Record<string, unknown>;
  email?: string;
}) {
  const metadataName =
    typeof user.user_metadata.full_name === "string"
      ? user.user_metadata.full_name
      : typeof user.user_metadata.name === "string"
        ? user.user_metadata.name
        : undefined;

  if (metadataName?.trim()) return metadataName.trim();
  return user.email || "You";
}

function AppLoading() {
  return (
    <main className="grid min-h-[calc(100vh-5rem)] place-items-center bg-background">
      <div className="h-10 w-10 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    </main>
  );
}
