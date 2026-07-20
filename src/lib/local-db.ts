import type { Role } from "@/types/database";

const DB_NAME = "life-hq-local";
const DB_VERSION = 1;
const LIFE_HQ_CONTEXT =
  "You are inside the website 'Life HQ', a place where agents work together in different contexts to assist the user in all areas of life.";

export type ReasoningEffort = "none" | "low" | "medium" | "high";

export type LocalSettings = {
  userId: string;
  openAiApiKey: string;
  model: string;
  reasoningEffort: ReasoningEffort;
  updatedAt: string;
};

export type LocalConversation = {
  id: string;
  userId: string;
  roleId: string;
  title: string;
  createdAt: string;
  updatedAt: string;
};

export type LocalMessage = {
  id: string;
  userId: string;
  roleId: string;
  conversationId: string;
  role: "user" | "assistant" | "system";
  content: string;
  createdAt: string;
};

export type LocalMemory = {
  id: string;
  userId: string;
  roleId: string;
  type: "fact" | "goal" | "preference" | "decision" | "warning" | "summary";
  text: string;
  importance: number;
  confidence: number;
  sourceConversationId?: string;
  createdAt: string;
  updatedAt: string;
};

export type AgentBrief = {
  id: string;
  userId: string;
  roleId: string;
  markdown: string;
  updatedAt: string;
};

export type AgentMemoryPack = {
  brief: AgentBrief;
  memories: LocalMemory[];
  recentMessages: LocalMessage[];
};

const defaultSettings = (userId: string): LocalSettings => ({
  userId,
  openAiApiKey: "",
  model: "gpt-5.1",
  reasoningEffort: "medium",
  updatedAt: new Date().toISOString(),
});

let dbPromise: Promise<IDBDatabase> | null = null;

function openLocalDb() {
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = () => {
      const db = request.result;

      if (!db.objectStoreNames.contains("settings")) {
        db.createObjectStore("settings", { keyPath: "userId" });
      }

      if (!db.objectStoreNames.contains("conversations")) {
        const store = db.createObjectStore("conversations", { keyPath: "id" });
        store.createIndex("byUser", "userId");
        store.createIndex("byRole", "roleId");
      }

      if (!db.objectStoreNames.contains("messages")) {
        const store = db.createObjectStore("messages", { keyPath: "id" });
        store.createIndex("byConversation", "conversationId");
        store.createIndex("byRole", "roleId");
      }

      if (!db.objectStoreNames.contains("memories")) {
        const store = db.createObjectStore("memories", { keyPath: "id" });
        store.createIndex("byRole", "roleId");
        store.createIndex("byUser", "userId");
      }

      if (!db.objectStoreNames.contains("agentBriefs")) {
        const store = db.createObjectStore("agentBriefs", { keyPath: "id" });
        store.createIndex("byRole", "roleId");
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

  return dbPromise;
}

async function readAll<T>(storeName: string) {
  const db = await openLocalDb();

  return new Promise<T[]>((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const request = tx.objectStore(storeName).getAll();

    request.onsuccess = () => resolve(request.result as T[]);
    request.onerror = () => reject(request.error);
  });
}

async function getByKey<T>(storeName: string, key: string) {
  const db = await openLocalDb();

  return new Promise<T | undefined>((resolve, reject) => {
    const tx = db.transaction(storeName, "readonly");
    const request = tx.objectStore(storeName).get(key);

    request.onsuccess = () => resolve(request.result as T | undefined);
    request.onerror = () => reject(request.error);
  });
}

async function putItem<T>(storeName: string, value: T) {
  const db = await openLocalDb();

  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(storeName, "readwrite");
    const request = tx.objectStore(storeName).put(value);

    request.onsuccess = () => resolve(value);
    request.onerror = () => reject(request.error);
  });
}

export async function getLocalSettings(userId: string) {
  return (
    (await getByKey<LocalSettings>("settings", userId)) ??
    defaultSettings(userId)
  );
}

export async function saveLocalSettings(
  settings: Omit<LocalSettings, "updatedAt">,
) {
  return putItem<LocalSettings>("settings", {
    ...settings,
    updatedAt: new Date().toISOString(),
  });
}

export async function getOrCreateConversation(userId: string, role: Role) {
  const conversations = await readAll<LocalConversation>("conversations");
  const existing = conversations.find(
    (conversation) =>
      conversation.userId === userId && conversation.roleId === role.id,
  );

  if (existing) return existing;

  const now = new Date().toISOString();
  const conversation: LocalConversation = {
    id: crypto.randomUUID(),
    userId,
    roleId: role.id,
    title: `${role.agent_name} workspace`,
    createdAt: now,
    updatedAt: now,
  };

  return putItem("conversations", conversation);
}

export async function touchConversation(conversation: LocalConversation) {
  return putItem<LocalConversation>("conversations", {
    ...conversation,
    updatedAt: new Date().toISOString(),
  });
}

export async function addLocalMessage(
  message: Omit<LocalMessage, "id" | "createdAt">,
) {
  return putItem<LocalMessage>("messages", {
    ...message,
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
  });
}

export async function listMessages(conversationId: string, limit = 80) {
  const messages = await readAll<LocalMessage>("messages");

  return messages
    .filter((message) => message.conversationId === conversationId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt))
    .slice(-limit);
}

export async function listRoleMessages(userId: string, roleId: string) {
  const messages = await readAll<LocalMessage>("messages");

  return messages
    .filter((message) => message.userId === userId && message.roleId === roleId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getAgentBrief(userId: string, role: Role) {
  const id = `${userId}:${role.id}`;
  const existing = await getByKey<AgentBrief>("agentBriefs", id);

  if (existing) return existing;

  const brief: AgentBrief = {
    id,
    userId,
    roleId: role.id,
    markdown: buildInitialBrief(role),
    updatedAt: new Date().toISOString(),
  };

  return putItem("agentBriefs", brief);
}

export async function saveAgentBrief(brief: AgentBrief) {
  return putItem<AgentBrief>("agentBriefs", {
    ...brief,
    updatedAt: new Date().toISOString(),
  });
}

export async function seedAgentContext(userId: string, role: Role) {
  const identityMemory = `You are ${role.agent_name}, the user's ${role.role_title}.`;
  const existingMemories = await listRoleMemories(userId, role.id);
  const hasIdentityMemory = existingMemories.some(
    (memory) => memory.text === identityMemory,
  );

  await getAgentBrief(userId, role);

  if (hasIdentityMemory) return;

  await addMemory({
    userId,
    roleId: role.id,
    type: "fact",
    text: identityMemory,
    importance: 5,
    confidence: 1,
  });
}

export async function addMemory(
  memory: Omit<LocalMemory, "id" | "createdAt" | "updatedAt">,
) {
  const now = new Date().toISOString();

  return putItem<LocalMemory>("memories", {
    ...memory,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  });
}

export async function listRoleMemories(userId: string, roleId: string) {
  const memories = await readAll<LocalMemory>("memories");

  return memories
    .filter((memory) => memory.userId === userId && memory.roleId === roleId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function buildMemoryPack(
  userId: string,
  role: Role,
  conversationId: string,
  query: string,
): Promise<AgentMemoryPack> {
  const [brief, memories, recentMessages] = await Promise.all([
    getAgentBrief(userId, role),
    searchMemories(userId, role.id, query),
    listMessages(conversationId, 18),
  ]);

  return {
    brief,
    memories,
    recentMessages,
  };
}

export async function searchMemories(
  userId: string,
  roleId: string,
  query: string,
  limit = 10,
) {
  const memories = await listRoleMemories(userId, roleId);
  const terms = tokenize(query);

  return memories
    .map((memory) => ({
      memory,
      score:
        memory.importance * 2 +
        terms.reduce(
          (score, term) =>
            memory.text.toLowerCase().includes(term) ? score + 2 : score,
          0,
        ) +
        recencyScore(memory.updatedAt),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ memory }) => memory);
}

export function composeAgentContext(role: Role, pack: AgentMemoryPack) {
  const memoryLines = pack.memories.length
    ? pack.memories
        .map((memory) => `- [${memory.type}] ${memory.text}`)
        .join("\n")
    : "- No durable memories match this request yet.";

  const recentLines = pack.recentMessages.length
    ? pack.recentMessages
        .map(
          (message) =>
            `${message.role === "assistant" ? role.agent_name : "User"}: ${
              message.content
            }`,
        )
        .join("\n")
    : "No prior conversation in this workspace.";

  return [
    LIFE_HQ_CONTEXT,
    `You are ${role.agent_name}, the user's ${role.role_title}.`,
    role.instructions ? `Role instructions:\n${role.instructions}` : "",
    `Current agent brief:\n${pack.brief.markdown}`,
    `Relevant local memories:\n${memoryLines}`,
    `Recent conversation:\n${recentLines}`,
    "Use the saved context when it helps. Do not claim access to bank accounts, email, files, or live systems unless the user has pasted that information into this chat.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

export function buildInitialBrief(role: Role) {
  return [
    `# ${role.agent_name} Memory Brief`,
    "",
    `Role: ${role.role_title}`,
    "",
    "Current known context:",
    role.description
      ? `- ${role.description}`
      : "- No user-specific context yet.",
    "",
    "Open questions:",
    "- Ask for the smallest useful missing detail when a recommendation depends on it.",
  ].join("\n");
}

function tokenize(text: string) {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((term) => term.length > 2);
}

function recencyScore(updatedAt: string) {
  const ageMs = Date.now() - new Date(updatedAt).getTime();
  const ageDays = Math.max(ageMs / 86_400_000, 0);
  return Math.max(0, 4 - ageDays / 7);
}
