import {
  getFinancialDashboardSummary,
  getFinancialProfile,
  listFinancialAccounts,
  listFinancialImports,
  listFinancialTransactions,
  type FinancialCategory,
  type LocalFinancialAccount,
  type LocalFinancialImport,
  type LocalFinancialProfile,
  type LocalFinancialTransaction,
} from "@/lib/local-db";

const MAX_TRANSACTION_ROWS = 600;

const categoryLabels: Record<FinancialCategory, string> = {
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

export async function buildFinancialAgentSkillContext(userId: string) {
  const [profile, accounts, imports, transactions, dashboard] =
    await Promise.all([
      getFinancialProfile(userId),
      listFinancialAccounts(userId),
      listFinancialImports(userId),
      listFinancialTransactions(userId),
      getFinancialDashboardSummary(userId),
    ]);
  const visibleTransactions = transactions.slice(0, MAX_TRANSACTION_ROWS);
  const omittedTransactionCount =
    transactions.length - visibleTransactions.length;

  return [
    "Financial assistant local data skill:",
    "- You have a fresh snapshot of the user's Life HQ financial data from this browser's IndexedDB below.",
    "- Use this data to answer questions about connected/imported accounts, transactions, spending, income, subscriptions, categories, and budget goals.",
    "- Do not say you cannot access local transactions when transaction rows are present in this snapshot.",
    "- If the user asks to list transactions, list from the transaction ledger below. If rows were omitted, say exactly how many rows are visible here and offer a narrower date/category filter.",
    "- Preserve the privacy model: transaction rows are local in this browser and are attached to this request for analysis; they are not stored in Supabase.",
    "",
    `Snapshot status: ${transactions.length} transaction(s), ${accounts.length} account(s), ${imports.length} import(s).`,
    `Transaction ledger coverage: ${
      omittedTransactionCount > 0
        ? `${visibleTransactions.length} most recent of ${transactions.length} total transactions included`
        : "all local transactions included"
    }.`,
    "",
    formatProfile(profile),
    "",
    formatDashboard(),
    "",
    formatAccounts(accounts),
    "",
    formatImports(imports),
    "",
    formatTransactions(visibleTransactions, accounts),
  ].join("\n");

  function formatDashboard() {
    const categories = dashboard.categories
      .filter(
        (category) =>
          category.spent > 0 ||
          category.target > 0 ||
          category.transactionCount > 0,
      )
      .map(
        (category) =>
          `- ${category.label}: spent ${formatMoney(category.spent)}, target ${
            category.target ? formatMoney(category.target) : "none"
          }, transactions ${category.transactionCount}, recurring ${category.recurringCount}`,
      );

    return [
      "Current month summary:",
      `- Monthly spend: ${formatMoney(dashboard.monthlySpend)}`,
      `- Monthly target: ${
        dashboard.monthlyTargetSpend
          ? formatMoney(dashboard.monthlyTargetSpend)
          : "none"
      }`,
      `- Included expense transactions this month: ${dashboard.transactionCount}`,
      `- Has local transactions: ${dashboard.hasLocalTransactions ? "yes" : "no"}`,
      "Category summary:",
      categories.length ? categories.join("\n") : "- No category spend yet.",
    ].join("\n");
  }
}

function formatProfile(profile: LocalFinancialProfile) {
  const categoryTargets = Object.entries(profile.categoryTargets)
    .filter(([, target]) => (target ?? 0) > 0)
    .map(
      ([category, target]) =>
        `- ${categoryLabels[category as FinancialCategory]}: ${formatMoney(
          target ?? 0,
        )}/month`,
    );

  return [
    "Financial profile:",
    `- Monthly target spend: ${
      profile.monthlyTargetSpend
        ? formatMoney(profile.monthlyTargetSpend)
        : "none"
    }`,
    `- Goals: ${profile.goals.length ? profile.goals.join("; ") : "none"}`,
    `- Budget notes: ${profile.budgetNotes || "none"}`,
    "Category targets:",
    categoryTargets.length ? categoryTargets.join("\n") : "- none",
  ].join("\n");
}

function formatAccounts(accounts: LocalFinancialAccount[]) {
  if (!accounts.length) return "Local accounts:\n- No local accounts.";

  return [
    "Local accounts:",
    "| Institution | Account | Type | Mask | Included in spending | Source |",
    "|---|---|---:|---:|---:|---|",
    ...accounts.map(
      (account) =>
        `| ${cell(account.institutionName || "Unknown")} | ${cell(
          account.accountName,
        )} | ${cell(account.accountType)} | ${cell(account.mask || "")} | ${
          account.isIncludedInSpending ? "yes" : "no"
        } | ${cell(account.source)} |`,
    ),
  ].join("\n");
}

function formatImports(imports: LocalFinancialImport[]) {
  if (!imports.length) return "Local imports:\n- No CSV/import records.";

  return [
    "Local imports:",
    "| File | Rows | Date range | Status | Imported at |",
    "|---|---:|---|---|---|",
    ...imports.map(
      (financialImport) =>
        `| ${cell(financialImport.fileName)} | ${financialImport.rowCount} | ${cell(
          formatRange(
            financialImport.dateRangeStart,
            financialImport.dateRangeEnd,
          ),
        )} | ${cell(financialImport.status)} | ${cell(
          financialImport.createdAt,
        )} |`,
    ),
  ].join("\n");
}

function formatTransactions(
  transactions: LocalFinancialTransaction[],
  accounts: LocalFinancialAccount[],
) {
  if (!transactions.length) {
    return "Local transaction ledger:\n- No local transactions.";
  }

  const accountNameById = new Map<string, string>();

  for (const account of accounts) {
    const label = [account.institutionName, account.accountName]
      .filter(Boolean)
      .join(" - ");

    accountNameById.set(account.id, label || account.accountName);
    if (account.sourceAccountId) {
      accountNameById.set(
        account.sourceAccountId,
        label || account.accountName,
      );
    }
  }

  return [
    "Local transaction ledger:",
    "| Date | Merchant | Description | Category | Flow | Amount | Recurring | Excluded | Account |",
    "|---|---|---|---|---|---:|---:|---:|---|",
    ...transactions.map(
      (transaction) =>
        `| ${cell(transaction.date)} | ${cell(
          transaction.merchantName || "",
        )} | ${cell(transaction.description)} | ${cell(
          categoryLabels[transaction.category],
        )} | ${cell(transaction.flowType)} | ${formatMoney(
          getUserFacingAmount(transaction),
        )} | ${transaction.isRecurring ? "yes" : "no"} | ${
          transaction.excludedFromSpending ? "yes" : "no"
        } | ${cell(getTransactionAccountName(transaction, accountNameById))} |`,
    ),
  ].join("\n");
}

function getTransactionAccountName(
  transaction: LocalFinancialTransaction,
  accountNameById: Map<string, string>,
) {
  const accountKey = transaction.accountId || transaction.sourceAccountId;

  if (!accountKey) return "";
  return accountNameById.get(accountKey) ?? accountKey;
}

function getUserFacingAmount(transaction: LocalFinancialTransaction) {
  if (transaction.flowType === "income" || transaction.flowType === "refund") {
    return Math.abs(transaction.amount);
  }

  if (transaction.amount < 0) return Math.abs(transaction.amount);
  return -Math.abs(transaction.amount);
}

function formatMoney(amount: number) {
  const sign = amount < 0 ? "-" : "";
  return `${sign}$${Math.abs(amount).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function formatRange(start?: string, end?: string) {
  if (start && end) return `${start} to ${end}`;
  return start || end || "";
}

function cell(value: string) {
  return value.replace(/\s+/g, " ").replace(/\|/g, "\\|").trim();
}
