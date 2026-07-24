import {
  FormEvent,
  KeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Save, Send } from "lucide-react";

import { AppLoading } from "@/components/app-loading";
import {
  MarkdownMessage,
  StreamingMarkdownMessage,
} from "@/components/markdown-message";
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
  getFinancialDashboardSummary,
  getLocalSettings,
  getOrCreateConversation,
  importPlaidFinancialData,
  listMessages,
  listRoleMemories,
  saveAgentBrief,
  saveFinancialGoalFromText,
  touchConversation,
  type LocalMessage,
} from "@/lib/local-db";
import { createOpenAiResponse } from "@/lib/openai-client";
import { cn } from "@/lib/utils";
import { useAuth } from "@/providers/auth-provider";
import type { Role } from "@/types/database";
import { FinancialDashboard } from "../finance/financial-dashboard";
import { buildFinancialAgentSkillContext } from "../finance/financial-agent-skills";
import {
  exchangePlaidPublicToken,
  listFinancialConnections,
  openPlaidLink,
} from "../finance/financial-connections-api";
import { getRoleAvatarSrc } from "./role-avatar-assets";
import { getRole } from "./team-api";

const CHAT_COMPOSER_MAX_LINES = 4;

export function AgentWorkspaceScreen({ roleId }: { roleId: string }) {
  const auth = useAuth();

  if (!auth.user) return <AppLoading />;

  return <AgentWorkspace userId={auth.user.id} roleId={roleId} />;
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
  const [isConnectingBank, setIsConnectingBank] = useState(false);
  const [streamingAssistantMessageId, setStreamingAssistantMessageId] =
    useState<string | null>(null);
  const chatInputRef = useRef<HTMLTextAreaElement>(null);
  const streamedAssistantMessageIds = useRef(new Set<string>());
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const shouldAutoScrollRef = useRef(true);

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
  const isFinancialDashboard = role?.template_id === "financial_advisor";

  const financialSummaryQuery = useQuery({
    queryKey: ["financial-dashboard-summary", userId],
    queryFn: () => getFinancialDashboardSummary(userId),
    enabled: isFinancialDashboard,
  });

  const financialConnectionsQuery = useQuery({
    queryKey: ["financial-connections", userId],
    queryFn: () => listFinancialConnections(userId),
    enabled: isFinancialDashboard,
  });

  const scrollToLatestMessage = useCallback(() => {
    if (!shouldAutoScrollRef.current) return;
    messagesEndRef.current?.scrollIntoView({ block: "end" });
  }, []);

  useEffect(() => {
    scrollToLatestMessage();
  }, [isSending, messages.length, scrollToLatestMessage]);

  useLayoutEffect(() => {
    resizeChatComposer(chatInputRef.current);
  }, [draft]);

  const handleStreamingComplete = useCallback((messageId: string) => {
    streamedAssistantMessageIds.current.add(messageId);
    setStreamingAssistantMessageId((currentId) =>
      currentId === messageId ? null : currentId,
    );
  }, []);

  function handleMessagesScroll() {
    const container = messagesContainerRef.current;
    if (!container) return;

    const distanceFromBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight;
    shouldAutoScrollRef.current = distanceFromBottom < 96;
  }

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

  function handleStartFinancialGoalChat() {
    if (!role) return;

    setDraft(
      `Hey ${role.agent_name}, I want to set a monthly spending goal. My target is $`,
    );
    window.requestAnimationFrame(() => chatInputRef.current?.focus());
  }

  async function handleConnectBank() {
    if (isConnectingBank) return;

    setError(null);
    setIsConnectingBank(true);

    try {
      await openPlaidLink({
        onSuccess: async (publicToken, metadata) => {
          const result = await exchangePlaidPublicToken({
            publicToken,
            institution: metadata.institution,
          });

          await importPlaidFinancialData({
            userId,
            connectionId: result.connection.id,
            institutionName:
              result.connection.institution_name ??
              metadata.institution?.name ??
              null,
            accounts: result.accounts,
            transactions: result.transactions,
          });

          await Promise.all([
            queryClient.invalidateQueries({
              queryKey: ["financial-dashboard-summary", userId],
            }),
            queryClient.invalidateQueries({
              queryKey: ["financial-connections", userId],
            }),
          ]);

          if (result.warning) {
            setError(result.warning);
          }
        },
        onExit: (error) => {
          if (error) {
            setError("Bank connection was not completed.");
          }
        },
      });
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not connect bank.",
      );
    } finally {
      setIsConnectingBank(false);
    }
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
      shouldAutoScrollRef.current = true;
      scrollToLatestMessage();

      const financialSkillContext =
        role.template_id === "financial_advisor"
          ? await buildFinancialAgentSkillContext(userId)
          : "";
      const instructions = [
        composeAgentContext(role, pack),
        financialSkillContext,
      ]
        .filter(Boolean)
        .join("\n\n");

      const answer = await createOpenAiResponse({
        settings,
        instructions,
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
      const savedFinancialGoal =
        role.template_id === "financial_advisor"
          ? await saveFinancialGoalFromText(userId, input)
          : false;

      queryClient.setQueryData<LocalMessage[]>(
        ["local-messages", conversation.id],
        [...messages, userMessage, assistantMessage],
      );
      setStreamingAssistantMessageId(assistantMessage.id);
      await refreshLocalData();
      if (savedFinancialGoal) {
        await queryClient.invalidateQueries({
          queryKey: ["financial-dashboard-summary", userId],
        });
      }
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something failed.");
    } finally {
      setIsSending(false);
    }
  }

  function handleComposerKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (!event.metaKey || event.key !== "Enter") return;

    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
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
    <section className="grid h-screen min-h-0 grid-cols-1 grid-rows-[minmax(12rem,0.46fr)_minmax(0,0.54fr)] overflow-hidden bg-slate-50 lg:grid-cols-[minmax(24rem,0.9fr)_minmax(0,1.1fr)] lg:grid-rows-none">
      <aside className="min-h-0 overflow-y-auto border-b border-slate-200 bg-white px-5 py-6 lg:border-b-0 lg:border-r lg:px-7">
        <div>
          {isFinancialDashboard ? (
            <FinancialDashboard
              summary={financialSummaryQuery.data}
              agentName={role.agent_name}
              connections={financialConnectionsQuery.data ?? []}
              isConnectingBank={isConnectingBank}
              onConnectBank={handleConnectBank}
              onStartGoalChat={handleStartFinancialGoalChat}
            />
          ) : (
            <div className="grid gap-3">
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
          )}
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
        <div className="border-b border-slate-200 bg-white px-5 py-3">
          <div className="flex justify-center">
            <AgentHeaderAvatar role={role} />
          </div>
        </div>

        <div
          ref={messagesContainerRef}
          className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-6"
          onScroll={handleMessagesScroll}
        >
          {messages.map((message) => {
            const isStreaming =
              message.id === streamingAssistantMessageId &&
              !streamedAssistantMessageIds.current.has(message.id);

            return (
              <ChatBubble
                key={message.id}
                message={message}
                isStreaming={isStreaming}
                onStreamingComplete={handleStreamingComplete}
                onStreamingProgress={scrollToLatestMessage}
              />
            );
          })}
          {isSending ? <ThinkingBubble /> : null}
          {!messages.length && !isSending ? (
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
          <div ref={messagesEndRef} />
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
              ref={chatInputRef}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleComposerKeyDown}
              placeholder={`Message ${role.agent_name}`}
              rows={1}
              className="min-h-[2.375rem] resize-none overflow-y-hidden"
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

function AgentHeaderAvatar({ role }: { role: Role }) {
  const avatarSrc = getRoleAvatarSrc(role);

  if (avatarSrc) {
    return (
      <img
        src={avatarSrc}
        alt={`${role.agent_name}, ${role.role_title}`}
        className="h-14 w-14 object-contain"
      />
    );
  }

  return (
    <div className="avatar-frame flex h-14 w-14 items-center justify-center rounded-full text-white shadow-soft">
      <span className="text-xl font-semibold">
        {role.agent_name.slice(0, 1).toUpperCase()}
      </span>
    </div>
  );
}

function resizeChatComposer(textarea: HTMLTextAreaElement | null) {
  if (!textarea) return;

  const styles = window.getComputedStyle(textarea);
  const fontSize = Number.parseFloat(styles.fontSize);
  const lineHeight =
    Number.parseFloat(styles.lineHeight) ||
    (Number.isFinite(fontSize) ? fontSize * 1.5 : 20);
  const paddingY =
    Number.parseFloat(styles.paddingTop) +
    Number.parseFloat(styles.paddingBottom);
  const borderY =
    Number.parseFloat(styles.borderTopWidth) +
    Number.parseFloat(styles.borderBottomWidth);
  const minScrollHeight = lineHeight + paddingY;
  const maxScrollHeight = lineHeight * CHAT_COMPOSER_MAX_LINES + paddingY;

  textarea.style.height = "auto";

  const scrollHeight = Math.max(textarea.scrollHeight, minScrollHeight);
  const nextScrollHeight = Math.min(scrollHeight, maxScrollHeight);
  textarea.style.height = `${nextScrollHeight + borderY}px`;
  textarea.style.overflowY = scrollHeight > maxScrollHeight ? "auto" : "hidden";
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

function ChatBubble({
  message,
  isStreaming,
  onStreamingComplete,
  onStreamingProgress,
}: {
  message: LocalMessage;
  isStreaming: boolean;
  onStreamingComplete: (messageId: string) => void;
  onStreamingProgress: () => void;
}) {
  const isUser = message.role === "user";
  const handleStreamingComplete = useCallback(() => {
    onStreamingComplete(message.id);
  }, [message.id, onStreamingComplete]);

  if (!isUser) {
    return (
      <div className="max-w-[min(44rem,92%)] text-sm leading-6 text-foreground">
        {isStreaming ? (
          <StreamingMarkdownMessage
            content={message.content}
            onComplete={handleStreamingComplete}
            onProgress={onStreamingProgress}
          />
        ) : (
          <MarkdownMessage content={message.content} />
        )}
      </div>
    );
  }

  return (
    <div className="flex justify-end">
      <div
        className={cn(
          "max-w-[min(44rem,86%)] rounded-lg bg-primary px-4 py-3 text-sm leading-6 text-primary-foreground shadow-sm",
        )}
      >
        <span className="whitespace-pre-wrap">{message.content}</span>
      </div>
    </div>
  );
}

function ThinkingBubble() {
  return (
    <div className="flex justify-start">
      <div className="max-w-[min(44rem,92%)] text-sm leading-6 text-slate-400">
        thinking...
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
    contextPlaceholder: `Add something ${
      role?.role_title ?? "this role"
    } should remember.`,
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
