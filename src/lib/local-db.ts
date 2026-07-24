import type { Role } from "@/types/database";

const DB_NAME = "life-hq-local";
const DB_VERSION = 3;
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

export type LocalUserProfile = {
  userId: string;
  avatarOriginalDataUrl: string | null;
  avatarDataUrl: string | null;
  avatarZoom: number;
  avatarOffsetX: number;
  avatarOffsetY: number;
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

export type FinancialFlowType = "expense" | "income" | "transfer" | "refund";

export type FinancialCategory =
  | "subscriptions"
  | "eating_out"
  | "gas"
  | "groceries"
  | "housing"
  | "utilities"
  | "shopping"
  | "transportation"
  | "health"
  | "travel"
  | "income"
  | "transfer"
  | "other";

export type LocalFinancialAccount = {
  id: string;
  userId: string;
  connectionId?: string;
  sourceAccountId?: string;
  source: "bank" | "csv" | "manual";
  institutionName?: string;
  accountName: string;
  accountType:
    | "checking"
    | "savings"
    | "credit"
    | "loan"
    | "investment"
    | "cash"
    | "other";
  mask?: string;
  isIncludedInSpending: boolean;
  createdAt: string;
  updatedAt: string;
};

export type LocalFinancialTransaction = {
  id: string;
  userId: string;
  connectionId?: string;
  accountId?: string;
  sourceAccountId?: string;
  source: "bank" | "csv" | "manual";
  sourceTransactionId?: string;
  importId?: string;
  date: string;
  description: string;
  merchantName?: string;
  amount: number;
  flowType: FinancialFlowType;
  category: FinancialCategory;
  subcategory?: string;
  tags?: string[];
  isRecurring: boolean;
  recurringGroupId?: string;
  excludedFromSpending: boolean;
  createdAt: string;
  updatedAt: string;
};

export type LocalFinancialImport = {
  id: string;
  userId: string;
  fileName: string;
  rowCount: number;
  dateRangeStart?: string;
  dateRangeEnd?: string;
  status: "draft" | "imported" | "failed";
  createdAt: string;
  updatedAt: string;
};

export type LocalFinancialProfile = {
  userId: string;
  monthlyTargetSpend: number;
  categoryTargets: Partial<Record<FinancialCategory, number>>;
  goals: string[];
  budgetNotes: string;
  updatedAt: string;
};

export type FinancialCategorySummary = {
  category: FinancialCategory;
  label: string;
  spent: number;
  target: number;
  transactionCount: number;
  recurringCount: number;
};

export type FinancialDashboardSummary = {
  profile: LocalFinancialProfile;
  monthlySpend: number;
  monthlyTargetSpend: number;
  transactionCount: number;
  subscriptionCount: number;
  hasFinancialGoals: boolean;
  hasLocalTransactions: boolean;
  currentDay: number;
  daysInMonth: number;
  historicalMonthCount: number;
  dailySpend: {
    day: number;
    actual: number;
    target: number;
    historicalAverage: number;
  }[];
  categories: FinancialCategorySummary[];
};

export type PlaidImportedAccount = {
  source_account_id: string;
  source: "bank";
  institution_name: string | null;
  account_name: string;
  official_name: string | null;
  account_type: string;
  account_subtype: string | null;
  mask: string | null;
  is_included_in_spending: boolean;
};

export type PlaidImportedTransaction = {
  source_transaction_id: string;
  source_account_id: string;
  source: "bank";
  date: string;
  authorized_date: string | null;
  description: string;
  merchant_name: string | null;
  amount: number;
  pending: boolean;
  iso_currency_code: string | null;
  plaid_category: string[] | null;
  personal_finance_category: {
    primary: string;
    detailed: string;
  } | null;
};

const defaultSettings = (userId: string): LocalSettings => ({
  userId,
  openAiApiKey: "",
  model: "gpt-5.1",
  reasoningEffort: "medium",
  updatedAt: new Date().toISOString(),
});

const defaultUserProfile = (userId: string): LocalUserProfile => ({
  userId,
  avatarOriginalDataUrl: null,
  avatarDataUrl: null,
  avatarZoom: 1,
  avatarOffsetX: 0,
  avatarOffsetY: 0,
  updatedAt: new Date().toISOString(),
});

const defaultFinancialProfile = (userId: string): LocalFinancialProfile => ({
  userId,
  monthlyTargetSpend: 0,
  categoryTargets: {},
  goals: [],
  budgetNotes: "",
  updatedAt: new Date().toISOString(),
});

const trackedCategoryLabels: Record<FinancialCategory, string> = {
  subscriptions: "Subscriptions",
  eating_out: "Eating out",
  gas: "Gas",
  groceries: "Groceries",
  housing: "Housing",
  utilities: "Utilities",
  shopping: "Shopping",
  transportation: "Transportation",
  health: "Health",
  travel: "Travel",
  income: "Income",
  transfer: "Transfer",
  other: "Other",
};

const financialGoalCategoryPatterns: Array<{
  category: FinancialCategory;
  patterns: string[];
}> = [
  {
    category: "subscriptions",
    patterns: ["subscription", "subscriptions", "recurring"],
  },
  {
    category: "eating_out",
    patterns: ["eating out", "restaurants", "restaurant", "dining", "takeout"],
  },
  { category: "gas", patterns: ["gas", "fuel"] },
  { category: "groceries", patterns: ["groceries", "grocery"] },
  { category: "housing", patterns: ["housing", "rent", "mortgage"] },
  { category: "utilities", patterns: ["utilities", "utility"] },
  { category: "shopping", patterns: ["shopping"] },
  {
    category: "transportation",
    patterns: ["transportation", "transit", "uber", "lyft", "rideshare"],
  },
  { category: "health", patterns: ["health", "medical", "doctor"] },
  { category: "travel", patterns: ["travel", "trips", "flights", "hotels"] },
];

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

      if (!db.objectStoreNames.contains("userProfiles")) {
        db.createObjectStore("userProfiles", { keyPath: "userId" });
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

      if (!db.objectStoreNames.contains("financialAccounts")) {
        const store = db.createObjectStore("financialAccounts", {
          keyPath: "id",
        });
        store.createIndex("byUser", "userId");
      }

      if (!db.objectStoreNames.contains("financialTransactions")) {
        const store = db.createObjectStore("financialTransactions", {
          keyPath: "id",
        });
        store.createIndex("byUser", "userId");
        store.createIndex("byDate", "date");
        store.createIndex("byCategory", "category");
      }

      if (!db.objectStoreNames.contains("financialImports")) {
        const store = db.createObjectStore("financialImports", {
          keyPath: "id",
        });
        store.createIndex("byUser", "userId");
      }

      if (!db.objectStoreNames.contains("financialProfiles")) {
        db.createObjectStore("financialProfiles", { keyPath: "userId" });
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

export async function getLocalUserProfile(userId: string) {
  return {
    ...defaultUserProfile(userId),
    ...((await getByKey<LocalUserProfile>("userProfiles", userId)) ?? {}),
  };
}

export async function saveLocalUserProfile(
  profile: Omit<LocalUserProfile, "updatedAt">,
) {
  return putItem<LocalUserProfile>("userProfiles", {
    ...profile,
    updatedAt: new Date().toISOString(),
  });
}

export async function getFinancialProfile(userId: string) {
  return (
    (await getByKey<LocalFinancialProfile>("financialProfiles", userId)) ??
    defaultFinancialProfile(userId)
  );
}

export async function saveFinancialProfile(
  profile: Omit<LocalFinancialProfile, "updatedAt">,
) {
  return putItem<LocalFinancialProfile>("financialProfiles", {
    ...profile,
    updatedAt: new Date().toISOString(),
  });
}

export async function addFinancialAccount(
  account: Omit<LocalFinancialAccount, "id" | "createdAt" | "updatedAt">,
) {
  const now = new Date().toISOString();

  return putItem<LocalFinancialAccount>("financialAccounts", {
    ...account,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  });
}

export async function addFinancialTransaction(
  transaction: Omit<
    LocalFinancialTransaction,
    "id" | "createdAt" | "updatedAt"
  >,
) {
  const now = new Date().toISOString();

  return putItem<LocalFinancialTransaction>("financialTransactions", {
    ...transaction,
    id: crypto.randomUUID(),
    createdAt: now,
    updatedAt: now,
  });
}

export async function listFinancialAccounts(userId: string) {
  const accounts = await readAll<LocalFinancialAccount>("financialAccounts");

  return accounts
    .filter((account) => account.userId === userId)
    .sort((a, b) => {
      const institutionCompare = (a.institutionName ?? "").localeCompare(
        b.institutionName ?? "",
      );

      if (institutionCompare !== 0) return institutionCompare;
      return a.accountName.localeCompare(b.accountName);
    });
}

export async function listFinancialImports(userId: string) {
  const imports = await readAll<LocalFinancialImport>("financialImports");

  return imports
    .filter((financialImport) => financialImport.userId === userId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function importPlaidFinancialData({
  userId,
  connectionId,
  institutionName,
  accounts,
  transactions,
}: {
  userId: string;
  connectionId: string;
  institutionName?: string | null;
  accounts: PlaidImportedAccount[];
  transactions: PlaidImportedTransaction[];
}) {
  const db = await openLocalDb();
  const now = new Date().toISOString();

  return new Promise<{
    accountCount: number;
    transactionCount: number;
  }>((resolve, reject) => {
    const tx = db.transaction(
      ["financialAccounts", "financialTransactions"],
      "readwrite",
    );
    const accountStore = tx.objectStore("financialAccounts");
    const transactionStore = tx.objectStore("financialTransactions");
    const existingAccountsRequest = accountStore.getAll();
    const existingTransactionsRequest = transactionStore.getAll();
    let existingAccounts: LocalFinancialAccount[] | undefined;
    let existingTransactions: LocalFinancialTransaction[] | undefined;

    tx.onerror = () => reject(tx.error);
    tx.oncomplete = () =>
      resolve({
        accountCount: accounts.length,
        transactionCount: transactions.length,
      });

    existingTransactionsRequest.onerror = () =>
      reject(existingTransactionsRequest.error);
    existingAccountsRequest.onerror = () =>
      reject(existingAccountsRequest.error);

    existingAccountsRequest.onsuccess = () => {
      existingAccounts =
        existingAccountsRequest.result as LocalFinancialAccount[];
      writeWhenReady();
    };

    existingTransactionsRequest.onsuccess = () => {
      existingTransactions =
        existingTransactionsRequest.result as LocalFinancialTransaction[];
      writeWhenReady();
    };

    function writeWhenReady() {
      if (!existingAccounts || !existingTransactions) return;

      const accountIdBySourceId = new Map<string, string>();

      for (const account of existingAccounts) {
        if (account.userId === userId && account.sourceAccountId) {
          accountIdBySourceId.set(account.sourceAccountId, account.id);
        }
      }

      for (const account of accounts) {
        const existingId = accountIdBySourceId.get(account.source_account_id);
        const id = existingId ?? crypto.randomUUID();
        accountIdBySourceId.set(account.source_account_id, id);

        accountStore.put({
          id,
          userId,
          connectionId,
          sourceAccountId: account.source_account_id,
          source: "bank",
          institutionName:
            account.institution_name ?? institutionName ?? undefined,
          accountName: account.account_name,
          accountType: mapPlaidAccountType(
            account.account_type,
            account.account_subtype,
          ),
          mask: account.mask ?? undefined,
          isIncludedInSpending: account.is_included_in_spending,
          createdAt:
            existingAccounts.find((existing) => existing.id === id)
              ?.createdAt ?? now,
          updatedAt: now,
        } satisfies LocalFinancialAccount);
      }

      const transactionIdBySourceId = new Map<string, string>();
      const createdAtByTransactionId = new Map<string, string>();

      for (const transaction of existingTransactions) {
        if (transaction.userId === userId && transaction.sourceTransactionId) {
          transactionIdBySourceId.set(
            transaction.sourceTransactionId,
            transaction.id,
          );
          createdAtByTransactionId.set(transaction.id, transaction.createdAt);
        }
      }

      for (const transaction of transactions) {
        const id =
          transactionIdBySourceId.get(transaction.source_transaction_id) ??
          crypto.randomUUID();
        const flowType = mapPlaidFlowType(transaction);
        const category = mapPlaidCategory(transaction, flowType);

        transactionStore.put({
          id,
          userId,
          connectionId,
          accountId: accountIdBySourceId.get(transaction.source_account_id),
          sourceAccountId: transaction.source_account_id,
          source: "bank",
          sourceTransactionId: transaction.source_transaction_id,
          date: transaction.date,
          description: transaction.description,
          merchantName: transaction.merchant_name ?? undefined,
          amount: transaction.amount,
          flowType,
          category,
          subcategory: transaction.personal_finance_category?.detailed,
          tags: transaction.pending ? ["pending"] : [],
          isRecurring: isLikelyRecurring(transaction),
          excludedFromSpending: transaction.pending || flowType !== "expense",
          createdAt: createdAtByTransactionId.get(id) ?? now,
          updatedAt: now,
        } satisfies LocalFinancialTransaction);
      }
    }
  });
}

export async function listFinancialTransactions(userId: string) {
  const transactions = await readAll<LocalFinancialTransaction>(
    "financialTransactions",
  );

  return transactions
    .filter((transaction) => transaction.userId === userId)
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function getFinancialDashboardSummary(
  userId: string,
  now = new Date(),
): Promise<FinancialDashboardSummary> {
  const [profile, transactions] = await Promise.all([
    getFinancialProfile(userId),
    listFinancialTransactions(userId),
  ]);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const nextMonthStart = new Date(now.getFullYear(), now.getMonth() + 1, 1);
  const daysInMonth = new Date(
    now.getFullYear(),
    now.getMonth() + 1,
    0,
  ).getDate();
  const currentDay = Math.min(Math.max(now.getDate(), 1), daysInMonth);

  const monthlyTransactions = transactions.filter((transaction) => {
    const transactionDate = parseLocalDate(transaction.date);

    return (
      transactionDate >= monthStart &&
      transactionDate < nextMonthStart &&
      transaction.flowType === "expense" &&
      !transaction.excludedFromSpending
    );
  });

  const dailyTotals = Array.from({ length: daysInMonth }, () => 0);
  const categoryMap = new Map<FinancialCategory, FinancialCategorySummary>();

  for (const transaction of monthlyTransactions) {
    const day = Math.max(
      1,
      Math.min(daysInMonth, parseLocalDate(transaction.date).getDate()),
    );
    dailyTotals[day - 1] += Math.abs(transaction.amount);

    const existing =
      categoryMap.get(transaction.category) ??
      buildCategorySummary(transaction.category, profile);

    existing.spent += Math.abs(transaction.amount);
    existing.transactionCount += 1;
    existing.recurringCount += transaction.isRecurring ? 1 : 0;
    categoryMap.set(transaction.category, existing);
  }

  const monthlySpend = monthlyTransactions.reduce(
    (total, transaction) => total + Math.abs(transaction.amount),
    0,
  );
  const historicalAverages = buildHistoricalAverageSpendByDay({
    transactions,
    monthStart,
    daysInMonth,
  });
  let cumulativeSpend = 0;
  const dailySpend = dailyTotals.map((amount, index) => {
    cumulativeSpend += amount;

    return {
      day: index + 1,
      actual: cumulativeSpend,
      target: profile.monthlyTargetSpend
        ? (profile.monthlyTargetSpend / daysInMonth) * (index + 1)
        : 0,
      historicalAverage: historicalAverages.dailySpend[index] ?? 0,
    };
  });

  const featuredCategories: FinancialCategory[] = [
    "subscriptions",
    "eating_out",
    "gas",
    "groceries",
  ];

  for (const category of featuredCategories) {
    if (!categoryMap.has(category)) {
      categoryMap.set(category, buildCategorySummary(category, profile));
    }
  }

  const categories = Array.from(categoryMap.values()).sort((a, b) => {
    const aIndex = featuredCategories.indexOf(a.category);
    const bIndex = featuredCategories.indexOf(b.category);

    if (aIndex !== -1 || bIndex !== -1) {
      return (aIndex === -1 ? 99 : aIndex) - (bIndex === -1 ? 99 : bIndex);
    }

    return b.spent - a.spent;
  });

  return {
    profile,
    monthlySpend,
    monthlyTargetSpend: profile.monthlyTargetSpend,
    transactionCount: monthlyTransactions.length,
    subscriptionCount:
      categoryMap.get("subscriptions")?.recurringCount ??
      categoryMap.get("subscriptions")?.transactionCount ??
      0,
    hasFinancialGoals: hasFinancialGoals(profile),
    hasLocalTransactions: transactions.length > 0,
    currentDay,
    daysInMonth,
    historicalMonthCount: historicalAverages.monthCount,
    dailySpend,
    categories,
  };
}

export async function saveFinancialGoalFromText(userId: string, text: string) {
  const parsedGoal = parseFinancialGoal(text);

  if (!parsedGoal) return false;

  const profile = await getFinancialProfile(userId);
  const categoryTargets = { ...profile.categoryTargets };
  let monthlyTargetSpend = profile.monthlyTargetSpend;

  if (parsedGoal.category) {
    categoryTargets[parsedGoal.category] = parsedGoal.amount;
  } else {
    monthlyTargetSpend = parsedGoal.amount;
  }

  await saveFinancialProfile({
    ...profile,
    monthlyTargetSpend,
    categoryTargets,
    goals: Array.from(new Set([...profile.goals, parsedGoal.label])),
  });

  return true;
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
    buildRoleCapabilityContext(role),
    `Relevant local memories:\n${memoryLines}`,
    `Recent conversation:\n${recentLines}`,
    "Format responses in readable Markdown when structure helps: short paragraphs, bullets, numbered lists, bold emphasis, and inline code.",
    "Use the saved context when it helps. Do not claim live access to bank accounts, email, files, or other systems unless Life HQ has connected and synced that data or the user has pasted it into this chat.",
  ]
    .filter(Boolean)
    .join("\n\n");
}

function buildRoleCapabilityContext(role: Role) {
  if (role.template_id === "financial_advisor") {
    return [
      "Life HQ financial capabilities:",
      "- You are the user's CFO-style financial agent.",
      "- You should ask for financial goals and budget targets, including overall monthly spending targets and category targets such as subscriptions, eating out, gas, and groceries.",
      "- Life HQ is designed to support bank connection and CSV import so you can analyze real accounts and transactions after the user connects or imports them.",
      "- If the user offers to connect a bank, encourage them to use the dashboard's bank connection flow. Explain that connected transaction data is used to power the local dashboard and your spending analysis.",
      "- Privacy model: transaction-level financial data should stay local in the user's browser IndexedDB. Supabase stores only minimal connection status/metadata. Do not say transaction history is saved cross-device.",
      "- Until transactions have been connected, imported, or synced into Life HQ, be clear that you cannot see actual transactions yet. Ask the user to connect a bank, upload/import a CSV when available, or share numbers manually.",
      "- Once transaction data is available in Life HQ, you can help categorize spending, identify subscriptions, compare actual spend to targets, and suggest budget adjustments.",
    ].join("\n");
  }

  if (role.template_id === "investment_agent") {
    return [
      "Life HQ investment capabilities:",
      "- You can discuss portfolio goals, retirement plans, equity compensation, allocation, and tax-aware decisions from user-provided or connected context.",
      "- Do not claim live brokerage or banking access unless the data has been connected, imported, synced, or pasted by the user.",
    ].join("\n");
  }

  return "";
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

function parseLocalDate(date: string) {
  const [year, month, day] = date.split("-").map(Number);

  if (year && month && day) return new Date(year, month - 1, day);
  return new Date(date);
}

function buildCategorySummary(
  category: FinancialCategory,
  profile: LocalFinancialProfile,
): FinancialCategorySummary {
  return {
    category,
    label: trackedCategoryLabels[category],
    spent: 0,
    target: profile.categoryTargets[category] ?? 0,
    transactionCount: 0,
    recurringCount: 0,
  };
}

function hasFinancialGoals(profile: LocalFinancialProfile) {
  return (
    profile.monthlyTargetSpend > 0 ||
    Object.values(profile.categoryTargets).some((target) => (target ?? 0) > 0)
  );
}

function buildHistoricalAverageSpendByDay({
  transactions,
  monthStart,
  daysInMonth,
}: {
  transactions: LocalFinancialTransaction[];
  monthStart: Date;
  daysInMonth: number;
}) {
  const dailyTotalsByMonth = new Map<string, number[]>();

  for (const transaction of transactions) {
    const transactionDate = parseLocalDate(transaction.date);

    if (
      transactionDate >= monthStart ||
      transaction.flowType !== "expense" ||
      transaction.excludedFromSpending
    ) {
      continue;
    }

    const monthKey = `${transactionDate.getFullYear()}-${transactionDate.getMonth()}`;
    const monthDays = new Date(
      transactionDate.getFullYear(),
      transactionDate.getMonth() + 1,
      0,
    ).getDate();
    const dailyTotals =
      dailyTotalsByMonth.get(monthKey) ??
      Array.from({ length: monthDays }, () => 0);
    const dayIndex = Math.max(
      0,
      Math.min(monthDays - 1, transactionDate.getDate() - 1),
    );

    dailyTotals[dayIndex] += Math.abs(transaction.amount);
    dailyTotalsByMonth.set(monthKey, dailyTotals);
  }

  const cumulativeMonths = Array.from(dailyTotalsByMonth.values()).map(
    (dailyTotals) => {
      let runningTotal = 0;

      return dailyTotals.map((amount) => {
        runningTotal += amount;
        return runningTotal;
      });
    },
  );

  return {
    monthCount: cumulativeMonths.length,
    dailySpend: Array.from({ length: daysInMonth }, (_, index) => {
      if (!cumulativeMonths.length) return 0;

      const dayValues = cumulativeMonths.map(
        (month) => month[Math.min(index, month.length - 1)] ?? 0,
      );

      return (
        dayValues.reduce((total, amount) => total + amount, 0) /
        dayValues.length
      );
    }),
  };
}

function parseFinancialGoal(text: string):
  | {
      amount: number;
      category?: FinancialCategory;
      label: string;
    }
  | undefined {
  const lower = text.toLowerCase();
  const mentionsGoal =
    lower.includes("goal") ||
    lower.includes("target") ||
    lower.includes("budget") ||
    lower.includes("not exceed") ||
    lower.includes("under ") ||
    lower.includes("less than");

  if (!mentionsGoal) return undefined;

  const amountMatch = lower.match(
    /(?:\$|usd\s*)?([0-9][0-9,]*(?:\.[0-9]{1,2})?)/,
  );
  const amount = amountMatch
    ? Number(amountMatch[1].replace(/,/g, ""))
    : Number.NaN;

  if (!amount || Number.isNaN(amount) || amount < 0) return undefined;

  const category = financialGoalCategoryPatterns.find(({ patterns }) =>
    patterns.some((pattern) => lower.includes(pattern)),
  )?.category;
  const label = category
    ? `${trackedCategoryLabels[category]} target: $${amount}/month`
    : `Monthly spending target: $${amount}/month`;

  return { amount, category, label };
}

function mapPlaidAccountType(
  accountType: string,
  accountSubtype?: string | null,
): LocalFinancialAccount["accountType"] {
  if (accountType === "depository") {
    if (accountSubtype === "savings") return "savings";
    return "checking";
  }

  if (accountType === "credit") return "credit";
  if (accountType === "loan") return "loan";
  if (accountType === "investment") return "investment";

  return "other";
}

function mapPlaidFlowType(
  transaction: PlaidImportedTransaction,
): FinancialFlowType {
  const primary = transaction.personal_finance_category?.primary ?? "";

  if (primary === "INCOME") return "income";
  if (primary === "TRANSFER_IN" || primary === "TRANSFER_OUT") {
    return "transfer";
  }

  if (transaction.amount < 0) return "income";
  return "expense";
}

function mapPlaidCategory(
  transaction: PlaidImportedTransaction,
  flowType: FinancialFlowType,
): FinancialCategory {
  if (flowType === "income") return "income";
  if (flowType === "transfer") return "transfer";

  const primary = transaction.personal_finance_category?.primary ?? "";
  const detailed = transaction.personal_finance_category?.detailed ?? "";
  const legacyCategory = (transaction.plaid_category ?? []).join(" ");
  const haystack =
    `${primary} ${detailed} ${legacyCategory} ${transaction.description} ${transaction.merchant_name ?? ""}`.toLowerCase();

  if (
    haystack.includes("subscription") ||
    haystack.includes("streaming") ||
    haystack.includes("software")
  ) {
    return "subscriptions";
  }

  if (
    primary === "FOOD_AND_DRINK" &&
    !haystack.includes("grocer") &&
    !haystack.includes("supermarket")
  ) {
    return "eating_out";
  }

  if (haystack.includes("gas") || haystack.includes("fuel")) return "gas";
  if (haystack.includes("grocer") || haystack.includes("supermarket")) {
    return "groceries";
  }

  if (primary === "RENT_AND_UTILITIES") {
    return haystack.includes("utilit") ? "utilities" : "housing";
  }

  if (primary === "TRANSPORTATION") return "transportation";
  if (primary === "GENERAL_MERCHANDISE") return "shopping";
  if (primary === "MEDICAL") return "health";
  if (primary === "TRAVEL") return "travel";

  return "other";
}

function isLikelyRecurring(transaction: PlaidImportedTransaction) {
  const haystack =
    `${transaction.personal_finance_category?.detailed ?? ""} ${transaction.description}`.toLowerCase();

  return (
    haystack.includes("subscription") ||
    haystack.includes("recurring") ||
    haystack.includes("streaming")
  );
}
